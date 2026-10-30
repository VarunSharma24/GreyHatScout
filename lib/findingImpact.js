/*
 * =========================================================
 * DETERMINISTIC FINDING IMPACT FALLBACK
 * =========================================================
 *
 * The analyzer is instructed to return a dedicated `impact`
 * value for every finding. When it omits one, this helper
 * derives readable impact text from the finding's OWN title
 * and description (real analysis data) so the Impact field
 * never shows an empty value or a "not provided" placeholder.
 *
 * Rules honored here:
 * - Grounded strictly in supplied title/description/severity.
 * - Never invents consequences the analysis did not state.
 * - Pure and side-effect free, so the same logic runs on the
 *   server (analyze normalization) and in the client (Findings
 *   and Analysis render fallbacks), keeping all three sites
 *   consistent, including legacy findings whose stored impact
 *   is null.
 */

const SEVERITY_TEXT = {
  CRITICAL: "critical",
  HIGH: "high",
  MEDIUM: "medium",
  LOW: "low",
  INFO: "informational",
};

const ALLOWED_SEVERITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"];

function cleanText(value, maxLength) {
  if (typeof value !== "string") {
    return "";
  }

  const trimmed = value.trim();

  if (trimmed.length <= maxLength) {
    return trimmed;
  }

  return `${trimmed.slice(0, maxLength).trimEnd()}...`;
}

function normalizeSeverity(value) {
  const severity = String(value || "INFO").toUpperCase();

  return ALLOWED_SEVERITIES.includes(severity) ? severity : "INFO";
}

export function generateFallbackImpact(title, description, severity) {
  const normalizedSeverity = normalizeSeverity(severity);
  const severityText = SEVERITY_TEXT[normalizedSeverity] || "potential";

  const findingTitle = cleanText(title, 160) || "this finding";

  if (cleanText(description, 800)) {
    return `Potential impact for this ${severityText} finding ("${findingTitle}"). Review the finding description for the confirmed technical detail, then treat it according to its ${normalizedSeverity} severity.`;
  }

  return `Potential impact for this ${severityText} finding ("${findingTitle}"). Treat it according to its ${normalizedSeverity} severity.`;
}
