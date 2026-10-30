function parseEvidenceLine(evidence) {
  const match = /^Line\s+(\d+):/i.exec(String(evidence || ""));

  return match ? Number(match[1]) : null;
}

function getLineNumber(finding) {
  if (Number.isInteger(finding?.lineNumber) && finding.lineNumber >= 1) {
    return finding.lineNumber;
  }

  return parseEvidenceLine(finding?.evidence);
}

function normalizeEvidence(evidence) {
  let normalized = String(evidence || "").trim();

  while (/^Line\s+\d+:/i.test(normalized)) {
    normalized = normalized.replace(/^Line\s+\d+:\s*/i, "");
  }

  return normalized.replace(/\s+/g, " ").trim();
}

function normalizeIssueText(finding) {
  return `${finding?.title || ""} ${finding?.description || ""}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normalizeFile(value) {
  return String(value || "")
    .replace(/\\/g, "/")
    .replace(/\/{2,}/g, "/")
    .trim()
    .toLowerCase();
}

function getProjectId(finding) {
  return finding?.projectId ?? finding?.project?.id ?? null;
}

function wordSet(value) {
  return new Set(
    String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9_$/.:-]+/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 1),
  );
}

function tokenSimilarity(left, right) {
  const leftWords = wordSet(left);
  const rightWords = wordSet(right);
  if (!leftWords.size || !rightWords.size) return 0;
  const intersection = [...leftWords].filter((word) =>
    rightWords.has(word),
  ).length;
  return intersection / (leftWords.size + rightWords.size - intersection);
}

export function getFindingFunctionName(finding) {
  const values = [finding?.title, finding?.description, finding?.evidence];
  for (const value of values) {
    const text = String(value || "");
    const declaration = /\bfunction\s+([A-Za-z_$][\w$]*)/i.exec(text);
    const call = /\b([A-Za-z_$][\w$]*)\s*\(/.exec(text);
    const codeName = declaration?.[1] || call?.[1];
    if (codeName) return codeName.toLowerCase();
  }

  for (const value of values.slice(0, 2)) {
    const named =
      /\b(?:in|via|inside|function|method)\s+([a-z_$][\w$]*[A-Z][\w$]*)/.exec(
        String(value || ""),
      );
    if (named) return named[1].toLowerCase();
  }
  return null;
}

function getEndpoints(finding) {
  const text = [finding?.title, finding?.description, finding?.evidence]
    .filter(Boolean)
    .join(" ");
  const endpoints = [
    ...text.matchAll(/\b(?:GET|POST|PUT|PATCH|DELETE)\s+(\/[^\s,;"'`]+)/gi),
  ].map((match) => match[0].toUpperCase().replace(/\s+/g, " "));
  return [...new Set(endpoints)].sort();
}

function getIssueIndicators(finding) {
  const text =
    `${finding?.title || ""} ${finding?.description || ""} ${finding?.evidence || ""}`.toLowerCase();
  const indicators = new Set();
  if (
    /\b(sql|query)\b/.test(text) &&
    /\b(injection|interpolat|parameter)/.test(text)
  ) {
    indicators.add("sql-injection");
  }
  if (
    /\b(xss|cross.site scripting|html|markup|script injection)\b/.test(text)
  ) {
    indicators.add("html-injection");
  }
  if (
    /\b(password|credential)\b/.test(text) &&
    /\b(log|logging|logger|plaintext|plain text)\b/.test(text)
  ) {
    indicators.add("credential-logging");
  }
  if (
    /\b(authenticat|login|credential verification|password verification)/.test(
      text,
    )
  ) {
    indicators.add("authentication");
  }
  if (/\b(authori[sz]ation|access control|permission check)/.test(text)) {
    indicators.add("authorization");
  }
  if (/\b(path traversal|directory traversal)/.test(text))
    indicators.add("path-traversal");
  if (/\b(ssrf|server.side request forgery)/.test(text)) indicators.add("ssrf");
  return indicators;
}

function plausiblePairScore(left, right) {
  if (
    getProjectId(left) &&
    getProjectId(right) &&
    String(getProjectId(left)) !== String(getProjectId(right))
  ) {
    return 0;
  }
  if (
    String(left?.category || "").toUpperCase() !==
      String(right?.category || "").toUpperCase() ||
    !normalizeFile(left?.filename) ||
    normalizeFile(left?.filename) !== normalizeFile(right?.filename)
  ) {
    return 0;
  }

  const evidence = tokenSimilarity(
    normalizeEvidence(left?.evidence),
    normalizeEvidence(right?.evidence),
  );
  const issue = tokenSimilarity(
    `${left?.title || ""} ${left?.description || ""}`,
    `${right?.title || ""} ${right?.description || ""}`,
  );
  const sameFunction =
    getFindingFunctionName(left) &&
    getFindingFunctionName(left) === getFindingFunctionName(right);

  if (evidence < 0.15 && !(sameFunction && issue >= 0.15) && issue < 0.5) {
    return 0;
  }
  return evidence * 2 + (sameFunction ? 1 : 0) + issue;
}

export function generateDuplicateCandidates(
  incomingFindings,
  existingFindings,
  { projectId, maxPairs = 8, maxCandidatesPerFinding = 3 } = {},
) {
  const pairs = [];
  const incoming = Array.isArray(incomingFindings) ? incomingFindings : [];
  const existing = Array.isArray(existingFindings) ? existingFindings : [];

  for (
    let incomingIndex = 0;
    incomingIndex < incoming.length;
    incomingIndex += 1
  ) {
    const finding = { ...incoming[incomingIndex], projectId };
    const candidates = [];

    for (const record of existing) {
      if (record?.id === finding.id) continue;
      const score = plausiblePairScore(finding, record);
      if (score > 0) candidates.push({ record, score, source: "existing" });
    }

    for (
      let candidateIndex = 0;
      candidateIndex < incomingIndex;
      candidateIndex += 1
    ) {
      const record = { ...incoming[candidateIndex], projectId };
      const score = plausiblePairScore(finding, record);
      if (score > 0) {
        candidates.push({ record, score, source: "incoming", candidateIndex });
      }
    }

    candidates
      .sort((left, right) => right.score - left.score)
      .slice(0, maxCandidatesPerFinding)
      .forEach((candidate) => {
        if (pairs.length >= maxPairs) return;
        pairs.push({
          pairId: `pair-${pairs.length}`,
          incomingIndex,
          candidateId:
            candidate.source === "existing"
              ? String(candidate.record.id)
              : null,
          candidateIndex: candidate.candidateIndex ?? null,
          candidateSource: candidate.source,
          incoming: finding,
          candidate: candidate.record,
        });
      });
  }

  return pairs;
}

export function canConsolidateFindingPair(left, right, classification) {
  if (classification !== "SAME_ROOT_CAUSE") return false;
  if (
    !getProjectId(left) ||
    String(getProjectId(left)) !== String(getProjectId(right)) ||
    String(left.category || "").toUpperCase() !==
      String(right?.category || "").toUpperCase() ||
    String(left.severity || "").toUpperCase() !==
      String(right?.severity || "").toUpperCase() ||
    String(left.status || "OPEN").toUpperCase() !== "OPEN" ||
    String(right?.status || "OPEN").toUpperCase() !== "OPEN" ||
    !normalizeFile(left.filename) ||
    normalizeFile(left.filename) !== normalizeFile(right.filename)
  ) {
    return false;
  }

  const leftEndpoints = getEndpoints(left);
  const rightEndpoints = getEndpoints(right);
  const endpointScoped = /\b(endpoints?|api routes?)\b/i.test(
    `${left.title || ""} ${left.description || ""} ${right.title || ""} ${right.description || ""}`,
  );
  if (endpointScoped && (!leftEndpoints.length || !rightEndpoints.length)) {
    return false;
  }
  if (
    (leftEndpoints.length || rightEndpoints.length) &&
    JSON.stringify(leftEndpoints) !== JSON.stringify(rightEndpoints)
  ) {
    return false;
  }

  const evidenceSimilarity = tokenSimilarity(
    normalizeEvidence(left.evidence),
    normalizeEvidence(right.evidence),
  );
  const severity = String(left.severity || "").toUpperCase();
  const requiredEvidenceSimilarity =
    severity === "CRITICAL" || severity === "HIGH" ? 0.9 : 0.75;
  if (evidenceSimilarity < requiredEvidenceSimilarity) return false;

  const leftIndicators = getIssueIndicators(left);
  const rightIndicators = getIssueIndicators(right);
  if (
    (leftIndicators.has("credential-logging") &&
      rightIndicators.has("authentication") &&
      !rightIndicators.has("credential-logging")) ||
    (rightIndicators.has("credential-logging") &&
      leftIndicators.has("authentication") &&
      !leftIndicators.has("credential-logging"))
  ) {
    return false;
  }
  const sharedIndicator = [...leftIndicators].some((indicator) =>
    rightIndicators.has(indicator),
  );
  const issueSimilarity = tokenSimilarity(
    `${left.title || ""} ${left.description || ""}`,
    `${right.title || ""} ${right.description || ""}`,
  );
  if (!sharedIndicator && issueSimilarity < 0.25) return false;

  const leftLine = getLineNumber(left);
  const rightLine = getLineNumber(right);
  const closeLines =
    leftLine !== null &&
    rightLine !== null &&
    Math.abs(leftLine - rightLine) <= 2;
  const sameFunction =
    getFindingFunctionName(left) &&
    getFindingFunctionName(left) === getFindingFunctionName(right);

  return Boolean(closeLines || sameFunction);
}

const SEVERITY_RANK = {
  CRITICAL: 5,
  HIGH: 4,
  MEDIUM: 3,
  LOW: 2,
  INFO: 1,
};

const STATUS_RANK = {
  OPEN: 5,
  IN_PROGRESS: 4,
  UNKNOWN: 3,
  RESOLVED: 2,
  CLOSED: 2,
  IGNORED: 1,
};

export function aggregateCanonicalFindings(findings = []) {
  const seenIds = new Set();
  const records = (Array.isArray(findings) ? findings : []).filter((record) => {
    if (!record?.id) return true;
    if (seenIds.has(record.id)) return false;
    seenIds.add(record.id);
    return true;
  });
  const byId = new Map(
    records.filter((record) => record?.id).map((r) => [r.id, r]),
  );
  const groups = new Map();

  for (const record of records) {
    const possibleParent = record?.duplicateOfId
      ? byId.get(record.duplicateOfId)
      : null;
    const parent =
      possibleParent &&
      String(getProjectId(possibleParent)) === String(getProjectId(record))
        ? possibleParent
        : null;
    const canonicalId = parent ? parent.id : record.id;
    if (!groups.has(canonicalId)) groups.set(canonicalId, []);
    groups.get(canonicalId).push(record);
  }

  return [...groups.entries()].map(([canonicalId, group]) => {
    const canonical = byId.get(canonicalId) || group[0];
    const severity = group
      .map((record) => String(record.severity || "UNKNOWN").toUpperCase())
      .sort(
        (left, right) =>
          (SEVERITY_RANK[right] || 0) - (SEVERITY_RANK[left] || 0),
      )[0];
    const status = group
      .map((record) => String(record.status || "UNKNOWN").toUpperCase())
      .sort(
        (left, right) => (STATUS_RANK[right] || 3) - (STATUS_RANK[left] || 3),
      )[0];

    return {
      ...canonical,
      severity,
      status,
      duplicateCount: Math.max(0, group.length - 1),
    };
  });
}

function wordSimilarity(left, right) {
  const leftWords = new Set(
    normalizeIssueText(left)
      .split(" ")
      .filter((word) => word.length >= 3),
  );
  const rightWords = new Set(
    normalizeIssueText(right)
      .split(" ")
      .filter((word) => word.length >= 3),
  );

  if (leftWords.size === 0 || rightWords.size === 0) {
    return 0;
  }

  let shared = 0;

  for (const word of leftWords) {
    if (rightWords.has(word)) shared += 1;
  }

  return shared / (leftWords.size + rightWords.size - shared);
}

function samePreservedMetadata(existing, incoming) {
  return (
    String(existing?.category || "").toUpperCase() ===
      String(incoming?.category || "").toUpperCase() &&
    String(existing?.severity || "").toUpperCase() ===
      String(incoming?.severity || "").toUpperCase() &&
    normalizeEvidence(existing?.evidence) ===
      normalizeEvidence(incoming?.evidence) &&
    normalizeEvidence(existing?.evidence).length > 0 &&
    String(existing?.recommendation || "").trim() ===
      String(incoming?.recommendation || "").trim()
  );
}

export function findingHasSameIdentity(existing, incoming) {
  if (!samePreservedMetadata(existing, incoming)) {
    return false;
  }

  const existingLine = getLineNumber(existing);
  const incomingLine = getLineNumber(incoming);

  if (existingLine !== null && incomingLine !== null) {
    return (
      existingLine === incomingLine && wordSimilarity(existing, incoming) >= 0.5
    );
  }

  if (existingLine !== null || incomingLine !== null) {
    return false;
  }

  return normalizeIssueText(existing) === normalizeIssueText(incoming);
}
