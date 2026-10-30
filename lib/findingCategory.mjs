export const FINDING_CATEGORY_LABELS = {
  INJECTION: "Injection",
  AUTHENTICATION_AUTHORIZATION: "Authentication & Authorization",
  ACCESS_CONTROL: "Access Control",
  DATA_EXPOSURE: "Data Exposure",
  RUNTIME_ERROR: "Runtime Error",
  EXCEPTION_HANDLING: "Exception Handling",
  LOGIC_ERROR: "Logic Error",
  INPUT_VALIDATION: "Input Validation",
  PERFORMANCE: "Performance",
  SYNTAX_ERROR: "Syntax Error",
  CONFIGURATION: "Configuration",
  CODE_QUALITY: "Code Quality",
  OTHER: "Other",
};

export const FINDING_CATEGORY_VALUES = Object.keys(FINDING_CATEGORY_LABELS);

const CATEGORY_ALIASES = {
  AUTHENTICATION: "AUTHENTICATION_AUTHORIZATION",
  AUTHORIZATION: "AUTHENTICATION_AUTHORIZATION",
  AUTHENTICATION_AND_AUTHORIZATION: "AUTHENTICATION_AUTHORIZATION",
  RUNTIME: "RUNTIME_ERROR",
  EXCEPTION: "EXCEPTION_HANDLING",
  LOGIC: "LOGIC_ERROR",
  BUSINESS_LOGIC: "LOGIC_ERROR",
  VALIDATION: "INPUT_VALIDATION",
  SYNTAX: "SYNTAX_ERROR",
  CONFIG: "CONFIGURATION",
};

function normalizeCategoryKey(value) {
  return String(value || "")
    .trim()
    .toUpperCase()
    .replace(/[\s&-]+/g, "_");
}

function inferCategoryFromEvidence(finding = {}) {
  const title =
    typeof finding.title === "string" ? finding.title.toLowerCase() : "";
  const evidence =
    typeof finding.evidence === "string" ? finding.evidence.trim() : "";
  const evidenceWithoutLine = evidence.replace(/^Line\s+\d+:\s*/i, "").trim();
  const hasSyntaxDiagnostic =
    /\b(?:syntaxerror|parseerror|parsererror)\b|\b(?:syntax|parse|parser)\s+(?:error|failure)\s*[:\-]|\binvalid syntax\b|\bunexpected (?:token|indent|end of input)\b|\bunterminated (?:string|comment|literal)\b/i.test(
      evidence,
    );
  const titleIdentifiesSyntaxIssue =
    /\b(?:syntax|parse|parsing) (?:error|failure|issue)\b/.test(title);

  if (
    hasSyntaxDiagnostic ||
    (titleIdentifiesSyntaxIssue && evidenceWithoutLine.length > 0)
  ) {
    return "SYNTAX_ERROR";
  }

  const text = [finding.title, finding.description, evidence]
    .filter((value) => typeof value === "string")
    .join(" ")
    .toLowerCase();

  if (
    /sql injection|command injection|code injection|cross[- ]site scripting|\bxss\b|\binjection\b/.test(
      text,
    )
  ) {
    return "INJECTION";
  }
  if (
    /access control|unauthori[sz]ed access|authorization bypass|missing authorization|improper authorization|privilege escalation|\bidor\b|\bola\b|broken object level/.test(
      text,
    )
  ) {
    return "ACCESS_CONTROL";
  }
  if (
    /authentication|authorization|credential check|session validation/.test(
      text,
    )
  ) {
    return "AUTHENTICATION_AUTHORIZATION";
  }
  if (
    /data exposure|sensitive data|information disclosure|secret leakage|hardcoded (secret|credential|password)|\bapi key exposed\b/.test(
      text,
    )
  ) {
    return "DATA_EXPOSURE";
  }
  if (
    /unhandled exception|exception handling|uncaught exception|missing (exception|error) handling/.test(
      text,
    )
  ) {
    return "EXCEPTION_HANDLING";
  }
  if (
    /undefined (variable|name)|nameerror|indexerror|valueerror|typeerror|null pointer|null reference|runtime error|index out of range|division by zero/.test(
      text,
    )
  ) {
    return "RUNTIME_ERROR";
  }
  if (
    /input validation|unvalidated input|invalid input|validation (is )?missing|saniti[sz]ation/.test(
      text,
    )
  ) {
    return "INPUT_VALIDATION";
  }
  if (
    /performance|inefficient|unnecessary (loop|query)|quadratic|slow path|resource intensive/.test(
      text,
    )
  ) {
    return "PERFORMANCE";
  }
  if (
    /configuration|misconfiguration|insecure default|debug mode|environment variable/.test(
      text,
    )
  ) {
    return "CONFIGURATION";
  }
  if (
    /logic error|logic bug|incorrect (condition|calculation|result)|off[- ]by[- ]one|business logic/.test(
      text,
    )
  ) {
    return "LOGIC_ERROR";
  }
  if (
    /code quality|maintainability|unused (variable|import)|duplicate code|readability/.test(
      text,
    )
  ) {
    return "CODE_QUALITY";
  }

  return null;
}

export function normalizeFindingCategory(category, finding = {}) {
  const key = normalizeCategoryKey(category);
  const canonical = CATEGORY_ALIASES[key] || key;

  if (canonical === "SYNTAX_ERROR") {
    return inferCategoryFromEvidence(finding) === "SYNTAX_ERROR"
      ? canonical
      : "OTHER";
  }

  if (FINDING_CATEGORY_LABELS[canonical] && canonical !== "OTHER") {
    return canonical;
  }

  return inferCategoryFromEvidence(finding) || "OTHER";
}

export function normalizeStoredFindingCategory(finding) {
  return {
    ...finding,
    category: normalizeFindingCategory(finding?.category, finding),
  };
}

export function getFindingCategoryLabel(category) {
  const canonical = normalizeFindingCategory(category);
  return FINDING_CATEGORY_LABELS[canonical] || FINDING_CATEGORY_LABELS.OTHER;
}

export function getStoredFindingCategoryLabel(finding) {
  return (
    FINDING_CATEGORY_LABELS[
      normalizeFindingCategory(finding?.category, finding)
    ] || FINDING_CATEGORY_LABELS.OTHER
  );
}

export function normalizeStoredFindings(findings) {
  return findings.map(normalizeStoredFindingCategory);
}

export function buildFindingCategoryBreakdown(findings) {
  const counts = new Map();

  for (const finding of normalizeStoredFindings(findings)) {
    const label = getStoredFindingCategoryLabel(finding);
    counts.set(label, (counts.get(label) || 0) + 1);
  }

  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}
