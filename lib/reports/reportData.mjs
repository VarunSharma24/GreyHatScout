import { normalizeFindingCategory } from "../findingCategory.mjs";
import { aggregateCanonicalFindings } from "../findingDeduplication.mjs";

const SEVERITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"];
const STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED", "IGNORED"];
const SEVERITY_PRIORITY = {
  CRITICAL: 5,
  HIGH: 4,
  MEDIUM: 3,
  LOW: 2,
  INFO: 1,
};

function text(value) {
  return typeof value === "string" && value.trim() ? value : "";
}

function positiveInteger(...values) {
  for (const value of values) {
    const number =
      typeof value === "string" && /^\d+$/.test(value.trim())
        ? Number(value)
        : value;
    if (Number.isSafeInteger(number) && number > 0) return number;
  }
  return null;
}

function isoDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function normalizeSeverity(value) {
  const severity = String(value || "UNKNOWN")
    .trim()
    .toUpperCase();
  return severity === "INFORMATIONAL" ? "INFO" : severity || "UNKNOWN";
}

function normalizeStatus(value) {
  const status = String(value || "UNKNOWN")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
  return status || "UNKNOWN";
}

function lineFromEvidence(value) {
  const match = /^\s*Line\s+(\d+)\s*:/i.exec(String(value || ""));
  return match ? positiveInteger(match[1]) : null;
}

export function normalizeReportFinding(raw = {}) {
  const title =
    text(raw.title || raw.name || raw.ruleName || raw.rule) ||
    "Untitled finding";
  const description = text(raw.description || raw.message || raw.summary);
  const evidence = text(
    raw.evidence || raw.code || raw.codeSnippet || raw.snippet || raw.source,
  );
  const filename = text(raw.filename || raw.fileName || raw.file);
  const filePath = text(raw.filePath || raw.path || filename);
  const lineNumber = positiveInteger(
    raw.lineNumber,
    raw.line,
    raw.startLine,
    raw.start?.line,
    lineFromEvidence(evidence),
  );
  const location =
    text(raw.location) ||
    (filePath
      ? `${filePath}${lineNumber ? `:${lineNumber}` : ""}`
      : lineNumber
        ? `Line ${lineNumber}`
        : "");
  const recommendation = text(
    raw.recommendation || raw.remediation || raw.fix || raw.solution,
  );
  const hasConfidence =
    raw.confidence !== null &&
    raw.confidence !== undefined &&
    raw.confidence !== "";
  const confidenceValue = hasConfidence ? Number(raw.confidence) : NaN;
  const confidence =
    Number.isFinite(confidenceValue) &&
    confidenceValue >= 0 &&
    confidenceValue <= 100
      ? confidenceValue
      : null;
  const project =
    raw.project && typeof raw.project === "object"
      ? {
          id: text(raw.project.id) || null,
          name: text(raw.project.name || raw.project.title),
          description: text(raw.project.description),
          createdAt: isoDate(raw.project.createdAt),
          updatedAt: isoDate(raw.project.updatedAt),
        }
      : null;

  return {
    ...raw,
    id: text(raw.id || raw._id) || null,
    title,
    description,
    severity: normalizeSeverity(raw.severity || raw.priority),
    category: normalizeFindingCategory(raw.category, {
      ...raw,
      title,
      description,
      evidence,
    }),
    evidence,
    impact: text(raw.impact),
    recommendation,
    status: normalizeStatus(raw.status || raw.state),
    filename: filename || (filePath ? filePath.split(/[\\/]/).at(-1) : ""),
    filePath,
    location,
    lineNumber,
    confidence,
    createdAt: isoDate(raw.createdAt),
    updatedAt: isoDate(raw.updatedAt),
    project,
  };
}

function comparisonText(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function comparisonEvidence(value) {
  return comparisonText(value).replace(/^line\s+\d+\s*:\s*/, "");
}

function fallbackIdentity(finding) {
  const evidence = comparisonEvidence(finding.evidence);
  if (
    !finding.title ||
    !(evidence || finding.description || finding.location)
  ) {
    return null;
  }

  return JSON.stringify([
    comparisonText(finding.title),
    comparisonText(finding.description),
    finding.severity,
    finding.category,
    comparisonText(finding.filePath),
    comparisonText(finding.location),
    finding.lineNumber,
    evidence,
    comparisonText(finding.project?.id || finding.project?.name),
  ]);
}

function compareFindings(left, right) {
  const severityDifference =
    (SEVERITY_PRIORITY[right.severity] || 0) -
    (SEVERITY_PRIORITY[left.severity] || 0);
  if (severityDifference) return severityDifference;

  const leftDate = left.createdAt ? Date.parse(left.createdAt) : 0;
  const rightDate = right.createdAt ? Date.parse(right.createdAt) : 0;
  if (leftDate !== rightDate) return rightDate - leftDate;

  return (
    (left.id || "").localeCompare(right.id || "") ||
    (left.project?.id || "").localeCompare(right.project?.id || "") ||
    left.location.localeCompare(right.location) ||
    left.title.localeCompare(right.title) ||
    left.category.localeCompare(right.category) ||
    left.evidence.localeCompare(right.evidence) ||
    left.description.localeCompare(right.description) ||
    left.recommendation.localeCompare(right.recommendation) ||
    left.status.localeCompare(right.status)
  );
}

function createSummary(findings) {
  const summary = {
    total: findings.length,
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    info: 0,
    unknownSeverity: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    closed: 0,
    ignored: 0,
    unknownStatus: 0,
  };

  for (const finding of findings) {
    if (SEVERITIES.includes(finding.severity)) {
      summary[finding.severity.toLowerCase()] += 1;
    } else {
      summary.unknownSeverity += 1;
    }

    if (STATUSES.includes(finding.status)) {
      const key =
        finding.status === "IN_PROGRESS"
          ? "inProgress"
          : finding.status.toLowerCase();
      summary[key] += 1;
    } else {
      summary.unknownStatus += 1;
    }
  }

  return summary;
}

function calculateRisk(summary) {
  const recognizedTotal = SEVERITIES.reduce(
    (total, severity) => total + summary[severity.toLowerCase()],
    0,
  );
  if (summary.total === 0) {
    return {
      level: "NO_SIGNIFICANT_RISK",
      label: "No Significant Risk",
      score: 0,
      description:
        "No security findings were identified in the selected scope.",
    };
  }
  if (recognizedTotal === 0) {
    return {
      level: "NOT_ASSESSED",
      label: "Risk Not Assessed",
      score: null,
      description:
        "The report contains findings with unrecognized severity values, so an overall risk score was not calculated.",
    };
  }

  const weightedScore =
    summary.critical * 4 + summary.high * 3 + summary.medium * 2 + summary.low;
  const score = Math.round((weightedScore / (recognizedTotal * 4)) * 100);
  let result;
  if (summary.critical > 0) {
    result = [
      "CRITICAL",
      "Critical Risk",
      "Critical security findings were identified and require immediate attention.",
    ];
  } else if (summary.high > 0) {
    result = [
      "HIGH",
      "High Risk",
      "High-severity security findings require prompt remediation.",
    ];
  } else if (summary.medium > 0) {
    result = [
      "MODERATE",
      "Moderate Risk",
      "Medium-severity findings should be reviewed and remediated.",
    ];
  } else if (summary.low > 0) {
    result = [
      "LOW",
      "Low Risk",
      "Only low-severity findings were identified in the selected scope.",
    ];
  } else {
    result = [
      "INFORMATIONAL",
      "Informational",
      "Only informational findings were identified.",
    ];
  }
  const unknownNote = summary.unknownSeverity
    ? ` ${summary.unknownSeverity} finding(s) had unrecognized severity values and were excluded from the risk score.`
    : "";
  return {
    level: result[0],
    label: result[1],
    score,
    description: `${result[2]}${unknownNote}`,
  };
}

export function buildReportData(rawFindings = []) {
  const findings = [];
  const seenIds = new Set();
  const seenFallbackIdentities = new Set();

  for (const raw of aggregateCanonicalFindings(rawFindings)) {
    const finding = normalizeReportFinding(raw);
    if (finding.id) {
      if (seenIds.has(finding.id)) continue;
      seenIds.add(finding.id);
    } else {
      const identity = fallbackIdentity(finding);
      if (identity && seenFallbackIdentities.has(identity)) continue;
      if (identity) seenFallbackIdentities.add(identity);
    }
    findings.push(finding);
  }

  findings.sort(compareFindings);
  const summary = createSummary(findings);
  return { findings, summary, risk: calculateRisk(summary) };
}
