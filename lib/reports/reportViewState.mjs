export function getReportViewState({
  status,
  findings = [],
  risk = null,
  exporting = false,
}) {
  const available = status === "success";

  return {
    available,
    riskLevel: available ? risk?.level || "NOT_ASSESSED" : "NOT_ASSESSED",
    findingCount: available ? findings.length : null,
    showEmptyState: available && findings.length === 0,
    exportDisabled: !available || exporting,
  };
}
