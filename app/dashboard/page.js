"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "next-auth/react";

import Sidebar from "@/component/layout/Sidebar";
import Topbar from "@/component/layout/Topbar";
import Background from "@/component/Background";
import { aggregateCanonicalFindings } from "@/lib/findingDeduplication.mjs";
import {
  getDashboardGreeting,
  getNextDashboardGreetingChange,
} from "@/lib/dashboardGreeting";

const severityStyles = {
  CRITICAL: "border-red-500/20 bg-red-500/[0.06] text-red-300",
  HIGH: "border-orange-500/20 bg-orange-500/[0.06] text-orange-300",
  MEDIUM: "border-yellow-500/20 bg-yellow-500/[0.06] text-yellow-300",
  LOW: "border-blue-500/20 bg-blue-500/[0.06] text-blue-300",
  INFO: "border-white/[0.08] bg-white/[0.03] text-[#8B929F]",
};

const REQUEST_TIMEOUT = 30000;

async function fetchJson(url, signal) {
  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
    },
    signal,
  });

  const contentType = response.headers.get("content-type") || "";

  let data = null;

  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      throw new Error(`Invalid JSON response from ${url}.`);
    }
  } else {
    throw new Error(`Unexpected response from ${url}.`);
  }

  return {
    response,
    data,
  };
}

async function fetchDashboardData(signal) {
  const [activeProjectsResult, archivedProjectsResult, findingsResult] =
    await Promise.all([
      fetchJson("/api/projects", signal),
      fetchJson("/api/projects?archived=true", signal),
      fetchJson("/api/findings", signal),
    ]);

  const { response: activeProjectsResponse, data: activeProjectsData } =
    activeProjectsResult;

  const { response: archivedProjectsResponse, data: archivedProjectsData } =
    archivedProjectsResult;

  const { response: findingsResponse, data: findingsData } = findingsResult;

  if (
    activeProjectsResponse.status === 401 ||
    archivedProjectsResponse.status === 401
  ) {
    return {
      authenticated: false,
    };
  }

  if (findingsResponse.status === 401) {
    return {
      authenticated: false,
    };
  }

  if (!activeProjectsResponse.ok || !activeProjectsData?.success) {
    throw new Error(activeProjectsData?.error || "Failed to load projects.");
  }

  if (!archivedProjectsResponse.ok || !archivedProjectsData?.success) {
    throw new Error(archivedProjectsData?.error || "Failed to load projects.");
  }

  if (!findingsResponse.ok || !findingsData?.success) {
    throw new Error(findingsData?.error || "Failed to load findings.");
  }

  const activeProjects = Array.isArray(activeProjectsData?.projects)
    ? activeProjectsData.projects
    : [];

  const archivedProjects = Array.isArray(archivedProjectsData?.projects)
    ? archivedProjectsData.projects
    : [];

  const mergedProjects = new Map();

  for (const project of [...activeProjects, ...archivedProjects]) {
    const projectId = project?.id;

    if (!projectId || mergedProjects.has(projectId)) {
      continue;
    }

    mergedProjects.set(projectId, project);
  }

  return {
    authenticated: true,
    projects: [...mergedProjects.values()],
    findings: Array.isArray(findingsData?.findings)
      ? aggregateCanonicalFindings(findingsData.findings)
      : [],
  };
}

function createRequestController() {
  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT);

  return {
    controller,
    cleanup() {
      clearTimeout(timeout);
    },
  };
}

function normalizeSeverity(severity) {
  const value = String(severity || "INFO").toUpperCase();

  if (severityStyles[value]) {
    return value;
  }

  return "INFO";
}

function SeverityBadge({ severity }) {
  const normalized = normalizeSeverity(severity);

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md border px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.14em] ${
        severityStyles[normalized]
      }`}
    >
      {normalized}
    </span>
  );
}

function formatDate(date) {
  if (!date) {
    return "Unknown";
  }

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

function getRiskLevel(summary) {
  if (summary.critical > 0) {
    return {
      label: "Critical Risk",
      description: "Critical findings require immediate attention.",
    };
  }

  if (summary.high > 0) {
    return {
      label: "High Risk",
      description: "High-severity findings require remediation.",
    };
  }

  if (summary.medium > 0) {
    return {
      label: "Moderate Risk",
      description: "Medium-severity findings should be reviewed.",
    };
  }

  if (summary.low > 0) {
    return {
      label: "Low Risk",
      description: "Only low-severity findings were detected.",
    };
  }

  return {
    label: "No Significant Risk",
    description: "No security findings have been detected.",
  };
}

function StatCard({ label, value, description }) {
  return (
    <div
      className="
        group min-w-0 rounded-xl
        border border-white/[0.06]
        bg-[#070707]/85 p-4
        backdrop-blur-xl
        transition duration-200
        hover:border-[#8B5CF6]/15
        hover:bg-[#090909]
      "
    >
      <p className="truncate text-[8px] font-semibold uppercase tracking-[0.18em] text-[#454C57]">
        {label}
      </p>

      <p
        className="mt-3 text-2xl font-semibold tracking-tight text-white transition group-hover:text-[#F5F3FF]"
        aria-label={`${label}: ${value}`}
      >
        {value}
      </p>

      <p className="mt-1 truncate text-[9px] text-[#454C57]">{description}</p>
    </div>
  );
}

function LoadingRows({ count = 3, height = "h-14" }) {
  return (
    <div className="mt-5 space-y-3" aria-label="Loading" role="status">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={`${height} animate-pulse rounded-xl bg-white/[0.025]`}
        />
      ))}

      <span className="sr-only">Loading dashboard data</span>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();

  const { data: session } = useSession();

  const username = session?.user?.name || "Scout User";

  const [greeting, setGreeting] = useState("Early grind");

  const [projects, setProjects] = useState([]);
  const [findings, setFindings] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");

  const requestIdRef = useRef(0);

  useEffect(() => {
    let timer;

    function updateGreeting() {
      const now = new Date();
      setGreeting(getDashboardGreeting(now));
      timer = window.setTimeout(
        updateGreeting,
        getNextDashboardGreetingChange(now).getTime() - now.getTime(),
      );
    }

    updateGreeting();

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initializeDashboard() {
      const requestId = ++requestIdRef.current;

      const { controller, cleanup } = createRequestController();

      try {
        const data = await fetchDashboardData(controller.signal);

        if (cancelled || requestId !== requestIdRef.current) {
          return;
        }

        if (!data.authenticated) {
          router.push("/login");
          return;
        }

        setProjects(data.projects);
        setFindings(data.findings);
        setError("");
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) {
          return;
        }

        if (err?.name === "AbortError") {
          setError("Dashboard request timed out. Please try again.");
        } else {
          console.error("Dashboard loading error:", err);

          setError(err?.message || "Failed to load dashboard.");
        }
      } finally {
        cleanup();

        if (!cancelled && requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }

    Promise.resolve().then(() => {
      if (!cancelled) {
        initializeDashboard();
      }
    });

    return () => {
      cancelled = true;
      requestIdRef.current += 1;
    };
  }, [router]);

  async function loadDashboard() {
    if (loading || refreshing) {
      return;
    }

    const requestId = ++requestIdRef.current;

    const { controller, cleanup } = createRequestController();

    try {
      setRefreshing(true);
      setError("");

      const data = await fetchDashboardData(controller.signal);

      if (requestId !== requestIdRef.current) {
        return;
      }

      if (!data.authenticated) {
        router.push("/login");
        return;
      }

      setProjects(data.projects);
      setFindings(data.findings);
    } catch (err) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      if (err?.name === "AbortError") {
        setError("Dashboard refresh timed out. Please try again.");
      } else {
        console.error("Dashboard refresh error:", err);

        setError(err?.message || "Failed to refresh dashboard.");
      }
    } finally {
      cleanup();

      if (requestId === requestIdRef.current) {
        setRefreshing(false);
      }
    }
  }

  const summary = useMemo(() => {
    const counts = {
      total: findings.length,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      info: 0,
      open: 0,
      resolved: 0,
    };

    for (const finding of findings) {
      const severity = String(finding?.severity || "INFO").toUpperCase();

      const status = String(finding?.status || "").toUpperCase();

      if (severity === "CRITICAL") {
        counts.critical += 1;
      } else if (severity === "HIGH") {
        counts.high += 1;
      } else if (severity === "MEDIUM") {
        counts.medium += 1;
      } else if (severity === "LOW") {
        counts.low += 1;
      } else {
        counts.info += 1;
      }

      if (status === "OPEN") {
        counts.open += 1;
      }

      if (status === "RESOLVED" || status === "CLOSED") {
        counts.resolved += 1;
      }
    }

    return counts;
  }, [findings]);

  const risk = useMemo(() => getRiskLevel(summary), [summary]);

  const riskScore = useMemo(() => {
    if (summary.total === 0) {
      return 100;
    }

    const weighted =
      summary.critical * 40 +
      summary.high * 20 +
      summary.medium * 10 +
      summary.low * 3;

    const penalty = Math.round((weighted / Math.max(summary.total, 1)) * 2);

    return Math.max(0, Math.min(100, 100 - penalty));
  }, [summary]);

  const resolutionRate = useMemo(() => {
    if (summary.total === 0) {
      return 0;
    }

    return Math.round((summary.resolved / summary.total) * 100);
  }, [summary]);

  const recentFindings = useMemo(() => {
    return [...findings]
      .sort((a, b) => {
        const dateA = new Date(a?.createdAt || 0).getTime();

        const dateB = new Date(b?.createdAt || 0).getTime();

        return dateB - dateA;
      })
      .slice(0, 5);
  }, [findings]);

  const recentProjects = useMemo(() => {
    return [...projects]
      .sort((a, b) => {
        const dateA = new Date(a?.createdAt || 0).getTime();

        const dateB = new Date(b?.createdAt || 0).getTime();

        return dateB - dateA;
      })
      .slice(0, 4);
  }, [projects]);

  const severityRows = [
    ["Critical", summary.critical],
    ["High", summary.high],
    ["Medium", summary.medium],
    ["Low", summary.low],
  ];

  return (
    <div className="relative min-h-screen overflow-x-clip bg-black text-white">
      <Background />
      <Topbar />
      <Sidebar />

      <main
        className="
          relative z-10 min-h-screen min-w-0
          max-w-full overflow-x-clip
          pt-16 lg:ml-64
        "
      >
        <div className="w-full min-w-0 max-w-full p-4 sm:p-6 lg:p-8">
          <section className="mb-8 min-w-0">
            <div
              className="
                flex min-w-0 flex-col gap-5
                lg:flex-row
                lg:items-end
                lg:justify-between
              "
            >
              <div className="min-w-0">
                <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-[#8B5CF6]">
                  OVERVIEW
                </p>

                <h1 className="mt-2 break-words text-3xl font-semibold tracking-tight text-white">
                  Security Dashboard
                </h1>
              </div>

              <div className="flex w-full min-w-0 flex-wrap items-center gap-3 lg:w-auto">
                <button
                  type="button"
                  onClick={loadDashboard}
                  disabled={loading || refreshing}
                  aria-label={
                    refreshing ? "Refreshing dashboard" : "Refresh dashboard"
                  }
                  className="
                    flex h-10 min-w-0 flex-1
                    items-center justify-center
                    gap-2 rounded-lg
                    border border-white/[0.07]
                    bg-white/[0.02]
                    px-4
                    text-[9px] font-semibold
                    uppercase tracking-[0.16em]
                    text-[#68707D]
                    transition
                    hover:border-[#8B5CF6]/20
                    hover:bg-[#8B5CF6]/[0.03]
                    hover:text-white
                    focus-visible:outline-none
                    focus-visible:ring-2
                    focus-visible:ring-[#8B5CF6]/40
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                    lg:flex-none
                  "
                >
                  <span
                    aria-hidden="true"
                    className={refreshing ? "animate-spin" : ""}
                  >
                    ↻
                  </span>

                  {refreshing ? "Refreshing" : "Refresh"}
                </button>

                <Link
                  href="/projects"
                  className="
                    flex h-10 min-w-0 flex-1
                    items-center justify-center
                    gap-2 rounded-lg
                    border border-[#8B5CF6]/20
                    bg-[#8B5CF6]/[0.08]
                    px-4
                    text-[9px] font-semibold
                    uppercase tracking-[0.16em]
                    text-[#A78BFA]
                    transition
                    hover:border-[#8B5CF6]/30
                    hover:bg-[#8B5CF6]/[0.14]
                    hover:text-white
                    focus-visible:outline-none
                    focus-visible:ring-2
                    focus-visible:ring-[#8B5CF6]/40
                    lg:flex-none
                  "
                >
                  <span aria-hidden="true">+</span>
                  New Project
                </Link>
              </div>
            </div>
          </section>

          {error && (
            <div
              className="mb-6 min-w-0 rounded-xl border border-red-500/10 bg-red-500/[0.04] px-4 py-3"
              role="alert"
              aria-live="assertive"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-red-400"
                >
                  !
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-red-300">
                    Dashboard Error
                  </p>

                  <p className="mt-1 break-words text-xs text-red-300/70">
                    {error}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setError("")}
                  aria-label="Dismiss dashboard error"
                  className="
                    shrink-0 text-xs text-red-300/40
                    transition hover:text-red-300
                    focus-visible:outline-none
                    focus-visible:ring-2
                    focus-visible:ring-red-400/40
                  "
                >
                  ×
                </button>
              </div>
            </div>
          )}

          {}
          <section className="mb-6 min-w-0">
            <div className="relative min-w-0 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#070707]/85 px-6 py-7 backdrop-blur-xl sm:px-8 sm:py-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#8B5CF6]/[0.10] blur-3xl"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-[#00DCFF]/[0.05] blur-3xl"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.025]"
                style={{
                  backgroundImage:
                    "linear-gradient(rgba(139,92,246,0.9) 1px, transparent 1px), linear-gradient(90deg, rgba(0,220,255,0.9) 1px, transparent 1px)",
                  backgroundSize: "36px 36px",
                }}
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-8 right-8 top-0 h-px bg-gradient-to-r from-transparent via-[#8B5CF6]/40 to-transparent"
              />

              <div className="relative z-10 min-w-0">
                <h2 className="max-w-5xl break-words text-4xl font-bold leading-tight tracking-[-0.04em] [overflow-wrap:anywhere] sm:text-5xl">
                  <span className="block bg-gradient-to-r from-[#A78BFA] via-[#8B5CF6] to-[#00DCFF] bg-clip-text pb-[0.06em] -mb-[0.06em] text-transparent drop-shadow-[0_0_30px_rgba(139,92,246,0.20)]">
                    {greeting},
                  </span>

                  <span className="mt-2 block bg-gradient-to-r from-[#C4B5FD] via-[#A78BFA] to-[#38BDF8] bg-clip-text pb-[0.08em] -mb-[0.08em] text-transparent drop-shadow-[0_0_30px_rgba(139,92,246,0.16)]">
                    {username}
                  </span>
                </h2>

                <div className="mt-6 flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="h-px w-8 bg-gradient-to-r from-[#8B5CF6]/70 to-[#00DCFF]/50"
                  />

                  <p className="text-base font-medium leading-relaxed text-[#B8BDC7]/75 sm:text-lg">
                    Your security overview is ready.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="mb-6 grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <StatCard
              label="Total Findings"
              value={loading ? "—" : summary.total}
              description="All detected issues"
            />

            <StatCard
              label="Critical"
              value={loading ? "—" : summary.critical}
              description="Immediate attention"
            />

            <StatCard
              label="High"
              value={loading ? "—" : summary.high}
              description="High-risk issues"
            />

            <StatCard
              label="Medium"
              value={loading ? "—" : summary.medium}
              description="Needs review"
            />

            <StatCard
              label="Low"
              value={loading ? "—" : summary.low}
              description="Low-risk issues"
            />

            <StatCard
              label="Projects"
              value={loading ? "—" : projects.length}
              description="Security projects"
            />
          </section>

          <section className="grid min-w-0 max-w-full gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
            <div className="min-w-0 max-w-full space-y-6">
              <div className="relative min-w-0 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#070707]/85 p-6 backdrop-blur-xl">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-[#8B5CF6]/[0.035] blur-3xl"
                />

                <div className="relative flex min-w-0 items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-[#555D6B]">
                      SECURITY POSTURE
                    </p>

                    <h2 className="mt-2 break-words text-lg font-medium text-[#B8BDC7]">
                      Overall Security Risk
                    </h2>
                  </div>

                  <Link
                    href="/findings"
                    className="
                      shrink-0 text-[9px]
                      uppercase tracking-[0.16em]
                      text-[#555D6B]
                      transition hover:text-[#A78BFA]
                      focus-visible:outline-none
                      focus-visible:ring-2
                      focus-visible:ring-[#8B5CF6]/40
                    "
                  >
                    View Findings →
                  </Link>
                </div>

                <div className="relative mt-8 grid min-w-0 gap-8 md:grid-cols-[180px_minmax(0,1fr)] md:items-center">
                  <div
                    className="relative mx-auto flex h-40 w-40 shrink-0 items-center justify-center"
                    role="img"
                    aria-label={`Security health score: ${
                      loading ? "loading" : `${riskScore} out of 100`
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full border border-white/[0.05]"
                    />

                    <div
                      aria-hidden="true"
                      className="absolute inset-3 rounded-full border border-[#8B5CF6]/10"
                    />

                    <div
                      aria-hidden="true"
                      className="absolute inset-7 rounded-full border border-[#00DCFF]/[0.04]"
                    />

                    <div
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-[#8B5CF6]/[0.02] blur-xl"
                    />

                    <div className="relative text-center">
                      <p className="text-4xl font-semibold text-white">
                        {loading ? "—" : riskScore}
                      </p>

                      <p className="mt-1 text-[8px] uppercase tracking-[0.18em] text-[#454C57]">
                        Health Score
                      </p>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full bg-[#8B5CF6] shadow-[0_0_10px_rgba(139,92,246,0.55)]"
                      />

                      <h3 className="truncate text-sm font-medium text-[#B8BDC7]">
                        {loading ? "Loading..." : risk.label}
                      </h3>
                    </div>

                    <p className="mt-3 max-w-xl break-words text-xs leading-6 text-[#68707D]">
                      {risk.description}
                    </p>

                    <p className="mt-2 text-[9px] text-[#454C57]">
                      Higher scores indicate fewer weighted security findings.
                    </p>

                    <div className="mt-6 space-y-3">
                      {severityRows.map(([label, value]) => {
                        const percentage =
                          summary.total === 0
                            ? 0
                            : Math.min(100, (value / summary.total) * 100);

                        return (
                          <div
                            key={label}
                            className="flex min-w-0 items-center gap-3"
                          >
                            <span className="w-16 shrink-0 text-[9px] text-[#555D6B]">
                              {label}
                            </span>

                            <div
                              className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/[0.04]"
                              role="progressbar"
                              aria-label={`${label} findings`}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={Math.round(percentage)}
                            >
                              <div
                                aria-hidden="true"
                                className="h-full rounded-full bg-[#8B5CF6] shadow-[0_0_8px_rgba(139,92,246,0.25)] transition-all duration-500"
                                style={{
                                  width: `${percentage}%`,
                                }}
                              />
                            </div>

                            <span className="w-6 shrink-0 text-right text-[9px] text-[#68707D]">
                              {value}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="min-w-0 rounded-2xl border border-white/[0.07] bg-[#070707]/85 p-6 backdrop-blur-xl">
                <div className="flex min-w-0 items-end justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-[#555D6B]">
                      SECURITY
                    </p>

                    <h2 className="mt-2 text-lg font-medium text-[#B8BDC7]">
                      Recent Findings
                    </h2>
                  </div>

                  <Link
                    href="/findings"
                    className="
                      shrink-0 text-[9px]
                      uppercase tracking-[0.16em]
                      text-[#555D6B]
                      transition hover:text-[#A78BFA]
                      focus-visible:outline-none
                      focus-visible:ring-2
                      focus-visible:ring-[#8B5CF6]/40
                    "
                  >
                    View All →
                  </Link>
                </div>

                {loading ? (
                  <LoadingRows count={3} height="h-16" />
                ) : recentFindings.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-dashed border-white/[0.07] p-8 text-center">
                    <div
                      aria-hidden="true"
                      className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-[#8B5CF6]/20 bg-[#0D0818] text-[#8B5CF6]"
                    >
                      ✓
                    </div>

                    <p className="mt-3 text-xs text-[#68707D]">
                      No security findings yet.
                    </p>

                    <Link
                      href="/projects"
                      className="
                        mt-3 inline-block text-[9px]
                        uppercase tracking-[0.15em]
                        text-[#8B5CF6]
                        transition hover:text-white
                        focus-visible:outline-none
                        focus-visible:ring-2
                        focus-visible:ring-[#8B5CF6]/40
                      "
                    >
                      Start an Analysis →
                    </Link>
                  </div>
                ) : (
                  <div className="mt-5 min-w-0 divide-y divide-white/[0.05]">
                    {recentFindings.map((finding, index) => (
                      <div
                        key={finding?.id || `finding-${index}`}
                        className="flex min-w-0 items-center gap-3 py-4 first:pt-0 last:pb-0 sm:gap-4"
                      >
                        <div
                          aria-hidden="true"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.02] text-[9px] text-[#454C57]"
                        >
                          ◇
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-[#B8BDC7]">
                            {finding?.title || "Untitled Finding"}
                          </p>

                          <div className="mt-1 flex min-w-0 items-center gap-2 sm:gap-3">
                            <span className="min-w-0 truncate text-[9px] text-[#454C57]">
                              {finding?.project?.name || "Unknown Project"}
                            </span>

                            <span className="shrink-0 text-[9px] text-[#454C57]">
                              {formatDate(finding?.createdAt)}
                            </span>
                          </div>
                        </div>

                        <SeverityBadge severity={finding?.severity} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="min-w-0 max-w-full space-y-6">
              <div className="relative min-w-0 overflow-hidden rounded-2xl border border-[#8B5CF6]/15 bg-[#09070F]/90 p-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#8B5CF6]/10 blur-3xl"
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-20 -left-20 h-32 w-32 rounded-full bg-[#00DCFF]/[0.035] blur-3xl"
                />

                <div className="relative min-w-0">
                  <div
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#8B5CF6]/20 bg-[#0D0818] text-[#8B5CF6]"
                  >
                    ✦
                  </div>

                  <p className="mt-6 text-[9px] font-semibold uppercase tracking-[0.25em] text-[#8B5CF6]">
                    GREY HAT SCOUT
                  </p>

                  <h2 className="mt-2 break-words text-lg font-medium text-white">
                    Analyze your source
                  </h2>

                  <p className="mt-3 break-words text-xs leading-6 text-[#68707D]">
                    Upload a source file or paste code into a project and let
                    Grey Hat Scout inspect it for security issues.
                  </p>

                  <Link
                    href="/projects"
                    className="
                      mt-6 flex h-10 w-full
                      min-w-0 items-center
                      justify-center rounded-lg
                      border border-[#8B5CF6]/20
                      bg-[#8B5CF6]/10
                      text-[9px] font-semibold
                      uppercase tracking-[0.16em]
                      text-[#A78BFA]
                      transition
                      hover:border-[#8B5CF6]/30
                      hover:bg-[#8B5CF6]/15
                      hover:text-white
                      focus-visible:outline-none
                      focus-visible:ring-2
                      focus-visible:ring-[#8B5CF6]/40
                    "
                  >
                    Open Projects →
                  </Link>
                </div>
              </div>

              <div className="min-w-0 rounded-2xl border border-white/[0.07] bg-[#070707]/85 p-6 backdrop-blur-xl">
                <div className="flex min-w-0 items-end justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-[#555D6B]">
                      WORKSPACE
                    </p>

                    <h2 className="mt-2 text-lg font-medium text-[#B8BDC7]">
                      Recent Projects
                    </h2>
                  </div>

                  <Link
                    href="/projects"
                    className="
                      shrink-0 text-[9px]
                      uppercase tracking-[0.16em]
                      text-[#555D6B]
                      transition hover:text-[#A78BFA]
                      focus-visible:outline-none
                      focus-visible:ring-2
                      focus-visible:ring-[#8B5CF6]/40
                    "
                  >
                    View All →
                  </Link>
                </div>

                {loading ? (
                  <LoadingRows count={3} height="h-14" />
                ) : recentProjects.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-dashed border-white/[0.07] p-7 text-center">
                    <p className="text-xs text-[#68707D]">
                      No projects created yet.
                    </p>

                    <Link
                      href="/projects"
                      className="
                        mt-3 inline-block text-[9px]
                        uppercase tracking-[0.15em]
                        text-[#8B5CF6]
                        transition hover:text-white
                        focus-visible:outline-none
                        focus-visible:ring-2
                        focus-visible:ring-[#8B5CF6]/40
                      "
                    >
                      Create Project →
                    </Link>
                  </div>
                ) : (
                  <div className="mt-5 min-w-0 space-y-2">
                    {recentProjects.map((project) => {
                      if (!project?.id) {
                        return null;
                      }

                      return (
                        <Link
                          key={project.id}
                          href={`/projects/${project.id}`}
                          aria-label={`Open project ${project?.name || "Untitled Project"}`}
                          className="
                              group flex min-w-0
                              items-center gap-3
                              rounded-xl
                              border border-transparent
                              bg-white/[0.015]
                              p-3
                              transition
                              hover:border-[#8B5CF6]/10
                              hover:bg-[#8B5CF6]/[0.025]
                              focus-visible:outline-none
                              focus-visible:ring-2
                              focus-visible:ring-[#8B5CF6]/40
                            "
                        >
                          <div
                            aria-hidden="true"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-[#0A0A0A] text-[#555D6B] transition group-hover:border-[#8B5CF6]/20 group-hover:text-[#8B5CF6]"
                          >
                            ◈
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium text-[#B8BDC7]">
                              {project?.name || "Untitled Project"}
                            </p>

                            <p className="mt-1 truncate text-[9px] text-[#454C57]">
                              {project?.description ||
                                "Security analysis project"}
                            </p>
                          </div>

                          <span
                            aria-hidden="true"
                            className="shrink-0 text-[#454C57] transition group-hover:text-[#8B5CF6]"
                          >
                            →
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="min-w-0 rounded-2xl border border-white/[0.07] bg-[#070707]/85 p-6 backdrop-blur-xl">
                <p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-[#555D6B]">
                  ACTIVITY
                </p>

                <h2 className="mt-2 text-lg font-medium text-[#B8BDC7]">
                  Finding Status
                </h2>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="min-w-0 rounded-xl border border-white/[0.05] bg-white/[0.015] p-4">
                    <p className="text-[8px] uppercase tracking-[0.16em] text-[#454C57]">
                      OPEN
                    </p>

                    <p className="mt-2 text-xl font-semibold text-white">
                      {loading ? "—" : summary.open}
                    </p>
                  </div>

                  <div className="min-w-0 rounded-xl border border-white/[0.05] bg-white/[0.015] p-4">
                    <p className="text-[8px] uppercase tracking-[0.16em] text-[#454C57]">
                      RESOLVED
                    </p>

                    <p className="mt-2 text-xl font-semibold text-white">
                      {loading ? "—" : summary.resolved}
                    </p>
                  </div>
                </div>

                <div className="mt-4 min-w-0 rounded-xl border border-white/[0.05] bg-white/[0.015] p-4">
                  <div className="flex min-w-0 items-center justify-between gap-3">
                    <span className="truncate text-[8px] uppercase tracking-[0.16em] text-[#454C57]">
                      RESOLUTION RATE
                    </span>

                    <span className="shrink-0 text-xs text-[#8B929F]">
                      {loading ? "—" : `${resolutionRate}%`}
                    </span>
                  </div>

                  <div
                    className="mt-3 h-1.5 min-w-0 overflow-hidden rounded-full bg-white/[0.04]"
                    role="progressbar"
                    aria-label="Resolution rate"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={loading ? 0 : resolutionRate}
                  >
                    <div
                      aria-hidden="true"
                      className="h-full rounded-full bg-[#8B5CF6] shadow-[0_0_8px_rgba(139,92,246,0.25)] transition-all duration-500"
                      style={{
                        width: `${loading ? 0 : resolutionRate}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-6 min-w-0">
            <div className="flex min-w-0 flex-col gap-2 border-t border-white/[0.05] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[8px] uppercase tracking-[0.18em] text-[#343943]">
                GREY HAT SCOUT · SECURITY INTELLIGENCE
              </p>

              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[#8B5CF6]"
                />

                <span className="text-[8px] uppercase tracking-[0.16em] text-[#454C57]">
                  Dashboard Connected
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
