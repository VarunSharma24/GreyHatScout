function asText(value, fallback = "Not recorded") {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function safeDate(value, includeTime = false) {
  if (!value) return "Not recorded";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not recorded";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(includeTime
      ? { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }
      : {}),
    timeZone: "UTC",
  }).format(date);
}

function recommendationKey(value) {
  return value.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
}

export function preparePdfContent(report = {}) {
  const findings = Array.isArray(report.findings) ? report.findings : [];
  const summary = report.summary || {};
  const risk = report.risk || {};
  const recommendationsByText = new Map();

  for (const finding of findings) {
    if (!finding.recommendation) continue;
    const key = recommendationKey(finding.recommendation);
    const current = recommendationsByText.get(key) || {
      recommendation: finding.recommendation,
      severity: finding.severity,
      titles: [],
    };
    if (!current.titles.includes(finding.title))
      current.titles.push(finding.title);
    recommendationsByText.set(key, current);
  }

  const sources = [
    ...new Set(
      findings
        .map((finding) => finding.filePath || finding.filename)
        .filter(Boolean),
    ),
  ].sort((left, right) => left.localeCompare(right));
  const sourceSummary =
    sources.length > 4
      ? `${sources.slice(0, 3).join(", ")} and ${sources.length - 3} more file(s)`
      : sources.join(", ") || "Not recorded in persisted findings";
  const project =
    report.project && typeof report.project === "object"
      ? report.project
      : null;
  const scope =
    report.scope === "PROJECT"
      ? "Selected project"
      : report.scope === "ALL_PROJECTS"
        ? "All projects"
        : "Not recorded";
  const riskLabel = asText(risk.label, "Risk not assessed");
  const riskDescription = asText(
    risk.description,
    findings.length === 0
      ? "No findings are present in the persisted report data for this scope."
      : "Risk was not assessed in the report data.",
  );
  const severityTotals = {
    CRITICAL: summary.critical || 0,
    HIGH: summary.high || 0,
    MEDIUM: summary.medium || 0,
    LOW: summary.low || 0,
    INFO: summary.info || 0,
    UNKNOWN: summary.unknownSeverity || 0,
  };
  const statusTotals = {
    OPEN: summary.open || 0,
    IN_PROGRESS: summary.inProgress || 0,
    RESOLVED: summary.resolved || 0,
    CLOSED: summary.closed || 0,
    IGNORED: summary.ignored || 0,
    UNKNOWN: summary.unknownStatus || 0,
  };

  return {
    title: asText(report.title, "Security Assessment Report"),
    generatedAt: safeDate(report.generatedAt, true),
    project: asText(
      project?.name,
      report.scope === "ALL_PROJECTS" ? "All Projects" : "Not recorded",
    ),
    projectDescription: asText(project?.description, ""),
    scope,
    sources: sources.length ? sources : ["Not recorded in persisted findings"],
    sourceSummary,
    findings,
    severityTotals,
    statusTotals,
    statusSummary: [
      `Open ${statusTotals.OPEN}`,
      `In progress ${statusTotals.IN_PROGRESS}`,
      `Resolved ${statusTotals.RESOLVED}`,
      `Closed ${statusTotals.CLOSED}`,
      `Ignored ${statusTotals.IGNORED}`,
      ...(statusTotals.UNKNOWN ? [`Unknown ${statusTotals.UNKNOWN}`] : []),
    ].join(" · "),
    totalFindings: summary.total ?? findings.length,
    risk: {
      label: riskLabel,
      score: Number.isFinite(risk.score) ? risk.score : null,
      description: riskDescription,
    },
    executiveSummary:
      findings.length === 0
        ? "No findings are present in the persisted report data for this scope."
        : `This report contains ${findings.length} persisted finding${findings.length === 1 ? "" : "s"}. The recorded overall risk is ${riskLabel.toLowerCase()}. Totals below use the same deduplicated findings included in this report.`,
    recommendations: [...recommendationsByText.values()],
    conclusion: riskDescription,
  };
}
