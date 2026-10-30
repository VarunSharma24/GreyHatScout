import {
  canConsolidateFindingPair,
  findingHasSameIdentity,
} from "./findingDeduplication.mjs";

const FINDING_SELECT = {
  id: true,
  projectId: true,
  duplicateOfId: true,
  category: true,
  title: true,
  description: true,
  severity: true,
  status: true,
  evidence: true,
  recommendation: true,
  impact: true,
  confidence: true,
  filename: true,
  language: true,
  createdAt: true,
};

export async function saveAnalysisFindings({
  prisma,
  projectId,
  filename,
  language,
  findings,
  classifyDuplicates = async () => new Map(),
  onDuplicateError,
}) {
  return prisma.$transaction(
    async (tx) => {
      const saved = [];

      await tx.$executeRaw`
        SELECT pg_advisory_xact_lock(hashtext(${projectId}))
      `;

      const categories = [
        ...new Set(findings.map((finding) => finding.category)),
      ];
      const candidates = await tx.finding.findMany({
        where: {
          projectId,
          filename,
          category: { in: categories },
        },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        select: FINDING_SELECT,
      });
      let duplicateDecisions = new Map();
      try {
        duplicateDecisions =
          (await classifyDuplicates(candidates)) || new Map();
      } catch (error) {
        onDuplicateError?.(error);
      }

      for (
        let findingIndex = 0;
        findingIndex < findings.length;
        findingIndex += 1
      ) {
        const finding = findings[findingIndex];
        const batchMatch = saved.find((candidate) =>
          findingHasSameIdentity(candidate, finding),
        );

        if (batchMatch) {
          saved.push({ ...batchMatch, lineNumber: finding.lineNumber });
          continue;
        }

        const existing = candidates.find((candidate) =>
          findingHasSameIdentity(candidate, finding),
        );
        const duplicatePair = [...duplicateDecisions.values()].find(
          (pair) =>
            pair.incomingIndex === findingIndex &&
            pair.classification === "SAME_ROOT_CAUSE",
        );

        let duplicateOfId = null;
        if (!existing && duplicatePair) {
          const candidate =
            duplicatePair.candidateSource === "existing"
              ? candidates.find(
                  (record) => record.id === duplicatePair.candidateId,
                )
              : saved[duplicatePair.candidateIndex];
          let root = candidate;

          if (candidate?.duplicateOfId) {
            root =
              candidates.find(
                (record) => record.id === candidate.duplicateOfId,
              ) ||
              (await tx.finding.findFirst({
                where: { id: candidate.duplicateOfId, projectId },
                select: FINDING_SELECT,
              }));
          }

          if (
            root &&
            canConsolidateFindingPair(
              { ...finding, projectId, filename, status: "OPEN" },
              root,
              duplicatePair.classification,
            )
          ) {
            duplicateOfId = root.id;
          }
        }

        const persisted =
          existing ||
          (await tx.finding.create({
            data: {
              projectId,
              duplicateOfId,
              filename,
              language,
              category: finding.category,
              title: finding.title,
              description: finding.description,
              severity: finding.severity,
              status: "OPEN",
              evidence: finding.evidence || null,
              recommendation: finding.recommendation || null,
              impact: finding.impact || null,
              confidence: finding.confidence,
            },
            select: FINDING_SELECT,
          }));

        if (!existing) candidates.push(persisted);
        saved.push({ ...persisted, lineNumber: finding.lineNumber });
      }

      return saved;
    },
    { maxWait: 10_000, timeout: 30_000 },
  );
}
