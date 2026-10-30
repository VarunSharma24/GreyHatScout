"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import Sidebar from "@/component/layout/Sidebar";
import Topbar from "@/component/layout/Topbar";
import GreyHatZLogo from "@/component/brand/GreyHatZLogo";
import Background from "@/component/Background";
import { focusAndScrollToError } from "@/lib/errorNavigation.mjs";

const REQUEST_TIMEOUT = 30_000;
const PROJECT_DESCRIPTION_MAX = 1000;

function Icon({ name, size = 18, className = "" }) {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
    "aria-hidden": true,
  };

  const icons = {
    plus: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),

    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </>
    ),

    folder: (
      <>
        <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5z" />
      </>
    ),

    shield: (
      <>
        <path d="M12 3 20 6v6c0 5-3.4 8.2-8 9-4.6-.8-8-4-8-9V6z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),

    edit: (
      <>
        <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
        <path d="m13.5 6.5 4 4" />
      </>
    ),

    trash: (
      <>
        <path d="M4 7h16" />
        <path d="M10 11v6M14 11v6" />
        <path d="M6 7l1 13h10l1-13" />
        <path d="M9 7V4h6v3" />
      </>
    ),

    archive: (
      <>
        <path d="M4 7h16M6 7l1 13h10l1-13" />
        <path d="M9 11h6M5 4h14v3H5z" />
      </>
    ),

    refresh: (
      <>
        <path d="M20 11a8 8 0 0 0-14.7-4L3 10" />
        <path d="M3 5v5h5" />
        <path d="M4 13a8 8 0 0 0 14.7 4L21 14" />
        <path d="M21 19v-5h-5" />
      </>
    ),

    close: (
      <>
        <path d="M6 6l12 12M18 6 6 18" />
      </>
    ),

    arrow: (
      <>
        <path d="M5 12h14M13 6l6 6-6 6" />
      </>
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    filter: (
      <>
        <path d="M4 6h16M7 12h10M10 18h4" />
      </>
    ),

    spark: (
      <>
        <path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5z" />
        <path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z" />
      </>
    ),

    check: (
      <>
        <path d="m5 12 4 4L19 6" />
      </>
    ),

    warning: (
      <>
        <path d="M12 3 2.8 20h18.4z" />
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
      </>
    ),

    activity: (
      <>
        <path d="M3 12h4l2-6 4 12 2-6h6" />
      </>
    ),
  };

  return <svg {...props}>{icons[name] || null}</svg>;
}

function createRequestController(timeout = REQUEST_TIMEOUT) {
  const controller = new AbortController();

  const timer = setTimeout(() => {
    controller.abort();
  }, timeout);

  return {
    signal: controller.signal,
    cleanup: () => clearTimeout(timer),
  };
}

async function readJson(response) {
  const text = await response.text();

  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return {
      error: "Invalid server response.",
    };
  }
}

function getErrorMessage(error, fallback) {
  if (error?.name === "AbortError") {
    return "The request timed out. Please try again.";
  }

  return error?.message || fallback || "Something went wrong.";
}

function formatDate(value) {
  if (!value) {
    return "Never";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getFindings(project, allFindings, findingsLoaded) {
  if (!project?.id) {
    return [];
  }

  if (findingsLoaded && Array.isArray(allFindings)) {
    return allFindings.filter(
      (finding) =>
        String(finding?.projectId) === String(project.id) &&
        !finding?.duplicateOfId,
    );
  }

  if (Array.isArray(project?.findings)) {
    return project.findings;
  }

  return [];
}

function getFindingCount(project, allFindings, findingsLoaded) {
  if (!project?.id) {
    return 0;
  }

  const actualFindings = getFindings(project, allFindings, findingsLoaded);

  if (findingsLoaded && actualFindings.length >= 0) {
    return actualFindings.length;
  }

  if (Array.isArray(project?.findings)) {
    return project.findings.filter((finding) => !finding?.duplicateOfId).length;
  }

  if (typeof project?._count?.findings === "number") {
    return project._count.findings;
  }

  return 0;
}

function getFiles(project) {
  if (Array.isArray(project?.files)) {
    return project.files;
  }

  return [];
}

function getFileCount(project) {
  if (Array.isArray(project?.files)) {
    return project.files.length;
  }

  if (typeof project?._count?.files === "number") {
    return project._count.files;
  }

  return 0;
}

function normalizeProjectName(value) {
  return String(value || "").trim();
}

function normalizeDescription(value) {
  const trimmed = String(value || "").trim();
  return trimmed || null;
}

function StatCard({ label, value, icon, detail, accent = "violet" }) {
  const styles = {
    violet: {
      icon: "text-violet-300",
      glow: "bg-violet-500/[0.08]",
      border: "border-violet-400/[0.10]",
    },

    cyan: {
      icon: "text-cyan-300",
      glow: "bg-cyan-500/[0.08]",
      border: "border-cyan-400/[0.10]",
    },

    green: {
      icon: "text-emerald-300",
      glow: "bg-emerald-500/[0.08]",
      border: "border-emerald-400/[0.10]",
    },

    red: {
      icon: "text-red-300",
      glow: "bg-red-500/[0.08]",
      border: "border-red-400/[0.10]",
    },
  };

  const style = styles[accent] || styles.violet;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border ${style.border} bg-white/[0.025] p-4 sm:p-5`}
    >
      <div
        className={`pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl ${style.glow}`}
      />

      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">
            {label}
          </p>

          <p className="mt-2 text-2xl font-black text-white">{value}</p>

          {detail && <p className="mt-1 text-[11px] text-white/30">{detail}</p>}
        </div>

        <div className={style.icon}>
          <Icon name={icon} size={20} />
        </div>
      </div>
    </div>
  );
}

function ProjectSkeleton() {
  return (
    <div
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      aria-label="Loading projects"
      aria-busy="true"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5"
        >
          <div className="h-11 w-11 rounded-xl bg-white/[0.06]" />

          <div className="mt-4 h-4 w-2/3 rounded bg-white/[0.06]" />

          <div className="mt-3 h-3 w-full rounded bg-white/[0.04]" />

          <div className="mt-2 h-3 w-4/5 rounded bg-white/[0.04]" />

          <div className="mt-6 h-16 rounded-xl bg-white/[0.04]" />
        </div>
      ))}
    </div>
  );
}

function Modal({
  open,
  title,
  description,
  onClose,
  children,
  width = "max-w-lg",
  busy = false,
}) {
  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !busy) {
        onClose?.();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;

      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose, busy]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      aria-describedby={description ? "project-modal-description" : undefined}
    >
      <button
        type="button"
        aria-label="Close modal"
        onClick={() => {
          if (!busy) {
            onClose?.();
          }
        }}
        disabled={busy}
        className="absolute inset-0 cursor-default bg-black/80 backdrop-blur-md disabled:cursor-not-allowed"
      />

      <div
        className={`relative z-10 w-full ${width} overflow-hidden rounded-2xl border border-white/[0.10] bg-[#080808] shadow-[0_30px_100px_rgba(0,0,0,0.7)]`}
      >
        <div className="flex items-start justify-between border-b border-white/[0.07] px-5 py-4">
          <div className="min-w-0">
            <h2
              id="project-modal-title"
              className="text-base font-bold text-white"
            >
              {title}
            </h2>

            {description && (
              <p
                id="project-modal-description"
                className="mt-1 text-xs leading-5 text-white/40"
              >
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg p-2 text-white/35 transition hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            aria-label="Close"
          >
            <Icon name="close" size={17} />
          </button>
        </div>

        <div className="max-h-[80vh] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export default function ProjectsPage() {
  const router = useRouter();

  const [projects, setProjects] = useState([]);
  const [findings, setFindings] = useState([]);

  const [findingsLoaded, setFindingsLoaded] = useState(false);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("ALL");

  const [error, setError] = useState("");
  const [validationField, setValidationField] = useState("");
  const [formErrorFocusSignal, setFormErrorFocusSignal] = useState(0);
  const projectFormErrorRef = useRef(null);
  const handledFormErrorFocusRef = useRef(0);

  const [findingsWarning, setFindingsWarning] = useState("");

  const [createOpen, setCreateOpen] = useState(false);

  const [editOpen, setEditOpen] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);

  const [selectedProject, setSelectedProject] = useState(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
  });

  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (
      !error ||
      (!createOpen && !editOpen) ||
      validationField ||
      formErrorFocusSignal <= handledFormErrorFocusRef.current
    ) {
      return;
    }

    handledFormErrorFocusRef.current = formErrorFocusSignal;

    const frame = requestAnimationFrame(() => {
      const target = projectFormErrorRef.current;
      if (!target) return;
      const reducedMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      focusAndScrollToError(target, { reducedMotion, block: "center" });
    });

    return () => cancelAnimationFrame(frame);
  }, [createOpen, editOpen, error, formErrorFocusSignal, validationField]);

  const loadProjects = useCallback(
    async (refresh = false) => {
      const request = createRequestController();

      let alive = true;

      try {
        if (refresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");
        setFindingsWarning("");

        const projectRequestInit = {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
          headers: {
            Accept: "application/json",
          },
          signal: request.signal,
        };

        const [activeResponse, archivedResponse] = await Promise.all([
          fetch("/api/projects", projectRequestInit),
          fetch("/api/projects?archived=true", projectRequestInit),
        ]);

        const activeData = await readJson(activeResponse);
        const archivedData = await readJson(archivedResponse);

        if (activeResponse.status === 401 || archivedResponse.status === 401) {
          router.replace("/login");
          return;
        }

        if (!activeResponse.ok) {
          throw new Error(activeData?.error || "Failed to load projects.");
        }

        if (!archivedResponse.ok) {
          throw new Error(archivedData?.error || "Failed to load projects.");
        }

        const activeProjects = Array.isArray(activeData?.projects)
          ? activeData.projects
          : Array.isArray(activeData)
            ? activeData
            : [];

        const archivedProjects = Array.isArray(archivedData?.projects)
          ? archivedData.projects
          : Array.isArray(archivedData)
            ? archivedData
            : [];

        const mergedProjects = new Map();

        for (const project of [...activeProjects, ...archivedProjects]) {
          const projectId = project?.id;

          if (!projectId || mergedProjects.has(projectId)) {
            continue;
          }

          mergedProjects.set(projectId, project);
        }

        const nextProjects = [...mergedProjects.values()].sort((a, b) => {
          const aTime = new Date(a?.updatedAt || a?.createdAt || 0).getTime();
          const bTime = new Date(b?.updatedAt || b?.createdAt || 0).getTime();

          return bTime - aTime;
        });

        if (!alive) {
          return;
        }

        setProjects(nextProjects);

        try {
          const findingsResponse = await fetch("/api/findings", {
            method: "GET",
            cache: "no-store",
            credentials: "same-origin",
            headers: {
              Accept: "application/json",
            },
            signal: request.signal,
          });

          const findingsData = await readJson(findingsResponse);

          if (findingsResponse.status === 401) {
            router.replace("/login");
            return;
          }

          if (!findingsResponse.ok) {
            throw new Error(findingsData?.error || "Failed to load findings.");
          }

          const nextFindings = Array.isArray(findingsData?.findings)
            ? findingsData.findings
            : Array.isArray(findingsData)
              ? findingsData
              : [];

          if (!alive) {
            return;
          }

          setFindings(nextFindings);
          setFindingsLoaded(true);
        } catch (findingError) {
          if (findingError?.name === "AbortError") {
            return;
          }

          console.error("Findings load error:", findingError);

          if (!alive) {
            return;
          }

          setFindings([]);
          setFindingsLoaded(false);

          setFindingsWarning(
            "Live finding details are temporarily unavailable. Project finding counts are shown from workspace data.",
          );
        }
      } catch (err) {
        if (err?.name === "AbortError") {
          if (alive) {
            setError("The project request timed out. Please try again.");
          }

          return;
        }

        console.error("Projects load error:", err);

        if (!alive) {
          return;
        }

        setError(getErrorMessage(err, "Failed to load projects."));
      } finally {
        alive = false;
        request.cleanup();

        if (refresh) {
          setRefreshing(false);
        } else {
          setLoading(false);
        }
      }
    },
    [router],
  );

  useEffect(() => {
    let active = true;

    const timer = setTimeout(() => {
      if (active) {
        loadProjects();
      }
    }, 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [loadProjects]);

  function resetForm() {
    setForm({
      name: "",
      description: "",
    });
  }

  function updateForm(field, value) {
    setError("");
    setValidationField("");
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function openCreateModal() {
    resetForm();
    setSelectedProject(null);
    setError("");
    setValidationField("");
    setCreateOpen(true);
  }

  function openEditModal(project) {
    if (!project?.id) {
      return;
    }

    setSelectedProject(project);

    setForm({
      name: project?.name || "",
      description: project?.description || "",
    });

    setError("");
    setValidationField("");
    setEditOpen(true);
  }

  function openDeleteModal(project) {
    if (!project?.id) {
      return;
    }

    setSelectedProject(project);
    setError("");
    setDeleteOpen(true);
  }

  async function createProject(event) {
    event.preventDefault();
    const formElement = event.currentTarget;

    const name = normalizeProjectName(form.name);

    const description = normalizeDescription(form.description);

    if (!name) {
      setValidationField("name");
      setError("Project name is required.");
      const field = formElement.elements.namedItem("name");
      const reducedMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      focusAndScrollToError(field, { reducedMotion, block: "center" });
      return;
    }

    if (name.length > 100) {
      setValidationField("name");
      setError(`Project name must be 100 characters or fewer.`);
      const field = formElement.elements.namedItem("name");
      const reducedMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      focusAndScrollToError(field, { reducedMotion, block: "center" });
      return;
    }

    if (description && description.length > PROJECT_DESCRIPTION_MAX) {
      setValidationField("description");
      setError(
        `Project description must be ${PROJECT_DESCRIPTION_MAX} characters or fewer.`,
      );
      const field = formElement.elements.namedItem("description");
      const reducedMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      focusAndScrollToError(field, { reducedMotion, block: "center" });
      return;
    }

    const request = createRequestController();

    try {
      setSaving(true);
      setError("");
      setValidationField("");

      const response = await fetch("/api/projects", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name,
          description,
        }),
        signal: request.signal,
      });

      const data = await readJson(response);

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data?.error || "Failed to create project.");
      }

      setCreateOpen(false);
      resetForm();

      await loadProjects(true);
    } catch (err) {
      console.error("Project create error:", err);

      setValidationField("");
      setError(getErrorMessage(err, "Failed to create project."));
      setFormErrorFocusSignal((signal) => signal + 1);
    } finally {
      request.cleanup();
      setSaving(false);
    }
  }

  async function updateProject(event) {
    event.preventDefault();
    const formElement = event.currentTarget;

    if (!selectedProject?.id) {
      return;
    }

    const name = normalizeProjectName(form.name);

    const description = normalizeDescription(form.description);

    if (!name) {
      setValidationField("name");
      setError("Project name is required.");
      const field = formElement.elements.namedItem("name");
      const reducedMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      focusAndScrollToError(field, { reducedMotion, block: "center" });
      return;
    }

    if (name.length > 100) {
      setValidationField("name");
      setError(`Project name must be 100 characters or fewer.`);
      const field = formElement.elements.namedItem("name");
      const reducedMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      focusAndScrollToError(field, { reducedMotion, block: "center" });
      return;
    }

    if (description && description.length > PROJECT_DESCRIPTION_MAX) {
      setValidationField("description");
      setError(
        `Project description must be ${PROJECT_DESCRIPTION_MAX} characters or fewer.`,
      );
      const field = formElement.elements.namedItem("description");
      const reducedMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      focusAndScrollToError(field, { reducedMotion, block: "center" });
      return;
    }

    const request = createRequestController();

    try {
      setSaving(true);
      setError("");
      setValidationField("");

      const response = await fetch(
        `/api/projects/${encodeURIComponent(selectedProject.id)}`,
        {
          method: "PATCH",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            action: "update",
            name,
            description,
          }),
          signal: request.signal,
        },
      );

      const data = await readJson(response);

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data?.error || "Failed to update project.");
      }

      setEditOpen(false);
      setSelectedProject(null);
      resetForm();

      await loadProjects(true);
    } catch (err) {
      console.error("Project update error:", err);

      setValidationField("");
      setError(getErrorMessage(err, "Failed to update project."));
      setFormErrorFocusSignal((signal) => signal + 1);
    } finally {
      request.cleanup();
      setSaving(false);
    }
  }

  async function deleteProject() {
    if (!selectedProject?.id) {
      return;
    }

    const request = createRequestController();

    try {
      setDeleting(true);
      setError("");

      const response = await fetch(
        `/api/projects/${encodeURIComponent(selectedProject.id)}`,
        {
          method: "DELETE",
          credentials: "same-origin",
          headers: {
            Accept: "application/json",
          },
          signal: request.signal,
        },
      );

      const data = await readJson(response);

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data?.error || "Failed to delete project.");
      }

      setDeleteOpen(false);
      setSelectedProject(null);

      await loadProjects(true);
    } catch (err) {
      console.error("Project delete error:", err);

      setError(getErrorMessage(err, "Failed to delete project."));
    } finally {
      request.cleanup();
      setDeleting(false);
    }
  }

  function openWorkspace(project) {
    if (!project?.id) {
      return;
    }

    router.push(`/projects/${encodeURIComponent(project.id)}`);
  }

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();

    return projects.filter((project) => {
      const name = String(project?.name || "").toLowerCase();

      const description = String(project?.description || "").toLowerCase();

      const archived = Boolean(project?.archivedAt);

      const matchesSearch =
        !query || name.includes(query) || description.includes(query);

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && !archived) ||
        (statusFilter === "ARCHIVED" && archived);

      return matchesSearch && matchesStatus;
    });
  }, [projects, search, statusFilter]);

  const stats = useMemo(() => {
    const active = projects.filter((project) => !project?.archivedAt).length;

    const archived = projects.filter((project) =>
      Boolean(project?.archivedAt),
    ).length;

    const totalFindings = projects.reduce(
      (total, project) =>
        total + getFindingCount(project, findings, findingsLoaded),
      0,
    );

    const totalFiles = projects.reduce(
      (total, project) => total + getFileCount(project),
      0,
    );

    return {
      total: projects.length,
      active,
      archived,
      findings: totalFindings,
      files: totalFiles,
    };
  }, [projects, findings, findingsLoaded]);

  const hasFilters = Boolean(search.trim()) || statusFilter !== "ALL";

  return (
    <div className="relative min-h-screen overflow-x-clip bg-black text-white">
      <Background />
      <Topbar />

      <Sidebar />

      <main className="relative z-10 min-h-screen min-w-0 max-w-full overflow-x-clip pt-16 lg:ml-64">
        <div className="w-full min-w-0 max-w-full p-4 sm:p-6 lg:p-8">
          {}

          <section className="mb-6">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <div className="mb-3 flex items-center gap-3">
                  <GreyHatZLogo size="sm" />

                  <span className="h-px w-10 bg-white/10" />

                  <span className="text-[9px] font-bold uppercase tracking-[0.22em] text-cyan-300/50">
                    Workspace
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
                    Projects
                  </h1>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/[0.12] bg-emerald-400/[0.05] px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.15em] text-emerald-300/70">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
                    Workspace Online
                  </span>
                </div>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">
                  Manage your security workspaces, source files, findings, and
                  analysis context from one place.
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => loadProjects(true)}
                  disabled={refreshing}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-xs font-semibold text-white/65 transition hover:border-white/[0.14] hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Icon
                    name="refresh"
                    size={15}
                    className={refreshing ? "animate-spin" : ""}
                  />
                  Refresh
                </button>

                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-violet-500 px-4 text-xs font-bold text-white shadow-[0_0_25px_rgba(139,92,246,0.20)] transition hover:bg-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-400/40"
                >
                  <Icon name="plus" size={16} />
                  New Project
                </button>
              </div>
            </div>
          </section>

          {}

          {error && !createOpen && !editOpen && (
            <div
              className="mb-5 flex items-start gap-3 rounded-xl border border-red-400/[0.12] bg-red-500/[0.05] px-4 py-3"
              role="alert"
            >
              <div className="mt-0.5 shrink-0 text-red-300">
                <Icon name="shield" size={17} />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold text-red-200">
                  Operation failed
                </p>

                <p className="mt-1 text-xs leading-5 text-red-200/55">
                  {error}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setError("")}
                className="ml-auto rounded-md p-1 text-red-200/40 transition hover:bg-red-400/[0.08] hover:text-red-200 focus:outline-none focus:ring-2 focus:ring-red-400/30"
                aria-label="Dismiss error"
              >
                <Icon name="close" size={15} />
              </button>
            </div>
          )}

          {}

          {findingsWarning && !error && (
            <div
              className="mb-5 flex items-start gap-3 rounded-xl border border-amber-400/[0.10] bg-amber-400/[0.04] px-4 py-3"
              role="status"
            >
              <div className="mt-0.5 shrink-0 text-amber-300">
                <Icon name="warning" size={17} />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold text-amber-200">
                  Findings sync warning
                </p>

                <p className="mt-1 text-xs leading-5 text-amber-200/50">
                  {findingsWarning}
                </p>
              </div>
            </div>
          )}

          {}

          <section
            className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4"
            aria-label="Project statistics"
          >
            <StatCard
              label="Total Projects"
              value={stats.total}
              icon="folder"
              accent="violet"
              detail="All workspaces"
            />

            <StatCard
              label="Active"
              value={stats.active}
              icon="shield"
              accent="cyan"
              detail="Currently active"
            />

            <StatCard
              label="Archived"
              value={stats.archived}
              icon="archive"
              accent="green"
              detail="Archived workspaces"
            />

            <StatCard
              label="Findings"
              value={stats.findings}
              icon="spark"
              accent="red"
              detail="Across all projects"
            />
          </section>

          {}

          <section className="mb-6 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3 sm:p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative min-w-0 flex-1">
                <Icon
                  name="search"
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/30"
                />

                <label htmlFor="project-search" className="sr-only">
                  Search projects
                </label>

                <input
                  id="project-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search projects..."
                  autoComplete="off"
                  className="h-10 w-full rounded-xl border border-white/[0.07] bg-black/40 pl-9 pr-4 text-xs text-white outline-none placeholder:text-white/25 transition focus:border-violet-400/30 focus:bg-white/[0.035] focus:ring-1 focus:ring-violet-400/20"
                />
              </div>

              <div
                className="flex shrink-0 items-center gap-1 overflow-x-auto rounded-xl border border-white/[0.06] bg-black/30 p-1"
                role="group"
                aria-label="Project status filter"
              >
                {["ALL", "ACTIVE", "ARCHIVED"].map((status) => {
                  const active = statusFilter === status;

                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      aria-pressed={active}
                      className={`whitespace-nowrap rounded-lg px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em] transition focus:outline-none focus:ring-2 focus:ring-violet-400/30 ${
                        active
                          ? "bg-white/[0.08] text-white"
                          : "text-white/35 hover:bg-white/[0.04] hover:text-white/65"
                      }`}
                    >
                      {status}
                    </button>
                  );
                })}
              </div>

              <div className="flex shrink-0 items-center gap-2 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/25">
                <Icon name="filter" size={14} />
                {filteredProjects.length} result
                {filteredProjects.length === 1 ? "" : "s"}
              </div>
            </div>
          </section>

          {}

          {loading ? (
            <ProjectSkeleton />
          ) : filteredProjects.length === 0 ? (
            <section className="relative overflow-hidden rounded-2xl border border-dashed border-white/[0.09] bg-white/[0.02] px-6 py-16 text-center">
              <div className="pointer-events-none absolute left-1/2 top-0 h-40 w-72 -translate-x-1/2 rounded-full bg-violet-500/[0.07] blur-3xl" />

              <div className="relative mx-auto flex max-w-md flex-col items-center">
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/[0.12] bg-violet-500/[0.06] text-violet-300">
                  <Icon name="folder" size={25} />
                </div>

                <h2 className="text-base font-bold text-white">
                  {hasFilters ? "No matching projects" : "No projects yet"}
                </h2>

                <p className="mt-2 text-xs leading-5 text-white/40">
                  {hasFilters
                    ? "Try changing your search or status filter."
                    : "Create your first workspace to start organizing security analysis."}
                </p>

                {!hasFilters ? (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-violet-500 px-4 text-xs font-bold text-white transition hover:bg-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-400/40"
                  >
                    <Icon name="plus" size={15} />
                    Create Project
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("ALL");
                    }}
                    className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 text-xs font-semibold text-white/65 transition hover:bg-white/[0.06] hover:text-white focus:outline-none focus:ring-2 focus:ring-white/20"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </section>
          ) : (
            <section
              className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3"
              aria-label="Projects"
            >
              {filteredProjects.map((project) => {
                const projectFindings = getFindings(
                  project,
                  findings,
                  findingsLoaded,
                );

                const findingCount = getFindingCount(
                  project,
                  findings,
                  findingsLoaded,
                );

                const fileCount = getFileCount(project);

                const archived = Boolean(project?.archivedAt);

                const openFindings = projectFindings.filter(
                  (finding) =>
                    String(finding?.status || "OPEN").toUpperCase() === "OPEN",
                ).length;

                const criticalFindings = projectFindings.filter(
                  (finding) =>
                    String(finding?.severity || "").toUpperCase() ===
                    "CRITICAL",
                ).length;

                const signal =
                  criticalFindings > 0
                    ? {
                        label: "Critical",
                        className: "text-red-300",
                      }
                    : openFindings > 0
                      ? {
                          label: "Attention",
                          className: "text-amber-300",
                        }
                      : {
                          label: "Clear",
                          className: "text-emerald-300",
                        };

                return (
                  <article
                    key={project.id}
                    className="group relative min-w-0 overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025] transition duration-300 hover:-translate-y-0.5 hover:border-violet-400/[0.18] hover:bg-white/[0.035]"
                  >
                    <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-violet-500/[0.06] blur-3xl transition group-hover:bg-violet-500/[0.10]" />

                    <div className="relative p-5">
                      {}

                      <div className="flex items-start justify-between gap-4">
                        <button
                          type="button"
                          onClick={() => openWorkspace(project)}
                          className="flex min-w-0 items-center gap-3 text-left focus:outline-none focus:ring-2 focus:ring-violet-400/30 focus:ring-offset-2 focus:ring-offset-[#080808]"
                          aria-label={`Open ${project.name || "Untitled Project"}`}
                        >
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-400/[0.12] bg-violet-500/[0.06] text-violet-300 transition group-hover:border-violet-300/[0.20] group-hover:bg-violet-500/[0.10]">
                            <Icon name="folder" size={20} />
                          </div>

                          <div className="min-w-0">
                            <h2 className="truncate text-sm font-bold text-white">
                              {project.name || "Untitled Project"}
                            </h2>

                            <div className="mt-1 flex items-center gap-2">
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  archived
                                    ? "bg-white/25"
                                    : "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]"
                                }`}
                              />

                              <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/30">
                                {archived ? "Archived" : "Active"}
                              </span>
                            </div>
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(project)}
                            className="rounded-lg p-2 text-white/30 transition hover:bg-white/[0.06] hover:text-white focus:outline-none focus:ring-2 focus:ring-violet-400/30"
                            aria-label={`Edit ${project.name || "project"}`}
                            title="Edit project"
                          >
                            <Icon name="edit" size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={() => openDeleteModal(project)}
                            className="rounded-lg p-2 text-white/30 transition hover:bg-red-500/[0.08] hover:text-red-300 focus:outline-none focus:ring-2 focus:ring-red-400/30"
                            aria-label={`Delete ${project.name || "project"}`}
                            title="Delete project"
                          >
                            <Icon name="trash" size={15} />
                          </button>
                        </div>
                      </div>

                      {}

                      <button
                        type="button"
                        onClick={() => openWorkspace(project)}
                        className="mt-4 block w-full text-left focus:outline-none"
                        aria-label={`Open ${project.name || "project"} workspace`}
                      >
                        <p className="line-clamp-2 min-h-[40px] text-xs leading-5 text-white/40">
                          {project.description ||
                            "No project description has been added yet."}
                        </p>
                      </button>

                      {}

                      <div className="mt-4 flex items-center justify-between rounded-lg border border-white/[0.05] bg-black/20 px-3 py-2">
                        <div className="flex items-center gap-2">
                          <Icon
                            name="activity"
                            size={13}
                            className="text-cyan-300/60"
                          />

                          <span className="text-[8px] font-bold uppercase tracking-[0.16em] text-white/25">
                            Security Signal
                          </span>
                        </div>

                        <span
                          className={`text-[8px] font-bold uppercase tracking-[0.14em] ${signal.className}`}
                        >
                          {signal.label}
                        </span>
                      </div>

                      {}

                      <div className="mt-3 grid grid-cols-3 divide-x divide-white/[0.06] rounded-xl border border-white/[0.05] bg-black/20 py-3">
                        <div className="px-3 text-center">
                          <p className="text-sm font-black text-white">
                            {fileCount}
                          </p>

                          <p className="mt-1 text-[8px] font-bold uppercase tracking-[0.12em] text-white/25">
                            Files
                          </p>
                        </div>

                        <div className="px-3 text-center">
                          <p className="text-sm font-black text-white">
                            {findingCount}
                          </p>

                          <p className="mt-1 text-[8px] font-bold uppercase tracking-[0.12em] text-white/25">
                            Findings
                          </p>
                        </div>

                        <div className="px-3 text-center">
                          <p
                            className={`text-sm font-black ${
                              criticalFindings > 0
                                ? "text-red-300"
                                : openFindings > 0
                                  ? "text-amber-300"
                                  : "text-emerald-300"
                            }`}
                          >
                            {criticalFindings > 0
                              ? criticalFindings
                              : openFindings}
                          </p>

                          <p className="mt-1 text-[8px] font-bold uppercase tracking-[0.12em] text-white/25">
                            {criticalFindings > 0 ? "Critical" : "Open"}
                          </p>
                        </div>
                      </div>

                      {}

                      <div className="mt-5 flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2 text-[9px] text-white/25">
                          <Icon name="clock" size={13} />

                          <span className="truncate">
                            Updated {formatDate(project.updatedAt)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => openWorkspace(project)}
                          className="inline-flex shrink-0 items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-violet-300/70 transition hover:text-violet-200 focus:outline-none focus:ring-2 focus:ring-violet-400/30"
                        >
                          Open
                          <Icon name="arrow" size={13} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {}

          <footer className="mt-10 flex flex-col gap-3 border-t border-white/[0.05] py-5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/20 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <GreyHatZLogo size="xs" />

              <span>GREYHATZ // CORE</span>
            </div>

            <div className="flex items-center gap-4">
              <span>{stats.files} Files</span>

              <span>{stats.findings} Findings</span>

              <span>v1.0 • Security Intelligence</span>
            </div>
          </footer>
        </div>
      </main>

      {}

      <Modal
        open={createOpen}
        busy={saving}
        onClose={() => {
          if (!saving) {
            setCreateOpen(false);
            resetForm();
          }
        }}
        title="Create Project"
        description="Create a new GreyHatZ security workspace."
      >
        <form onSubmit={createProject} className="space-y-5">
          {error && (
            <p
              ref={projectFormErrorRef}
              id="project-form-error"
              role="alert"
              tabIndex={-1}
              className="rounded-lg border border-red-400/15 bg-red-500/[0.04] px-3.5 py-3 text-xs leading-5 text-red-200 outline-none focus-visible:ring-2 focus-visible:ring-red-400/40"
            >
              {error}
            </p>
          )}

          <div>
            <label
              htmlFor="create-project-name"
              className="mb-2 block text-[10px] font-bold uppercase tracking-[0.15em] text-white/35"
            >
              Project Name
            </label>

            <input
              id="create-project-name"
              name="name"
              type="text"
              value={form.name}
              onChange={(event) => updateForm("name", event.target.value)}
              maxLength={100}
              autoFocus
              required
              aria-invalid={validationField === "name"}
              aria-describedby={
                validationField === "name" ? "project-form-error" : undefined
              }
              autoComplete="off"
              placeholder="e.g. Acme Security Audit"
              className="h-11 w-full rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 text-sm text-white outline-none placeholder:text-white/20 transition focus:border-violet-400/30 focus:bg-white/[0.04] focus:ring-1 focus:ring-violet-400/20"
            />

            <p className="mt-2 text-right text-[9px] text-white/20">
              {form.name.length}/{100}
            </p>
          </div>

          <div>
            <label
              htmlFor="create-project-description"
              className="mb-2 block text-[10px] font-bold uppercase tracking-[0.15em] text-white/35"
            >
              Description
            </label>

            <textarea
              id="create-project-description"
              name="description"
              value={form.description}
              onChange={(event) =>
                updateForm("description", event.target.value)
              }
              maxLength={PROJECT_DESCRIPTION_MAX}
              rows={5}
              aria-invalid={validationField === "description"}
              aria-describedby={
                validationField === "description"
                  ? "project-form-error"
                  : undefined
              }
              placeholder="What are you analyzing?"
              className="w-full resize-none rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 py-3 text-sm leading-6 text-white outline-none placeholder:text-white/20 transition focus:border-violet-400/30 focus:bg-white/[0.04] focus:ring-1 focus:ring-violet-400/20"
            />

            <p className="mt-2 text-right text-[9px] text-white/20">
              {form.description.length}/{PROJECT_DESCRIPTION_MAX}
            </p>
          </div>

          <div className="flex justify-end gap-2 border-t border-white/[0.06] pt-5">
            <button
              type="button"
              onClick={() => {
                setCreateOpen(false);
                resetForm();
              }}
              disabled={saving}
              className="h-10 rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 text-xs font-semibold text-white/55 transition hover:bg-white/[0.05] hover:text-white disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-white/20"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-violet-500 px-4 text-xs font-bold text-white transition hover:bg-violet-400 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-violet-400/40"
            >
              {saving ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Creating...
                </>
              ) : (
                <>
                  <Icon name="plus" size={15} />
                  Create Project
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {}

      <Modal
        open={editOpen}
        busy={saving}
        onClose={() => {
          if (!saving) {
            setEditOpen(false);
            setSelectedProject(null);
            resetForm();
          }
        }}
        title="Edit Project"
        description="Update the project workspace information."
      >
        <form onSubmit={updateProject} className="space-y-5">
          {error && (
            <p
              ref={projectFormErrorRef}
              id="project-form-error"
              role="alert"
              tabIndex={-1}
              className="rounded-lg border border-red-400/15 bg-red-500/[0.04] px-3.5 py-3 text-xs leading-5 text-red-200 outline-none focus-visible:ring-2 focus-visible:ring-red-400/40"
            >
              {error}
            </p>
          )}

          <div>
            <label
              htmlFor="edit-project-name"
              className="mb-2 block text-[10px] font-bold uppercase tracking-[0.15em] text-white/35"
            >
              Project Name
            </label>

            <input
              id="edit-project-name"
              name="name"
              type="text"
              value={form.name}
              onChange={(event) => updateForm("name", event.target.value)}
              maxLength={100}
              autoFocus
              required
              aria-invalid={validationField === "name"}
              aria-describedby={
                validationField === "name" ? "project-form-error" : undefined
              }
              autoComplete="off"
              className="h-11 w-full rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 text-sm text-white outline-none transition focus:border-violet-400/30 focus:bg-white/[0.04] focus:ring-1 focus:ring-violet-400/20"
            />

            <p className="mt-2 text-right text-[9px] text-white/20">
              {form.name.length}/{100}
            </p>
          </div>

          <div>
            <label
              htmlFor="edit-project-description"
              className="mb-2 block text-[10px] font-bold uppercase tracking-[0.15em] text-white/35"
            >
              Description
            </label>

            <textarea
              id="edit-project-description"
              name="description"
              value={form.description}
              onChange={(event) =>
                updateForm("description", event.target.value)
              }
              maxLength={PROJECT_DESCRIPTION_MAX}
              rows={5}
              aria-invalid={validationField === "description"}
              aria-describedby={
                validationField === "description"
                  ? "project-form-error"
                  : undefined
              }
              className="w-full resize-none rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 py-3 text-sm leading-6 text-white outline-none transition focus:border-violet-400/30 focus:bg-white/[0.04] focus:ring-1 focus:ring-violet-400/20"
            />

            <p className="mt-2 text-right text-[9px] text-white/20">
              {form.description.length}/{PROJECT_DESCRIPTION_MAX}
            </p>
          </div>

          <div className="flex justify-end gap-2 border-t border-white/[0.06] pt-5">
            <button
              type="button"
              onClick={() => {
                setEditOpen(false);
                setSelectedProject(null);
                resetForm();
              }}
              disabled={saving}
              className="h-10 rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 text-xs font-semibold text-white/55 transition hover:bg-white/[0.05] hover:text-white disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-white/20"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-violet-500 px-4 text-xs font-bold text-white transition hover:bg-violet-400 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-violet-400/40"
            >
              {saving ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Saving...
                </>
              ) : (
                <>
                  <Icon name="check" size={15} />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {}

      <Modal
        open={deleteOpen}
        busy={deleting}
        onClose={() => {
          if (!deleting) {
            setDeleteOpen(false);
            setSelectedProject(null);
          }
        }}
        title="Delete Project"
        description="This action permanently removes the project."
        width="max-w-md"
      >
        <div>
          <div className="rounded-xl border border-red-400/[0.12] bg-red-500/[0.05] p-4">
            <div className="flex gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-500/[0.10] text-red-300">
                <Icon name="trash" size={17} />
              </div>

              <div>
                <p className="text-sm font-semibold text-red-200">
                  Permanent deletion
                </p>

                <p className="mt-1 text-xs leading-5 text-red-200/55">
                  This will delete{" "}
                  <span className="font-semibold text-red-200">
                    {selectedProject?.name || "this project"}
                  </span>{" "}
                  and its associated findings and files.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setDeleteOpen(false);
                setSelectedProject(null);
              }}
              disabled={deleting}
              className="h-10 rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 text-xs font-semibold text-white/55 transition hover:bg-white/[0.05] hover:text-white disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-white/20"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={deleteProject}
              disabled={deleting}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-red-500 px-4 text-xs font-bold text-white transition hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-red-400/40"
            >
              {deleting ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Deleting...
                </>
              ) : (
                <>
                  <Icon name="trash" size={15} />
                  Delete Project
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
