"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/component/layout/Sidebar";
import Topbar from "@/component/layout/Topbar";
import GreyHatZLogo from "@/component/brand/GreyHatZLogo";
import Background from "@/component/Background";
import FormattedText from "@/component/FormattedText";
import { FINDING_CATEGORY_LABELS } from "@/lib/findingCategory.mjs";
import { getReportViewState } from "@/lib/reports/reportViewState.mjs";

const severityStyles = {
  CRITICAL: {
    badge: "border-red-400/30 bg-red-500/10 text-red-300",
    dot: "bg-red-400",
  },
  HIGH: {
    badge: "border-orange-400/30 bg-orange-500/10 text-orange-300",
    dot: "bg-orange-400",
  },
  MEDIUM: {
    badge: "border-yellow-400/30 bg-yellow-500/10 text-yellow-300",
    dot: "bg-yellow-400",
  },
  LOW: {
    badge: "border-cyan-400/30 bg-cyan-500/10 text-cyan-300",
    dot: "bg-cyan-400",
  },
  INFO: {
    badge: "border-slate-400/30 bg-slate-500/10 text-slate-300",
    dot: "bg-slate-400",
  },
};

const statusStyles = {
  OPEN: "border-red-400/20 bg-red-500/10 text-red-300",
  IN_PROGRESS: "border-yellow-400/20 bg-yellow-500/10 text-yellow-300",
  RESOLVED: "border-emerald-400/20 bg-emerald-500/10 text-emerald-300",
  CLOSED: "border-slate-400/20 bg-slate-500/10 text-slate-300",
};

const fixStatusStyles = {
  AVAILABLE: "border-cyan-400/20 bg-cyan-500/10 text-cyan-300",
  PARTIAL: "border-yellow-400/20 bg-yellow-500/10 text-yellow-300",
  MANUAL: "border-purple-400/20 bg-purple-500/10 text-purple-300",
  NONE: "border-slate-400/20 bg-slate-500/10 text-slate-300",
};

const emptySummary = {
  total: 0,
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

const emptyRisk = {
  level: "NO_SIGNIFICANT_RISK",
  label: "No Significant Risk",
  score: 0,
};

function normalizeSeverity(value) {
  return String(value || "UNKNOWN").toUpperCase();
}

function normalizeStatus(value) {
  return String(value || "UNKNOWN")
    .toUpperCase()
    .replace(/\s+/g, "_");
}

function normalizeFixStatus(value) {
  const normalized = String(value || "NONE")
    .toUpperCase()
    .replace(/\s+/g, "_");

  return fixStatusStyles[normalized] ? normalized : "NONE";
}

function SeverityBadge({ severity }) {
  const normalized = normalizeSeverity(severity);
  const style = severityStyles[normalized] || severityStyles.INFO;

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-[0.18em] ${style.badge}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
      />
      {normalized}
    </span>
  );
}

function StatusBadge({ status }) {
  const normalized = normalizeStatus(status);

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] ${statusStyles[normalized] || statusStyles.CLOSED}`}
    >
      {normalized.replace(/_/g, " ")}
    </span>
  );
}

function FixStatusBadge({ status }) {
  const normalized = normalizeFixStatus(status);

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] ${fixStatusStyles[normalized]}`}
    >
      {normalized.replace(/_/g, " ")}
    </span>
  );
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getRiskAccent(level) {
  switch (level) {
    case "CRITICAL":
      return "text-red-300";
    case "HIGH":
      return "text-orange-300";
    case "ELEVATED":
      return "text-yellow-300";
    case "MODERATE":
      return "text-yellow-200";
    case "LOW":
      return "text-cyan-300";
    case "NOT_ASSESSED":
      return "text-slate-300";
    default:
      return "text-emerald-300";
  }
}

function getLanguageLabel(language) {
  if (!language) {
    return "Unknown";
  }

  return String(language)
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function getFindingTitle(finding) {
  return (
    finding.title ||
    finding.name ||
    finding.ruleName ||
    finding.rule ||
    "Security Finding"
  );
}

function getFindingDescription(finding) {
  return (
    finding.description ||
    finding.message ||
    finding.summary ||
    "No description was provided for this finding."
  );
}

function getFindingRecommendation(finding) {
  return (
    finding.recommendation ||
    finding.remediation ||
    finding.fix ||
    finding.solution ||
    "Not recorded"
  );
}

function getFindingCode(finding) {
  return (
    finding.evidence ||
    finding.code ||
    finding.codeSnippet ||
    finding.snippet ||
    finding.source ||
    ""
  );
}

function getFindingLocation(finding) {
  if (finding.location) {
    return finding.location;
  }

  const file = finding.filePath || finding.filename || finding.file;

  if (!file) {
    return "Unknown location";
  }

  const line =
    finding.line ||
    finding.lineNumber ||
    finding.startLine ||
    finding.start?.line;

  return line ? `${file}:${line}` : file;
}

function getProjectName(project, projectId) {
  if (project?.name) {
    return project.name;
  }

  if (project?.title) {
    return project.title;
  }

  if (projectId) {
    return `Project ${projectId}`;
  }

  return "All Projects";
}

function StatCard({ label, value, accent = "text-white", icon }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 print:border-gray-200 print:bg-white">
      <div className="flex items-center justify-between gap-4">
        <span className="text-[10px] font-semibold tracking-[0.2em] text-slate-500 print:text-gray-500">
          {label}
        </span>

        {icon ? (
          <span
            aria-hidden="true"
            className="text-sm text-slate-500 print:text-gray-500"
          >
            {icon}
          </span>
        ) : null}
      </div>

      <div className={`mt-2 text-2xl font-semibold ${accent}`}>{value}</div>
    </div>
  );
}

async function readApiResponse(response) {
  const text = await response.text();

  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return {
      error: "The server returned an invalid response.",
    };
  }
}

export default function ReportsPage() {
  const router = useRouter();

  const [projects, setProjects] = useState([]);
  const [findings, setFindings] = useState([]);
  const [summary, setSummary] = useState(emptySummary);
  const [risk, setRisk] = useState(emptyRisk);
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingReport, setLoadingReport] = useState(true);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [reportReloadKey, setReportReloadKey] = useState(0);
  const [projectError, setProjectError] = useState("");
  const [reportError, setReportError] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [reportStatus, setReportStatus] = useState("loading");

  const generatedAt = useMemo(() => new Date(), []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProjects() {
      try {
        const response = await fetch("/api/projects", {
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await readApiResponse(response);

        if (response.status === 401) {
          router.push("/login");
          return;
        }

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Unable to load projects.");
        }

        if (controller.signal.aborted) {
          return;
        }

        setProjects(Array.isArray(data.projects) ? data.projects : []);
        setProjectError("");
      } catch (error) {
        if (error?.name === "AbortError") {
          return;
        }

        console.error("Projects loading error:", error);

        if (!controller.signal.aborted) {
          setProjectError(error?.message || "Unable to load projects.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingProjects(false);
        }
      }
    }

    loadProjects();

    return () => {
      controller.abort();
    };
  }, [router]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadReport() {
      setLoadingReport(true);
      setReportStatus("loading");

      try {
        const params = new URLSearchParams();

        if (projectFilter !== "ALL") {
          params.set("projectId", projectFilter);
        }

        const query = params.toString();

        const endpoint = query ? `/api/reports?${query}` : "/api/reports";

        const response = await fetch(endpoint, {
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await readApiResponse(response);

        if (response.status === 401) {
          router.push("/login");
          return;
        }

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Unable to generate report.");
        }

        if (controller.signal.aborted) {
          return;
        }

        setFindings(Array.isArray(data.findings) ? data.findings : []);

        setSummary({
          ...emptySummary,
          ...(data.summary || {}),
        });
        setRisk(data.risk || data.report?.risk || emptyRisk);

        setReportError("");
        setReportStatus("success");
      } catch (error) {
        if (error?.name === "AbortError") {
          return;
        }

        console.error("Reports loading error:", error);

        if (!controller.signal.aborted) {
          setFindings([]);
          setSummary(emptySummary);
          setRisk({
            level: "NOT_ASSESSED",
            label: "Report unavailable",
            score: null,
          });
          setReportError(error?.message || "Unable to generate report.");
          setReportStatus("error");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingReport(false);
        }
      }
    }

    loadReport();

    return () => {
      controller.abort();
    };
  }, [projectFilter, reportReloadKey, router]);

  const selectedProject = useMemo(() => {
    if (projectFilter === "ALL") {
      return null;
    }

    return projects.find(
      (project) => String(project.id || project._id) === String(projectFilter),
    );
  }, [projects, projectFilter]);

  const reportProjectName = useMemo(
    () => getProjectName(selectedProject, projectFilter),
    [selectedProject, projectFilter],
  );

  const reportView = getReportViewState({
    status: reportStatus,
    findings,
    risk,
    exporting: exportingPdf,
  });
  const riskLevel = reportView.riskLevel;

  const projectCount = useMemo(() => {
    if (projectError) {
      return null;
    }

    if (projectFilter !== "ALL") {
      return 1;
    }

    return projects.length;
  }, [projectError, projects.length, projectFilter]);

  const categoryBreakdown = useMemo(() => {
    const counts = new Map();
    for (const finding of findings) {
      const label = FINDING_CATEGORY_LABELS[finding.category] || "Other";
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    return [...counts.entries()].sort((left, right) => right[1] - left[1]);
  }, [findings]);

  const severityBreakdown = useMemo(
    () => [
      ["Critical", summary.critical],
      ["High", summary.high],
      ["Medium", summary.medium],
      ["Low", summary.low],
      ["Info", summary.info],
    ],
    [summary],
  );

  function clearProjectFilter() {
    setProjectFilter("ALL");
  }

  function retryReport() {
    setReportReloadKey((value) => value + 1);
  }

  async function printReport() {
    if (!reportView.available) return;

    setDownloadError("");

    const preview = window.open("about:blank", "_blank");

    if (!preview) {
      setDownloadError(
        "Allow pop-ups for this site to open the report print preview.",
      );
      return;
    }

    setExportingPdf(true);

    let previewUrl = "";

    try {
      preview.document.title = "Preparing security report";
      preview.document.body.textContent = "Generating security report…";

      const params = new URLSearchParams({ format: "pdf" });
      if (projectFilter !== "ALL") params.set("projectId", projectFilter);

      const response = await fetch(`/api/reports?${params.toString()}`, {
        cache: "no-store",
      });

      if (response.status === 401) {
        preview.close();
        router.push("/login");
        return;
      }

      if (!response.ok) {
        const data = await readApiResponse(response);
        throw new Error(
          data.error || "Unable to open the report print preview.",
        );
      }

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.toLowerCase().includes("application/pdf")) {
        throw new Error("The report response did not contain a PDF file.");
      }

      const blob = await response.blob();
      if (!blob.size) throw new Error("The generated PDF report is empty.");

      if (preview.closed) return;

      previewUrl = URL.createObjectURL(blob);
      preview.addEventListener(
        "load",
        () => {
          window.setTimeout(() => {
            if (preview.closed) return;

            try {
              preview.focus();
              preview.print();
            } catch {
              setDownloadError(
                "The report opened, but the browser could not start print preview. Use the PDF viewer’s print control.",
              );
            }
          }, 500);
        },
        { once: true },
      );
      preview.location.replace(previewUrl);

      const cleanupTimer = window.setInterval(() => {
        if (preview.closed) {
          window.clearInterval(cleanupTimer);
          URL.revokeObjectURL(previewUrl);
        }
      }, 1000);
    } catch (downloadError) {
      if (!preview.closed) preview.close();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setDownloadError(
        downloadError?.message || "Unable to open the report print preview.",
      );
    } finally {
      setExportingPdf(false);
    }
  }

  return (
    <>
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 18mm 18mm 20mm 18mm;
          }

          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            min-height: 100% !important;
            background: #ffffff !important;
            color: #111827 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          body {
            overflow: visible !important;
          }

          nav,
          aside,
          header,
          button,
          select,
          .print-hide,
          [data-print-hidden="true"] {
            display: none !important;
          }

          .report-shell {
            display: block !important;
            width: 100% !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #111827 !important;
          }

          .report-shell > * {
            position: static !important;
          }

          .report-document {
            width: 100% !important;
            max-width: none !important;
            margin: 0 auto !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #111827 !important;
          }

          .report-body {
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #111827 !important;
          }

          /*
           * COVER
           *
           * The cover intentionally occupies one complete
           * printed page. This is the only forced page break
           * in the report.
           */
          .report-cover {
            width: 100% !important;
            min-height: 245mm !important;
            height: auto !important;
            max-height: none !important;
            box-sizing: border-box !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            margin: 0 !important;
            padding: 18mm !important;
            border: 1px solid #dfe3e8 !important;
            border-radius: 0 !important;
            background:
              radial-gradient(
                circle at 15% 15%,
                rgba(139, 92, 246, 0.07),
                transparent 30%
              ),
              radial-gradient(
                circle at 85% 75%,
                rgba(0, 220, 255, 0.04),
                transparent 28%
              ),
              #ffffff !important;
            color: #111827 !important;
            break-after: page !important;
            page-break-after: always !important;
            overflow: hidden !important;
          }

          .report-cover > * {
            position: relative !important;
            z-index: 2 !important;
          }

          .report-cover > .absolute {
            display: none !important;
          }

          .report-cover h1,
          .report-cover h2,
          .report-cover h3 {
            color: #111827 !important;
          }

          .report-cover p,
          .report-cover span {
            text-shadow: none !important;
          }

          /*
           * DOCUMENT SECTIONS
           *
           * Sections are allowed to flow naturally. Avoiding
           * large whole-card page breaks prevents Chrome from
           * pushing an entire card onto a new page and leaving
           * large blank areas.
           */
          .report-section {
            width: 100% !important;
            margin-left: auto !important;
            margin-right: auto !important;
            box-sizing: border-box !important;
            break-before: auto !important;
            break-after: auto !important;
            break-inside: auto !important;
            page-break-before: auto !important;
            page-break-after: auto !important;
            page-break-inside: auto !important;
          }

          .report-section + .report-section {
            margin-top: 10mm !important;
          }

          .report-section:first-child {
            margin-top: 0 !important;
          }

          /*
           * REPORT CARDS
           *
           * Cards may split when necessary. This is important
           * for long reports and long AI-generated findings.
           */
          .report-card,
          .report-summary-card {
            background: #ffffff !important;
            border: 1px solid #e5e7eb !important;
            box-shadow: none !important;
            break-before: auto !important;
            break-after: auto !important;
            break-inside: auto !important;
            page-break-before: auto !important;
            page-break-after: auto !important;
            page-break-inside: auto !important;
          }

          .report-summary-card {
            padding: 9mm !important;
          }

          .report-card {
            padding: 8mm !important;
          }

          .report-summary-card > div,
          .report-card > div {
            break-inside: auto !important;
            page-break-inside: auto !important;
          }

          /*
           * Keep headings with the content immediately below
           * them, without forcing the entire section to move.
           */
          h1,
          h2,
          h3,
          h4 {
            color: #111827 !important;
          }

          h1,
          h2,
          h3 {
            break-after: avoid !important;
            page-break-after: avoid !important;
          }

          .report-findings h2,
          .report-methodology h2 {
            break-after: avoid !important;
            page-break-after: avoid !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          /*
           * FINDINGS
           *
           * Every finding gets the same bottom spacing.
           * Long findings can split across pages naturally.
           */
          .report-findings {
            margin-top: 10mm !important;
            padding-top: 8mm !important;
            widows: 3;
            orphans: 3;
          }

          .report-finding {
            width: 100% !important;
            box-sizing: border-box !important;
            margin: 0 0 7mm 0 !important;
            padding: 7mm !important;
            border: 1px solid #dfe3e8 !important;
            border-radius: 8px !important;
            background: #ffffff !important;
            color: #111827 !important;
            box-shadow: none !important;
            break-before: auto !important;
            break-after: auto !important;
            break-inside: auto !important;
            page-break-before: auto !important;
            page-break-after: auto !important;
            page-break-inside: auto !important;
            widows: 3;
            orphans: 3;
          }

          /*
           * Keep the finding header together, but allow the
           * description/recommendation/code to flow naturally.
           */
          .report-finding > div:first-child {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          .report-finding h3 {
            color: #111827 !important;
          }

          .report-finding p {
            color: #374151 !important;
          }

          .report-finding pre {
            width: 100% !important;
            box-sizing: border-box !important;
            max-height: none !important;
            height: auto !important;
            overflow: visible !important;
            white-space: pre-wrap !important;
            overflow-wrap: anywhere !important;
            word-break: break-word !important;
            margin-top: 3mm !important;
            border: 1px solid #e5e7eb !important;
            border-radius: 6px !important;
            background: #f8fafc !important;
            color: #1f2937 !important;
            box-shadow: none !important;
          }

          /*
           * METHODOLOGY
           *
           * Fixed spacing keeps the final section visually
           * consistent without forcing a new page.
           */
          .report-methodology {
            margin-top: 10mm !important;
            padding-top: 8mm !important;
            border-color: #e5e7eb !important;
            widows: 3;
            orphans: 3;
          }

          .report-methodology > div {
            border: 1px solid #e5e7eb !important;
            background: #ffffff !important;
            box-shadow: none !important;
            break-inside: auto !important;
            page-break-inside: auto !important;
          }

          /*
           * Print typography/color normalization.
           */
          .text-white {
            color: #111827 !important;
          }

          .text-slate-200 {
            color: #374151 !important;
          }

          .text-slate-300 {
            color: #374151 !important;
          }

          .text-slate-400 {
            color: #4b5563 !important;
          }

          .text-slate-500 {
            color: #6b7280 !important;
          }

          .text-slate-600 {
            color: #9ca3af !important;
          }

          .text-purple-300 {
            color: #7c3aed !important;
          }

          .text-cyan-300 {
            color: #0891b2 !important;
          }

          .text-red-300 {
            color: #dc2626 !important;
          }

          .text-orange-300 {
            color: #ea580c !important;
          }

          .text-yellow-300 {
            color: #ca8a04 !important;
          }

          .text-emerald-300 {
            color: #059669 !important;
          }

          .bg-black,
          .bg-black\\/20,
          .bg-black\\/40,
          .bg-white\\/\\[0\\.025\\],
          .bg-white\\/\\[0\\.04\\],
          .bg-white\\/\\[0\\.03\\],
          .bg-white\\/\\[0\\.06\\] {
            background: #ffffff !important;
          }

          [class*="border-white"] {
            border-color: #e5e7eb !important;
          }

          a {
            color: #111827 !important;
            text-decoration: none !important;
          }

          .report-finding span {
            text-shadow: none !important;
          }

          .report-body > section {
            margin-left: auto !important;
            margin-right: auto !important;
          }

          .report-last-page {
            display: none !important;
          }

          .report-document,
          .report-document * {
            box-shadow: none !important;
            text-shadow: none !important;
          }

          .report-footer {
            color: #6b7280 !important;
          }
        }
      `}</style>

      <div className="report-shell min-h-screen bg-black text-white">
        <Background />

        <div className="relative">
          <Topbar />
          <Sidebar />
        </div>

        <main className="relative z-10 min-h-screen pl-0 pt-16 lg:pl-64">
          <div className="report-document mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
            <section className="report-cover relative flex min-h-[720px] flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.07] bg-black/70 p-8 shadow-2xl backdrop-blur-xl sm:p-12 lg:p-16 print:rounded-none print:border-0 print:bg-white print:p-0">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(139,92,246,0.18),transparent_35%),radial-gradient(circle_at_80%_70%,rgba(0,220,255,0.1),transparent_30%)] print:hidden" />

              <div className="relative">
                <div className="flex items-center justify-between gap-6">
                  <GreyHatZLogo />

                  <div className="print-hide">
                    <button
                      type="button"
                      onClick={printReport}
                      disabled={reportView.exportDisabled}
                      aria-busy={exportingPdf}
                      aria-label="Export security report as PDF"
                      className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-semibold tracking-[0.12em] text-slate-200 transition hover:border-purple-400/30 hover:bg-purple-500/10 hover:text-white disabled:cursor-wait disabled:opacity-60"
                    >
                      {exportingPdf ? "GENERATING PDF..." : "EXPORT PDF"}
                    </button>
                  </div>
                </div>

                <div className="mt-24 max-w-4xl">
                  <div className="mb-5 flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="h-px w-10 bg-purple-400"
                    />

                    <span className="text-[11px] font-bold tracking-[0.3em] text-purple-300">
                      GREY HAT SCOUT SECURITY INTELLIGENCE
                    </span>
                  </div>

                  <h1 className="text-5xl font-semibold tracking-[-0.04em] text-white sm:text-6xl lg:text-7xl print:text-5xl">
                    Security Assessment
                    <span className="block text-slate-400">Report</span>
                  </h1>

                  <p className="mt-8 max-w-2xl text-sm leading-7 text-slate-400 print:text-gray-600">
                    AI-assisted security analysis generated by Grey Hat Scout.
                    This report summarizes discovered findings, severity,
                    remediation guidance, and security posture indicators.
                  </p>
                </div>
              </div>

              <div className="relative grid gap-6 border-t border-white/[0.08] pt-8 sm:grid-cols-3 print:border-gray-200">
                <div>
                  <p className="text-[9px] font-bold tracking-[0.22em] text-slate-500">
                    ASSESSMENT TARGET
                  </p>

                  <p className="mt-2 text-sm font-semibold text-white print:text-gray-900">
                    {reportProjectName}
                  </p>
                </div>

                <div>
                  <p className="text-[9px] font-bold tracking-[0.22em] text-slate-500">
                    GENERATED
                  </p>

                  <p className="mt-2 text-sm font-semibold text-white print:text-gray-900">
                    {formatDateTime(generatedAt)}
                  </p>
                </div>

                <div>
                  <p className="text-[9px] font-bold tracking-[0.22em] text-slate-500">
                    RISK LEVEL
                  </p>

                  <p
                    className={`mt-2 text-sm font-bold ${getRiskAccent(riskLevel)}`}
                  >
                    {riskLevel}
                  </p>
                </div>
              </div>
            </section>

            <section className="report-body mt-8">
              <div className="print-hide mb-6 flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.2em] text-slate-500">
                    REPORT SCOPE
                  </p>

                  <p className="mt-1 text-sm font-medium text-slate-200">
                    {reportProjectName}
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <select
                    aria-label="Select report project"
                    value={projectFilter}
                    disabled={loadingProjects}
                    onChange={(event) => {
                      setProjectFilter(event.target.value);
                    }}
                    className="rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-xs font-medium text-slate-200 outline-none transition focus:border-purple-400/40"
                  >
                    <option value="ALL">All Projects</option>

                    {projects.map((project) => {
                      const id = project.id || project._id;

                      return (
                        <option key={id} value={id}>
                          {getProjectName(project, id)}
                        </option>
                      );
                    })}
                  </select>

                  <button
                    type="button"
                    onClick={clearProjectFilter}
                    className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
                  >
                    CLEAR
                  </button>

                  <button
                    type="button"
                    onClick={retryReport}
                    className="rounded-xl border border-purple-400/20 bg-purple-500/10 px-4 py-2.5 text-xs font-semibold text-purple-300 transition hover:bg-purple-500/15"
                  >
                    REGENERATE
                  </button>
                </div>
              </div>

              {reportError || downloadError || projectError ? (
                <div
                  role="alert"
                  className="print-hide mb-6 rounded-2xl border border-red-400/20 bg-red-500/[0.06] p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold tracking-[0.16em] text-red-300">
                        {reportError ? "REPORT ERROR" : "REQUEST ERROR"}
                      </p>

                      <p className="mt-2 text-sm leading-6 text-red-200/80">
                        {reportError || downloadError || projectError}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={retryReport}
                      className="shrink-0 rounded-lg border border-red-400/20 px-3 py-2 text-[10px] font-bold tracking-[0.12em] text-red-300 hover:bg-red-500/10"
                    >
                      RETRY
                    </button>
                  </div>
                </div>
              ) : null}

              {reportStatus === "loading" || loadingReport ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-3xl border border-white/[0.07] bg-white/[0.025] p-12 text-center"
                >
                  <div
                    aria-hidden="true"
                    className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-purple-400"
                  />

                  <p className="mt-5 text-xs font-bold tracking-[0.2em] text-slate-400">
                    GENERATING SECURITY REPORT
                  </p>

                  <p className="mt-2 text-xs text-slate-600">
                    Aggregating findings and calculating security posture...
                  </p>
                </div>
              ) : !reportView.available ? null : (
                <>
                  <section className="report-section report-summary-card rounded-3xl border border-white/[0.07] bg-white/[0.025] p-6 sm:p-8 print:border-gray-200 print:bg-white">
                    <div className="flex flex-col gap-6 border-b border-white/[0.06] pb-6 sm:flex-row sm:items-end sm:justify-between print:border-gray-200">
                      <div>
                        <p className="text-[10px] font-bold tracking-[0.24em] text-purple-300 print:text-gray-500">
                          01 / EXECUTIVE SUMMARY
                        </p>

                        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white print:text-gray-900">
                          Security posture overview
                        </h2>

                        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400 print:text-gray-600">
                          A high-level view of the security findings detected
                          across the selected assessment scope.
                        </p>
                      </div>

                      <div className="rounded-2xl border border-white/[0.07] bg-black/20 px-5 py-4 print:border-gray-200 print:bg-gray-50">
                        <p className="text-[9px] font-bold tracking-[0.2em] text-slate-500">
                          OVERALL RISK
                        </p>

                        <p
                          className={`mt-1 text-lg font-bold ${getRiskAccent(riskLevel)}`}
                        >
                          {riskLevel}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <StatCard
                        label="TOTAL FINDINGS"
                        value={summary.total}
                        accent="text-white print:text-gray-900"
                        icon="◈"
                      />

                      <StatCard
                        label="CRITICAL"
                        value={summary.critical}
                        accent="text-red-300 print:text-red-700"
                        icon="!"
                      />

                      <StatCard
                        label="HIGH"
                        value={summary.high}
                        accent="text-orange-300 print:text-orange-700"
                        icon="↑"
                      />

                      <StatCard
                        label="MEDIUM"
                        value={summary.medium}
                        accent="text-yellow-300 print:text-yellow-700"
                        icon="•"
                      />

                      <StatCard
                        label="LOW"
                        value={summary.low}
                        accent="text-cyan-300 print:text-cyan-700"
                        icon="↓"
                      />

                      <StatCard
                        label="INFORMATIONAL"
                        value={summary.info}
                        accent="text-slate-300 print:text-gray-700"
                        icon="i"
                      />

                      <StatCard
                        label="OPEN"
                        value={summary.open}
                        accent="text-red-300 print:text-red-700"
                        icon="○"
                      />

                      <StatCard
                        label="RESOLVED"
                        value={summary.resolved}
                        accent="text-emerald-300 print:text-emerald-700"
                        icon="✓"
                      />
                    </div>
                  </section>

                  <section className="report-section mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
                    <div className="report-card rounded-3xl border border-white/[0.07] bg-white/[0.025] p-6 sm:p-8 print:border-gray-200 print:bg-white">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-[10px] font-bold tracking-[0.22em] text-slate-500">
                            ASSESSMENT TARGET
                          </p>

                          <h3 className="mt-2 text-xl font-semibold text-white print:text-gray-900">
                            {reportProjectName}
                          </h3>
                        </div>

                        <span className="shrink-0 rounded-xl border border-purple-400/20 bg-purple-500/10 px-3 py-2 text-[10px] font-bold tracking-[0.12em] text-purple-300">
                          {projectCount ?? "—"} PROJECT
                          {projectCount === 1 ? "" : "S"}
                        </span>
                      </div>

                      <div className="mt-6 grid gap-4 sm:grid-cols-2">
                        <div className="rounded-2xl border border-white/[0.06] bg-black/20 p-4 print:border-gray-200 print:bg-gray-50">
                          <p className="text-[9px] font-bold tracking-[0.18em] text-slate-500">
                            OPEN FINDINGS
                          </p>

                          <p className="mt-2 text-2xl font-semibold text-white print:text-gray-900">
                            {summary.open + summary.inProgress}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            Require active attention
                          </p>
                        </div>

                        <div className="rounded-2xl border border-white/[0.06] bg-black/20 p-4 print:border-gray-200 print:bg-gray-50">
                          <p className="text-[9px] font-bold tracking-[0.18em] text-slate-500">
                            RESOLVED
                          </p>

                          <p className="mt-2 text-2xl font-semibold text-emerald-300 print:text-emerald-700">
                            {summary.resolved + summary.closed}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            Findings marked resolved
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="report-card rounded-3xl border border-white/[0.07] bg-white/[0.025] p-6 sm:p-8 print:border-gray-200 print:bg-white">
                      <p className="text-[10px] font-bold tracking-[0.22em] text-slate-500">
                        SEVERITY DISTRIBUTION
                      </p>

                      <div className="mt-5 space-y-4">
                        {severityBreakdown.map(([label, value]) => {
                          const percentage =
                            summary.total > 0
                              ? Math.round((value / summary.total) * 100)
                              : 0;

                          return (
                            <div key={label}>
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-400 print:text-gray-600">
                                  {label}
                                </span>

                                <span className="font-semibold text-slate-200 print:text-gray-900">
                                  {value}{" "}
                                  <span className="font-normal text-slate-600">
                                    ({percentage}%)
                                  </span>
                                </span>
                              </div>

                              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06] print:bg-gray-200">
                                <div
                                  className="h-full rounded-full bg-current transition-all"
                                  style={{
                                    width: `${percentage}%`,
                                    color:
                                      label === "Critical"
                                        ? "#f87171"
                                        : label === "High"
                                          ? "#fb923c"
                                          : label === "Medium"
                                            ? "#facc15"
                                            : label === "Low"
                                              ? "#22d3ee"
                                              : "#94a3b8",
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </section>

                  {categoryBreakdown.length > 0 ? (
                    <section className="report-section mt-8 rounded-3xl border border-white/[0.07] bg-white/[0.025] p-6 sm:p-8 print:border-gray-200 print:bg-white">
                      <div>
                        <p className="text-[10px] font-bold tracking-[0.22em] text-slate-500">
                          FINDING CATEGORIES
                        </p>

                        <h3 className="mt-2 text-xl font-semibold text-white print:text-gray-900">
                          Security issue distribution
                        </h3>
                      </div>

                      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {categoryBreakdown.map(([category, count]) => (
                          <div
                            key={category}
                            className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-black/20 px-4 py-3 print:border-gray-200 print:bg-gray-50"
                          >
                            <span className="text-xs text-slate-400 print:text-gray-600">
                              {category}
                            </span>

                            <span className="text-sm font-semibold text-white print:text-gray-900">
                              {count}
                            </span>
                          </div>
                        ))}
                      </div>
                    </section>
                  ) : null}

                  <section className="report-section report-findings mt-8 border-t border-white/[0.06] pt-8 print:border-gray-200">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <p className="text-[10px] font-bold tracking-[0.22em] text-purple-300 print:text-gray-500">
                          02 / SECURITY FINDINGS
                        </p>

                        <h2 className="mt-2 text-2xl font-semibold text-white print:text-gray-900">
                          Detailed findings
                        </h2>

                        <p className="mt-2 text-sm text-slate-400 print:text-gray-600">
                          {reportView.findingCount} finding
                          {reportView.findingCount === 1 ? "" : "s"} included in
                          this assessment.
                        </p>
                      </div>

                      <div className="text-xs text-slate-600 print:text-gray-500">
                        Generated {formatDate(generatedAt)}
                      </div>
                    </div>

                    {reportView.showEmptyState ? (
                      <div className="mt-6 rounded-3xl border border-emerald-400/20 bg-emerald-500/[0.05] p-10 text-center print:border-emerald-200 print:bg-emerald-50">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-400/20 bg-emerald-500/10 text-xl text-emerald-300 print:text-emerald-700">
                          ✓
                        </div>

                        <h3 className="mt-5 text-lg font-semibold text-emerald-200 print:text-emerald-800">
                          No security findings detected
                        </h3>

                        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-400 print:text-gray-600">
                          Grey Hat Scout did not return any findings for the
                          selected scope. This does not guarantee that the
                          application is completely secure.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-6 space-y-5">
                        {findings.map((finding, index) => {
                          const severity = normalizeSeverity(
                            finding.severity || finding.priority,
                          );

                          const status = normalizeStatus(
                            finding.status || finding.state,
                          );

                          const fixStatus = normalizeFixStatus(
                            finding.fixStatus ||
                              finding.fixAvailability ||
                              finding.remediationStatus,
                          );

                          const title = getFindingTitle(finding);

                          const description = getFindingDescription(finding);

                          const recommendation =
                            getFindingRecommendation(finding);

                          const code = getFindingCode(finding);

                          const location = getFindingLocation(finding);

                          return (
                            <article
                              key={
                                finding.id ||
                                finding._id ||
                                `${title}-${location}-${index}`
                              }
                              className="report-finding rounded-3xl border border-white/[0.07] bg-white/[0.025] p-6 print:border-gray-200 print:bg-white"
                            >
                              <div className="flex flex-col gap-4 border-b border-white/[0.06] pb-5 sm:flex-row sm:items-start sm:justify-between print:border-gray-200">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-[9px] font-bold tracking-[0.2em] text-slate-600">
                                      FINDING{" "}
                                      {String(index + 1).padStart(2, "0")}
                                    </span>

                                    <SeverityBadge severity={severity} />
                                  </div>

                                  <h3 className="mt-3 text-lg font-semibold text-white print:text-gray-900">
                                    {title}
                                  </h3>
                                </div>

                                <div className="flex shrink-0 flex-wrap gap-2">
                                  <StatusBadge status={status} />

                                  <FixStatusBadge status={fixStatus} />
                                </div>
                              </div>

                              <div className="mt-6">
                                <div>
                                  <p className="text-[9px] font-bold tracking-[0.18em] text-slate-500">
                                    DESCRIPTION
                                  </p>

                                  <FormattedText
                                    value={description}
                                    className="mt-2 text-sm leading-7 text-slate-400 print:text-gray-700"
                                  />
                                </div>

                                <div className="mt-6">
                                  <p className="text-[9px] font-bold tracking-[0.18em] text-slate-500">
                                    RECOMMENDATION
                                  </p>

                                  <FormattedText
                                    value={recommendation}
                                    className="mt-2 text-sm leading-7 text-slate-400 print:text-gray-700"
                                  />
                                </div>

                                {code ? (
                                  <div className="mt-6">
                                    <p className="text-[9px] font-bold tracking-[0.18em] text-slate-500">
                                      CODE / EVIDENCE
                                    </p>

                                    <FormattedText
                                      as="pre"
                                      variant="evidence"
                                      value={code}
                                      className="mt-2 max-h-72 overflow-auto rounded-2xl border border-white/[0.06] bg-black/40 p-4 font-mono text-[11px] leading-6 text-slate-300 print:border-gray-200 print:bg-gray-50 print:text-gray-800"
                                    />
                                  </div>
                                ) : null}
                              </div>

                              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                                <div className="rounded-2xl border border-white/[0.06] bg-black/20 p-4 print:border-gray-200 print:bg-gray-50">
                                  <p className="text-[9px] font-bold tracking-[0.18em] text-slate-500">
                                    CATEGORY
                                  </p>

                                  <p className="mt-2 text-xs font-medium text-slate-300 print:text-gray-700">
                                    {FINDING_CATEGORY_LABELS[
                                      finding.category
                                    ] || "Other"}
                                  </p>
                                </div>

                                {finding.cwe || finding.cve ? (
                                  <div className="rounded-2xl border border-white/[0.06] bg-black/20 p-4 print:border-gray-200 print:bg-gray-50">
                                    <p className="text-[9px] font-bold tracking-[0.18em] text-slate-500">
                                      SECURITY REFERENCE
                                    </p>

                                    <p className="mt-2 font-mono text-xs font-medium text-slate-300 print:text-gray-700">
                                      {finding.cwe || finding.cve}
                                    </p>
                                  </div>
                                ) : null}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  <section className="report-section report-methodology mt-12 border-t border-white/[0.06] pt-8 print:border-gray-200">
                    <div className="rounded-3xl border border-white/[0.07] bg-white/[0.025] p-6 sm:p-8 print:border-gray-200 print:bg-white">
                      <p className="text-[10px] font-bold tracking-[0.22em] text-purple-300 print:text-gray-500">
                        03 / METHODOLOGY
                      </p>

                      <h2 className="mt-2 text-2xl font-semibold text-white print:text-gray-900">
                        How this assessment should be interpreted
                      </h2>

                      <div className="mt-6 grid gap-5 md:grid-cols-2">
                        <div className="rounded-2xl border border-white/[0.06] bg-black/20 p-5 print:border-gray-200 print:bg-gray-50">
                          <p className="text-sm font-semibold text-white print:text-gray-900">
                            AI-assisted analysis
                          </p>

                          <p className="mt-2 text-sm leading-7 text-slate-400 print:text-gray-600">
                            Grey Hat Scout analyzes available project and
                            security data to identify potentially risky
                            patterns, prioritize findings, and provide
                            remediation guidance.
                          </p>
                        </div>

                        <div className="rounded-2xl border border-white/[0.06] bg-black/20 p-5 print:border-gray-200 print:bg-gray-50">
                          <p className="text-sm font-semibold text-white print:text-gray-900">
                            Severity prioritization
                          </p>

                          <p className="mt-2 text-sm leading-7 text-slate-400 print:text-gray-600">
                            Findings are grouped by severity so engineering
                            teams can quickly identify issues that may require
                            immediate review.
                          </p>
                        </div>

                        <div className="rounded-2xl border border-white/[0.06] bg-black/20 p-5 print:border-gray-200 print:bg-gray-50">
                          <p className="text-sm font-semibold text-white print:text-gray-900">
                            Remediation guidance
                          </p>

                          <p className="mt-2 text-sm leading-7 text-slate-400 print:text-gray-600">
                            Recommendations are intended to accelerate
                            investigation and remediation. They should be
                            reviewed by the appropriate engineering or security
                            owner before implementation.
                          </p>
                        </div>

                        <div className="rounded-2xl border border-white/[0.06] bg-black/20 p-5 print:border-gray-200 print:bg-gray-50">
                          <p className="text-sm font-semibold text-white print:text-gray-900">
                            Human validation
                          </p>

                          <p className="mt-2 text-sm leading-7 text-slate-400 print:text-gray-600">
                            AI-generated findings are assessment outputs and
                            should be validated against the application&apos;s
                            actual runtime behavior, deployment environment,
                            dependencies, and threat model before security
                            decisions are finalized.
                          </p>
                        </div>
                      </div>

                      <div className="mt-6 rounded-2xl border border-purple-400/15 bg-purple-500/[0.05] p-5 print:border-purple-200 print:bg-purple-50">
                        <p className="text-xs font-semibold text-purple-200 print:text-purple-800">
                          Security note
                        </p>

                        <p className="mt-2 text-sm leading-7 text-slate-400 print:text-gray-700">
                          This report is an engineering security aid rather than
                          a guarantee of application security. Additional manual
                          testing, dependency review, infrastructure review, and
                          threat modeling may be required depending on the
                          application and deployment environment.
                        </p>
                      </div>
                    </div>
                  </section>
                </>
              )}
            </section>
          </div>
        </main>
      </div>
    </>
  );
}
