"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import Sidebar from "@/component/layout/Sidebar";
import Topbar from "@/component/layout/Topbar";
import Background from "@/component/Background";
import FormattedText from "@/component/FormattedText";
import { generateFallbackImpact } from "@/lib/findingImpact";
import { aggregateCanonicalFindings } from "@/lib/findingDeduplication.mjs";
import {
  getFindingCategoryLabel,
  normalizeFindingCategory,
} from "@/lib/findingCategory.mjs";

const STATUS_FILTERS = ["ALL", "OPEN", "RESOLVED", "IGNORED"];

const SEVERITY_FILTERS = ["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"];

const severityStyles = {
  CRITICAL: "border-red-500/20 bg-red-500/[0.06] text-red-300",
  HIGH: "border-orange-500/20 bg-orange-500/[0.06] text-orange-300",
  MEDIUM: "border-yellow-500/20 bg-yellow-500/[0.06] text-yellow-300",
  LOW: "border-blue-500/20 bg-blue-500/[0.06] text-blue-300",
  INFO: "border-white/[0.08] bg-white/[0.03] text-[#8B929F]",
};

const statusStyles = {
  OPEN: "border-[#8B5CF6]/20 bg-[#8B5CF6]/[0.06] text-[#A78BFA]",
  RESOLVED: "border-emerald-500/20 bg-emerald-500/[0.06] text-emerald-300",
  IGNORED: "border-white/[0.08] bg-white/[0.03] text-[#68707D]",
};

function SeverityBadge({ severity }) {
  const normalized = String(severity || "INFO").toUpperCase();

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md border px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.14em] ${
        severityStyles[normalized] || severityStyles.INFO
      }`}
    >
      {normalized}
    </span>
  );
}

function StatusBadge({ status }) {
  const normalized = String(status || "OPEN").toUpperCase();

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md border px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.14em] ${
        statusStyles[normalized] || statusStyles.OPEN
      }`}
    >
      {normalized}
    </span>
  );
}

function formatDate(date) {
  if (!date) return "Unknown";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Unknown";
  }

  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function normalizeFinding(finding) {
  return {
    ...finding,

    id: finding?.id,

    title: finding?.title || "Untitled finding",

    description: finding?.description || "No description available.",

    category: normalizeFindingCategory(finding?.category, finding),

    severity: String(finding?.severity || "INFO").toUpperCase(),

    status: String(finding?.status || "OPEN").toUpperCase(),

    confidence:
      typeof finding?.confidence === "number"
        ? finding.confidence
        : Number(finding?.confidence) || 0,

    evidence: finding?.evidence || "",

    recommendation: finding?.recommendation || "",

    filename: finding?.filename || "",

    language: finding?.language || "",

    fixExplanation: finding?.fixExplanation || "",

    originalCode: finding?.originalCode || "",

    patchedCode: finding?.patchedCode || "",

    fixStatus: finding?.fixStatus || "NOT_STARTED",

    verifiedAt: finding?.verifiedAt || null,
  };
}

function getActionDetails(action) {
  switch (action) {
    case "IGNORE":
      return {
        title: "Ignore Finding",
        description:
          "The finding will remain stored but will no longer appear as an active issue.",
        confirmLabel: "Ignore",
        confirmClass:
          "border-[#8B5CF6]/20 bg-[#8B5CF6]/10 text-[#A78BFA] hover:bg-[#8B5CF6]/15",
      };

    case "RESOLVE":
      return {
        title: "Resolve Finding",
        description: "Confirm that this finding has been addressed.",
        confirmLabel: "Resolve",
        confirmClass:
          "border-emerald-500/20 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15",
      };

    case "REOPEN":
      return {
        title: "Reopen Finding",
        description: "Move this finding back to the active workload.",
        confirmLabel: "Reopen",
        confirmClass:
          "border-cyan-500/20 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/15",
      };

    case "DELETE":
      return {
        title: "Delete Finding",
        description:
          "This action cannot be undone. Are you sure you want to delete this finding?",
        confirmLabel: "Delete",
        confirmClass:
          "border-red-500/20 bg-red-500/10 text-red-300 hover:bg-red-500/15",
      };

    default:
      return {
        title: "Update Finding",
        description: "Confirm this status change.",
        confirmLabel: "Confirm",
        confirmClass: "border-[#8B5CF6]/20 bg-[#8B5CF6]/10 text-[#A78BFA]",
      };
  }
}

function FindingsWorkspace({ initialProjectId = "" }) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [findings, setFindings] = useState([]);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("ALL");

  const [severityFilter, setSeverityFilter] = useState("ALL");

  const [projectFilter, setProjectFilter] = useState(initialProjectId);

  const [projectName, setProjectName] = useState("");

  const [projectOptions, setProjectOptions] = useState([]);

  const [projectsLoading, setProjectsLoading] = useState(false);

  const [projectsError, setProjectsError] = useState("");

  const [selectedFinding, setSelectedFinding] = useState(null);

  const [pendingAction, setPendingAction] = useState(null);

  const [updatingFindingId, setUpdatingFindingId] = useState(null);

  const [deletingFindingId, setDeletingFindingId] = useState(null);

  const loadFindings = useCallback(
    async ({ signal, silent = false } = {}) => {
      try {
        if (silent) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const params = new URLSearchParams();

        if (projectFilter) {
          params.set("projectId", projectFilter);
        }

        const query = params.toString();
        const endpoint = query ? `/api/findings?${query}` : "/api/findings";

        const response = await fetch(endpoint, {
          method: "GET",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
          signal,
        });

        let data;

        try {
          data = await response.json();
        } catch {
          throw new Error("The server returned an invalid response.");
        }

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Failed to load findings.");
        }

        setFindings(
          Array.isArray(data.findings)
            ? data.findings.map(normalizeFinding)
            : [],
        );
        setProjectName(data.project?.name || "");
      } catch (err) {
        if (err?.name === "AbortError") {
          return;
        }

        console.error("Findings loading error:", err);

        setError(err?.message || "Failed to load findings.");
      } finally {
        if (signal?.aborted) {
          return;
        }

        setLoading(false);
        setRefreshing(false);
      }
    },
    [projectFilter],
  );

  useEffect(() => {
    const controller = new AbortController();

    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        loadFindings({
          signal: controller.signal,
        });
      }
    });

    return () => {
      controller.abort();
    };
  }, [loadFindings]);

  const summary = useMemo(() => {
    const canonicalFindings = aggregateCanonicalFindings(findings);
    return {
      total: canonicalFindings.length,

      open: canonicalFindings.filter((finding) => finding.status === "OPEN")
        .length,

      resolved: canonicalFindings.filter(
        (finding) => finding.status === "RESOLVED",
      ).length,

      ignored: canonicalFindings.filter(
        (finding) => finding.status === "IGNORED",
      ).length,

      critical: canonicalFindings.filter(
        (finding) => finding.severity === "CRITICAL",
      ).length,
      info: canonicalFindings.filter((finding) => finding.severity === "INFO")
        .length,
    };
  }, [findings]);

  const filteredFindings = useMemo(() => {
    const query = search.trim().toLowerCase();

    return findings.filter((finding) => {
      const matchesStatus =
        statusFilter === "ALL" || finding.status === statusFilter;

      const matchesSeverity =
        severityFilter === "ALL" || finding.severity === severityFilter;

      if (!matchesStatus || !matchesSeverity) {
        return false;
      }

      if (!query) {
        return true;
      }

      const searchable = [
        finding.title,
        finding.description,
        finding.category,
        finding.severity,
        finding.status,
        finding.filename,
        finding.language,
        finding.evidence,
        finding.recommendation,
      ]
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [findings, search, statusFilter, severityFilter]);

  function requestAction(finding, action) {
    setPendingAction({
      finding,
      action,
    });
  }

  async function updateFindingStatus(finding, nextStatus) {
    if (!finding?.id) {
      return;
    }

    try {
      setUpdatingFindingId(finding.id);

      setError("");

      const response = await fetch(
        `/api/findings/${encodeURIComponent(finding.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            status: nextStatus,
          }),
        },
      );

      let data;

      try {
        data = await response.json();
      } catch {
        throw new Error("The server returned an invalid response.");
      }

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to update finding.");
      }

      const updatedFinding = normalizeFinding(
        data.finding || {
          ...finding,
          status: nextStatus,
        },
      );

      setFindings((current) =>
        current.map((item) =>
          item.id === finding.id
            ? {
                ...item,
                ...updatedFinding,
                status: nextStatus,
              }
            : item,
        ),
      );

      setSelectedFinding((current) =>
        current?.id === finding.id
          ? {
              ...current,
              ...updatedFinding,
              status: nextStatus,
            }
          : current,
      );

      setPendingAction(null);
    } catch (err) {
      console.error("Finding status update error:", err);

      setError(err?.message || "Failed to update finding.");
    } finally {
      setUpdatingFindingId(null);
    }
  }

  async function confirmAction() {
    if (!pendingAction?.finding) {
      return;
    }

    const { finding, action } = pendingAction;

    if (action === "DELETE") {
      await deleteFinding(finding);
      return;
    }

    const nextStatus =
      action === "IGNORE"
        ? "IGNORED"
        : action === "RESOLVE"
          ? "RESOLVED"
          : "OPEN";

    await updateFindingStatus(finding, nextStatus);
  }

  async function deleteFinding(finding) {
    if (!finding?.id) {
      return;
    }

    try {
      setDeletingFindingId(finding.id);

      setError("");

      const response = await fetch(
        `/api/findings/${encodeURIComponent(finding.id)}`,
        {
          method: "DELETE",
          headers: {
            Accept: "application/json",
          },
        },
      );

      let data;

      try {
        data = await response.json();
      } catch {
        throw new Error("The server returned an invalid response.");
      }

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to delete finding.");
      }

      setFindings((current) =>
        current.filter((item) => item.id !== finding.id),
      );

      setSelectedFinding((current) =>
        current?.id === finding.id ? null : current,
      );

      setPendingAction(null);
    } catch (err) {
      console.error("Finding deletion error:", err);

      setError(err?.message || "Failed to delete finding.");
    } finally {
      setDeletingFindingId(null);
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadProjectOptions() {
      setProjectsLoading(true);
      setProjectsError("");

      try {
        const projectRequestInit = {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
          headers: { Accept: "application/json" },
          signal: controller.signal,
        };

        const [activeResponse, archivedResponse] = await Promise.all([
          fetch("/api/projects", projectRequestInit),
          fetch("/api/projects?archived=true", projectRequestInit),
        ]);

        const activeData = await activeResponse.json().catch(() => null);
        const archivedData = await archivedResponse.json().catch(() => null);

        if (activeResponse.status === 401 || archivedResponse.status === 401) {
          router.push("/login");
          return;
        }

        if (!activeResponse.ok || !activeData?.success) {
          throw new Error(activeData?.error || "Unable to load projects.");
        }

        if (!archivedResponse.ok || !archivedData?.success) {
          throw new Error(archivedData?.error || "Unable to load projects.");
        }

        const mergedProjects = new Map();

        for (const project of [
          ...(Array.isArray(activeData.projects) ? activeData.projects : []),
          ...(Array.isArray(archivedData.projects)
            ? archivedData.projects
            : []),
        ]) {
          const id = String(project?.id || project?._id || "");

          if (!id || mergedProjects.has(id)) {
            continue;
          }

          mergedProjects.set(id, project);
        }

        if (!controller.signal.aborted) {
          setProjectOptions([...mergedProjects.values()]);
        }
      } catch (err) {
        if (err?.name === "AbortError" || controller.signal.aborted) {
          return;
        }

        console.error("Findings projects error:", err);

        if (!controller.signal.aborted) {
          setProjectOptions([]);
          setProjectsError(err?.message || "Unable to load projects.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setProjectsLoading(false);
        }
      }
    }

    loadProjectOptions();

    return () => controller.abort();
  }, [router]);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key !== "Escape") {
        return;
      }

      if (pendingAction) {
        setPendingAction(null);
        return;
      }

      if (selectedFinding) {
        setSelectedFinding(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [pendingAction, selectedFinding]);

  const hasFilters =
    Boolean(search) ||
    statusFilter !== "ALL" ||
    severityFilter !== "ALL" ||
    Boolean(projectFilter);

  function clearProjectFilter() {
    setError("");
    setProjectFilter("");

    if (searchParams.toString()) {
      router.replace("/findings");
    }
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("ALL");
    setSeverityFilter("ALL");
  }

  return (
    <>
      <style jsx global>{`
        html {
          scrollbar-width: thin;
          scrollbar-color: rgba(139, 92, 246, 0.65) rgba(255, 255, 255, 0.04);
        }

        body {
          scrollbar-width: thin;
          scrollbar-color: rgba(139, 92, 246, 0.65) rgba(255, 255, 255, 0.04);
          background: #000;
        }

        ::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }

        ::-webkit-scrollbar-track {
          background: #030303;
        }

        ::-webkit-scrollbar-thumb {
          background: linear-gradient(
            180deg,
            rgba(139, 92, 246, 0.75),
            rgba(0, 220, 255, 0.55)
          );
          border: 2px solid #030303;
          border-radius: 999px;
        }

        ::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(
            180deg,
            rgba(139, 92, 246, 0.95),
            rgba(0, 220, 255, 0.8)
          );
        }

        ::selection {
          background: rgba(139, 92, 246, 0.28);
          color: #fff;
        }
      `}</style>

      <div className="relative min-h-screen overflow-x-clip bg-black text-white">
        <Background />

        <div className="relative">
          <Topbar />
          <Sidebar />

          <main className="min-h-screen min-w-0 overflow-x-clip pt-16 lg:ml-64">
            <div className="w-full min-w-0 p-4 sm:p-6 lg:p-8">
              {}
              <header className="mb-6 flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h1 className="break-words text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    Security Findings
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    loadFindings({
                      silent: true,
                    })
                  }
                  disabled={refreshing || loading}
                  className="flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] px-4 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#68707D] transition hover:border-[#8B5CF6]/20 hover:bg-[#8B5CF6]/[0.03] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  <span
                    aria-hidden="true"
                    className={refreshing ? "animate-spin" : ""}
                  >
                    ↻
                  </span>

                  {refreshing ? "Refreshing" : "Refresh"}
                </button>
              </header>

              {}
              {error && (
                <div
                  role="alert"
                  className="mb-5 flex min-w-0 items-center justify-between gap-4 rounded-xl border border-red-500/10 bg-red-500/[0.04] px-4 py-3"
                >
                  <p className="min-w-0 break-words text-xs text-red-300/80">
                    {error}
                  </p>

                  <button
                    type="button"
                    onClick={() => loadFindings()}
                    className="shrink-0 text-[9px] font-semibold uppercase tracking-[0.15em] text-red-300 hover:text-white"
                  >
                    Retry
                  </button>
                </div>
              )}

              {}
              <section
                aria-label="Finding summary"
                className="mb-5 grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-5"
              >
                {[
                  ["TOTAL", summary.total],
                  ["OPEN", summary.open],
                  ["CRITICAL", summary.critical],
                  ["RESOLVED", summary.resolved],
                  ["IGNORED", summary.ignored],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="min-w-0 rounded-xl border border-white/[0.06] bg-[#070707]/85 p-4 backdrop-blur-xl"
                  >
                    <p className="truncate text-[8px] font-semibold uppercase tracking-[0.18em] text-[#454C57]">
                      {label}
                    </p>

                    <p className="mt-3 text-2xl font-semibold text-white">
                      {loading ? "—" : value}
                    </p>
                  </div>
                ))}
              </section>

              {}
              <section className="mb-5 min-w-0 rounded-2xl border border-white/[0.07] bg-[#070707]/85 p-4 backdrop-blur-xl">
                <div className="flex min-w-0 flex-col gap-4">
                  <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
                    <div className="min-w-0">
                      <label
                        htmlFor="findings-search"
                        className="mb-1.5 block text-[8px] font-semibold uppercase tracking-[0.2em] text-[#555D6B]"
                      >
                        Search
                      </label>

                      <input
                        id="findings-search"
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search findings..."
                        aria-label="Search findings"
                        className="h-10 w-full min-w-0 rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 text-xs text-white outline-none transition placeholder:text-[#454C57] hover:border-white/[0.1] focus:border-[#8B5CF6]/40 focus:bg-[#8B5CF6]/[0.04]"
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="mb-1.5 flex min-w-0 items-center justify-between gap-2">
                        <label
                          htmlFor="findings-project-filter"
                          className="block text-[8px] font-semibold uppercase tracking-[0.2em] text-[#555D6B]"
                        >
                          Project
                        </label>

                        {projectFilter ? (
                          <button
                            type="button"
                            onClick={clearProjectFilter}
                            className="shrink-0 text-[8px] font-semibold uppercase tracking-[0.15em] text-[#8B5CF6] transition hover:text-white"
                          >
                            Clear
                          </button>
                        ) : null}
                      </div>

                      <select
                        id="findings-project-filter"
                        aria-label="Filter findings by project"
                        value={projectFilter}
                        disabled={projectsLoading}
                        onChange={(event) => {
                          const next = event.target.value;
                          setError("");
                          setProjectFilter(next);

                          if (next) {
                            router.replace(
                              `/findings?projectId=${encodeURIComponent(next)}`,
                            );
                          } else if (searchParams.toString()) {
                            router.replace("/findings");
                          }
                        }}
                        className="h-10 w-full min-w-0 cursor-pointer rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 text-xs text-white outline-none transition hover:border-white/[0.1] focus:border-[#8B5CF6]/40 focus:bg-[#8B5CF6]/[0.04] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <option value="" className="bg-[#09090b]">
                          All projects
                        </option>

                        {projectOptions.map((project) => {
                          const id = String(project?.id || project?._id || "");
                          const name =
                            project?.name ||
                            project?.title ||
                            "Untitled project";
                          const archived = Boolean(project?.archivedAt);

                          if (!id) {
                            return null;
                          }

                          return (
                            <option
                              key={id}
                              value={id}
                              className="bg-[#09090b]"
                            >
                              {archived ? `${name} (archived)` : name}
                            </option>
                          );
                        })}

                        {projectFilter &&
                          !projectOptions.some(
                            (project) =>
                              String(project?.id || project?._id || "") ===
                              projectFilter,
                          ) && (
                            <option
                              value={projectFilter}
                              className="bg-[#09090b]"
                            >
                              {projectName || "Selected project"}
                            </option>
                          )}
                      </select>

                      {projectsLoading ? (
                        <p className="mt-1.5 text-[10px] leading-4 text-[#555D6B]">
                          Loading projects…
                        </p>
                      ) : null}

                      {!projectsLoading &&
                      !projectsError &&
                      projectOptions.length === 0 ? (
                        <p className="mt-1.5 text-[10px] leading-4 text-[#555D6B]">
                          No projects yet. Create one to filter findings.
                        </p>
                      ) : null}

                      {projectsError ? (
                        <p
                          role="alert"
                          className="mt-1.5 text-[10px] leading-4 text-red-300"
                        >
                          {projectsError}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2">
                    <div className="min-w-0">
                      <p className="mb-1.5 block text-[8px] font-semibold uppercase tracking-[0.2em] text-[#555D6B]">
                        Status
                      </p>

                      <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {STATUS_FILTERS.map((filter) => (
                          <button
                            key={filter}
                            type="button"
                            onClick={() => setStatusFilter(filter)}
                            aria-pressed={statusFilter === filter}
                            className={`h-10 shrink-0 rounded-lg border px-3 text-[9px] font-semibold uppercase tracking-[0.12em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/40 ${
                              statusFilter === filter
                                ? "border-[#8B5CF6]/20 bg-[#8B5CF6]/[0.08] text-[#A78BFA]"
                                : "border-white/[0.06] bg-white/[0.015] text-[#555D6B] hover:border-white/[0.1] hover:text-[#8B929F]"
                            }`}
                          >
                            {filter}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="min-w-0">
                      <p className="mb-1.5 block text-[8px] font-semibold uppercase tracking-[0.2em] text-[#555D6B]">
                        Severity
                      </p>

                      <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {SEVERITY_FILTERS.map((filter) => (
                          <button
                            key={filter}
                            type="button"
                            onClick={() => setSeverityFilter(filter)}
                            aria-pressed={severityFilter === filter}
                            className={`h-10 shrink-0 rounded-lg border px-3 text-[9px] font-semibold uppercase tracking-[0.12em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/30 ${
                              severityFilter === filter
                                ? "border-cyan-400/15 bg-cyan-400/[0.05] text-cyan-300"
                                : "border-white/[0.06] bg-white/[0.015] text-[#555D6B] hover:border-white/[0.1] hover:text-[#8B929F]"
                            }`}
                          >
                            {filter}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {}
              {!loading && (
                <div className="mb-3 flex min-w-0 items-center justify-between gap-4 px-1">
                  <p className="text-[8px] font-semibold uppercase tracking-[0.2em] text-[#454C57]">
                    {filteredFindings.length}{" "}
                    {filteredFindings.length === 1 ? "FINDING" : "FINDINGS"}
                  </p>

                  {hasFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="shrink-0 text-[8px] font-semibold uppercase tracking-[0.15em] text-[#8B5CF6] hover:text-white"
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}

              {}
              {loading && (
                <div className="space-y-3" aria-label="Loading findings">
                  {[1, 2, 3, 4, 5].map((item) => (
                    <div
                      key={item}
                      className="h-28 animate-pulse rounded-2xl border border-white/[0.06] bg-[#070707]/85"
                    />
                  ))}
                </div>
              )}

              {}
              {!loading && filteredFindings.length === 0 && (
                <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#070707]/70 px-6 py-14 text-center">
                  <h2 className="text-sm font-medium text-[#B8BDC7]">
                    No findings
                  </h2>

                  <p className="mt-2 text-xs text-[#555D6B]">
                    {hasFilters
                      ? "No findings match the current filters."
                      : "No security findings have been detected yet."}
                  </p>
                </div>
              )}

              {}
              {!loading && filteredFindings.length > 0 && (
                <section
                  className="min-w-0 space-y-3"
                  aria-label="Security findings"
                >
                  {filteredFindings.map((finding) => {
                    const selected = selectedFinding?.id === finding.id;

                    const updating = updatingFindingId === finding.id;

                    return (
                      <article
                        key={finding.id}
                        className={`min-w-0 overflow-hidden rounded-2xl border bg-[#070707]/85 backdrop-blur-xl transition ${
                          selected
                            ? "border-[#8B5CF6]/20"
                            : "border-white/[0.07] hover:border-white/[0.11]"
                        }`}
                      >
                        {}
                        <div className="min-w-0 p-4 sm:p-5">
                          <div className="flex min-w-0 flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedFinding(selected ? null : finding)
                              }
                              className="min-w-0 flex-1 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/40"
                              aria-expanded={selected}
                            >
                              <div className="flex min-w-0 flex-wrap items-center gap-2">
                                <SeverityBadge severity={finding.severity} />

                                <StatusBadge status={finding.status} />

                                <span className="inline-flex shrink-0 items-center rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.14em] text-[#555D6B]">
                                  {getFindingCategoryLabel(finding.category)}
                                </span>
                                {finding.duplicateOfId ? (
                                  <span className="inline-flex shrink-0 items-center rounded-md border border-amber-500/15 bg-amber-500/[0.04] px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.14em] text-amber-300">
                                    Duplicate record
                                  </span>
                                ) : null}
                              </div>

                              <h2 className="mt-3 break-words text-sm font-medium text-[#B8BDC7] sm:text-base">
                                {finding.title}
                              </h2>

                              <FormattedText
                                value={finding.description}
                                className="mt-2 line-clamp-2 max-w-4xl text-xs leading-6 text-[#68707D]"
                              />

                              <div className="mt-3 flex min-w-0 flex-wrap gap-x-4 gap-y-2 text-[8px] uppercase tracking-[0.12em] text-[#454C57]">
                                {finding.filename && (
                                  <span className="max-w-full truncate">
                                    FILE{" "}
                                    <span className="text-[#68707D]">
                                      {finding.filename}
                                    </span>
                                  </span>
                                )}

                                {finding.language && (
                                  <span>
                                    LANG{" "}
                                    <span className="text-[#68707D]">
                                      {finding.language}
                                    </span>
                                  </span>
                                )}

                                <span>
                                  CONFIDENCE{" "}
                                  <span className="text-[#68707D]">
                                    {finding.confidence}%
                                  </span>
                                </span>

                                <span>{formatDate(finding.createdAt)}</span>
                              </div>
                            </button>

                            {}
                            <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-2">
                              {finding.status === "OPEN" && (
                                <>
                                  <button
                                    type="button"
                                    disabled={updating}
                                    onClick={() =>
                                      requestAction(finding, "RESOLVE")
                                    }
                                    className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.05] px-3 py-2 text-[8px] font-semibold uppercase tracking-[0.14em] text-emerald-300 transition hover:bg-emerald-500/[0.1] disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    Resolve
                                  </button>

                                  <button
                                    type="button"
                                    disabled={updating}
                                    onClick={() =>
                                      requestAction(finding, "IGNORE")
                                    }
                                    className="rounded-lg border border-white/[0.08] bg-white/[0.02] px-3 py-2 text-[8px] font-semibold uppercase tracking-[0.14em] text-[#68707D] transition hover:border-[#8B5CF6]/20 hover:bg-[#8B5CF6]/[0.05] hover:text-[#A78BFA] disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    Ignore
                                  </button>
                                </>
                              )}

                              {(finding.status === "RESOLVED" ||
                                finding.status === "IGNORED") && (
                                <button
                                  type="button"
                                  disabled={updating}
                                  onClick={() =>
                                    requestAction(finding, "REOPEN")
                                  }
                                  className="rounded-lg border border-cyan-500/20 bg-cyan-500/[0.05] px-3 py-2 text-[8px] font-semibold uppercase tracking-[0.14em] text-cyan-300 transition hover:bg-cyan-500/[0.1] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  Reopen
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={
                                  updating || deletingFindingId === finding.id
                                }
                                onClick={() => requestAction(finding, "DELETE")}
                                className="rounded-lg border border-red-500/20 bg-red-500/[0.05] px-3 py-2 text-[8px] font-semibold uppercase tracking-[0.14em] text-red-300 transition hover:bg-red-500/[0.1] disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                {deletingFindingId === finding.id
                                  ? "DELETING..."
                                  : "Delete"}
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedFinding(selected ? null : finding)
                                }
                                className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[8px] font-semibold uppercase tracking-[0.14em] text-[#555D6B] transition hover:border-white/[0.1] hover:text-[#B8BDC7]"
                                aria-expanded={selected}
                              >
                                {selected ? "Collapse" : "Details"}
                              </button>
                            </div>
                          </div>
                        </div>

                        {}
                        {selected && (
                          <div className="min-w-0 border-t border-white/[0.06] bg-black/20 p-4 sm:p-5">
                            <div className="grid min-w-0 gap-4 lg:grid-cols-2">
                              <div className="min-w-0 rounded-xl border border-white/[0.06] bg-black/30 p-4">
                                <p className="text-[8px] font-semibold uppercase tracking-[0.2em] text-[#454C57]">
                                  Evidence
                                </p>

                                <FormattedText
                                  as="pre"
                                  variant="evidence"
                                  value={finding.evidence}
                                  fallback="No evidence provided."
                                  className="mt-3 max-h-72 min-w-0 max-w-full overflow-auto rounded-lg border border-white/[0.05] bg-black/40 p-3 font-mono text-[10px] leading-5 text-[#68707D]"
                                />
                              </div>

                              <div className="min-w-0 rounded-xl border border-white/[0.06] bg-black/30 p-4">
                                <p className="text-[8px] font-semibold uppercase tracking-[0.2em] text-[#454C57]">
                                  Recommendation
                                </p>

                                <FormattedText
                                  value={finding.recommendation}
                                  fallback="No recommendation provided."
                                  className="mt-3 text-xs leading-6 text-[#68707D]"
                                />
                              </div>
                            </div>

                            <div className="min-w-0 rounded-xl border border-white/[0.06] bg-black/30 p-4">
                              <p className="text-[8px] font-semibold uppercase tracking-[0.2em] text-[#454C57]">
                                Impact
                              </p>

                              <FormattedText
                                value={
                                  finding.impact ||
                                  generateFallbackImpact(
                                    finding.title,
                                    finding.description,
                                    finding.severity,
                                  )
                                }
                                className="mt-3 text-xs leading-6 text-[#68707D]"
                              />
                            </div>

                            {}
                            {(finding.fixExplanation ||
                              finding.originalCode ||
                              finding.patchedCode) && (
                              <div className="mt-4 min-w-0 rounded-xl border border-[#8B5CF6]/10 bg-[#8B5CF6]/[0.02] p-4">
                                {finding.fixExplanation && (
                                  <FormattedText
                                    value={finding.fixExplanation}
                                    className="break-words text-xs leading-6 text-[#68707D]"
                                  />
                                )}

                                <div className="grid min-w-0 gap-4 lg:grid-cols-2">
                                  {finding.originalCode && (
                                    <div className="min-w-0">
                                      <p className="mb-2 text-[8px] font-semibold uppercase tracking-[0.15em] text-red-300/60">
                                        Original
                                      </p>

                                      <FormattedText
                                        as="pre"
                                        variant="evidence"
                                        value={finding.originalCode}
                                        className="max-h-64 max-w-full overflow-auto whitespace-pre-wrap break-words rounded-lg border border-red-500/10 bg-black/40 p-3 font-mono text-[10px] leading-5 text-[#68707D]"
                                      />
                                    </div>
                                  )}

                                  {finding.patchedCode && (
                                    <div className="min-w-0">
                                      <p className="mb-2 text-[8px] font-semibold uppercase tracking-[0.15em] text-emerald-300/60">
                                        Patched
                                      </p>

                                      <FormattedText
                                        as="pre"
                                        variant="evidence"
                                        value={finding.patchedCode}
                                        className="max-h-64 max-w-full overflow-auto whitespace-pre-wrap break-words rounded-lg border border-emerald-500/10 bg-black/40 p-3 font-mono text-[10px] leading-5 text-[#68707D]"
                                      />
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            {}
                            <div className="mt-4 flex min-w-0 flex-wrap gap-x-6 gap-y-2 border-t border-white/[0.05] pt-4 text-[8px] uppercase tracking-[0.12em] text-[#454C57]">
                              <span className="max-w-full truncate">
                                ID{" "}
                                <span className="font-mono text-[#68707D]">
                                  {finding.id}
                                </span>
                              </span>

                              <span>
                                CREATED{" "}
                                <span className="text-[#68707D]">
                                  {formatDate(finding.createdAt)}
                                </span>
                              </span>

                              <span>
                                UPDATED{" "}
                                <span className="text-[#68707D]">
                                  {formatDate(finding.updatedAt)}
                                </span>
                              </span>

                              <span>
                                FIX{" "}
                                <span className="text-[#68707D]">
                                  {finding.fixStatus}
                                </span>
                              </span>

                              {finding.verifiedAt && (
                                <span>
                                  VERIFIED{" "}
                                  <span className="text-[#68707D]">
                                    {formatDate(finding.verifiedAt)}
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </section>
              )}
            </div>
          </main>
        </div>

        {}
        {pendingAction && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setPendingAction(null);
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="finding-action-title"
              aria-describedby="finding-action-description"
              className="w-full max-w-md overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070707] shadow-[0_0_80px_rgba(0,0,0,0.8)]"
            >
              {(() => {
                const details = getActionDetails(pendingAction.action);

                return (
                  <>
                    <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] px-5 py-4">
                      <h2
                        id="finding-action-title"
                        className="text-base font-medium text-[#B8BDC7]"
                      >
                        {details.title}
                      </h2>

                      <button
                        type="button"
                        onClick={() => setPendingAction(null)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] text-[#555D6B] transition hover:bg-white/[0.04] hover:text-white"
                        aria-label="Close confirmation"
                      >
                        ×
                      </button>
                    </div>

                    <div className="px-5 py-5">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <SeverityBadge
                          severity={pendingAction.finding.severity}
                        />

                        <StatusBadge status={pendingAction.finding.status} />
                      </div>

                      <p className="mt-3 break-words text-sm font-medium text-[#B8BDC7]">
                        {pendingAction.finding.title}
                      </p>

                      <p
                        id="finding-action-description"
                        className="mt-3 text-xs leading-6 text-[#68707D]"
                      >
                        {details.description}
                      </p>
                    </div>

                    <div className="flex gap-2 border-t border-white/[0.06] bg-white/[0.01] px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setPendingAction(null)}
                        className="flex-1 rounded-lg border border-white/[0.07] bg-white/[0.02] px-4 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#68707D] transition hover:bg-white/[0.05] hover:text-white"
                      >
                        Cancel
                      </button>

                      <button
                        type="button"
                        disabled={
                          updatingFindingId === pendingAction.finding.id ||
                          deletingFindingId === pendingAction.finding.id
                        }
                        onClick={confirmAction}
                        className={`flex-1 rounded-lg border px-4 py-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] transition disabled:cursor-not-allowed disabled:opacity-50 ${details.confirmClass}`}
                      >
                        {deletingFindingId === pendingAction.finding.id
                          ? "DELETING..."
                          : updatingFindingId === pendingAction.finding.id
                            ? "Updating..."
                            : details.confirmLabel}
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function FindingsPageFallback() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-black text-white">
      <Background />

      <div className="relative">
        <Topbar />
        <Sidebar />

        <main className="min-h-screen min-w-0 overflow-x-clip pt-16 lg:ml-64">
          <div className="w-full min-w-0 p-4 sm:p-6 lg:p-8">
            <div className="space-y-3" aria-label="Loading findings">
              {[1, 2, 3, 4, 5].map((item) => (
                <div
                  key={item}
                  className="h-28 animate-pulse rounded-2xl border border-white/[0.06] bg-[#070707]/85"
                />
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function FindingsPageInner() {
  const searchParams = useSearchParams();

  return (
    <FindingsWorkspace
      key={searchParams.get("projectId") || "all"}
      initialProjectId={searchParams.get("projectId") || ""}
    />
  );
}

export default function FindingsPage() {
  return (
    <Suspense fallback={<FindingsPageFallback />}>
      <FindingsPageInner />
    </Suspense>
  );
}
