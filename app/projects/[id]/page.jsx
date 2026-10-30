"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import Sidebar from "@/component/layout/Sidebar";
import Topbar from "@/component/layout/Topbar";
import Background from "@/component/Background";
import FormattedText from "@/component/FormattedText";

const MAX_FILE_SIZE = 500 * 1024;
const MAX_UPLOAD_FILES = 50;
const MAX_UPLOAD_TOTAL_SIZE = 4 * 1024 * 1024;

const severityOrder = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
  INFO: 4,
};

const severityStyles = {
  CRITICAL: {
    badge: "border-red-500/25 bg-red-500/10 text-red-300",
    dot: "bg-red-400",
    value: "text-red-300",
  },
  HIGH: {
    badge: "border-orange-500/25 bg-orange-500/10 text-orange-300",
    dot: "bg-orange-400",
    value: "text-orange-300",
  },
  MEDIUM: {
    badge: "border-yellow-500/25 bg-yellow-500/10 text-yellow-300",
    dot: "bg-yellow-400",
    value: "text-yellow-300",
  },
  LOW: {
    badge: "border-blue-500/25 bg-blue-500/10 text-blue-300",
    dot: "bg-blue-400",
    value: "text-blue-300",
  },
  INFO: {
    badge: "border-zinc-500/25 bg-zinc-500/10 text-zinc-300",
    dot: "bg-zinc-400",
    value: "text-zinc-300",
  },
};

const allowedExtensions = [
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".mjs",
  ".cjs",
  ".py",
  ".java",
  ".kt",
  ".kts",
  ".c",
  ".h",
  ".cpp",
  ".cc",
  ".cxx",
  ".hpp",
  ".cs",
  ".go",
  ".rs",
  ".php",
  ".rb",
  ".swift",
  ".html",
  ".htm",
  ".css",
  ".scss",
  ".sass",
  ".less",
  ".json",
  ".xml",
  ".yaml",
  ".yml",
  ".md",
  ".txt",
  ".sql",
  ".sh",
  ".bash",
  ".zsh",
  ".env.example",
];

function Icon({ name, size = 18, className = "" }) {
  const common = {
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

  switch (name) {
    case "arrow":
      return (
        <svg {...common}>
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </svg>
      );

    case "back":
      return (
        <svg {...common}>
          <path d="m15 18-6-6 6-6" />
        </svg>
      );

    case "edit":
      return (
        <svg {...common}>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
        </svg>
      );

    case "archive":
      return (
        <svg {...common}>
          <path d="M4 7h16" />
          <path d="M6 7v12h12V7" />
          <path d="M8 4h8l2 3H6Z" />
          <path d="M9 11h6" />
        </svg>
      );

    case "restore":
      return (
        <svg {...common}>
          <path d="M4 12a8 8 0 1 0 2.3-5.7" />
          <path d="M4 5v5h5" />
        </svg>
      );

    case "trash":
      return (
        <svg {...common}>
          <path d="M4 7h16" />
          <path d="M10 11v6" />
          <path d="M14 11v6" />
          <path d="M6 7l1 14h10l1-14" />
          <path d="M9 7V4h6v3" />
        </svg>
      );

    case "upload":
      return (
        <svg {...common}>
          <path d="M12 16V4" />
          <path d="m7 9 5-5 5 5" />
          <path d="M5 20h14" />
        </svg>
      );

    case "refresh":
      return (
        <svg {...common}>
          <path d="M20 11a8.1 8.1 0 0 0-15.5-2" />
          <path d="M4 4v5h5" />
          <path d="M4 13a8.1 8.1 0 0 0 15.5 2" />
          <path d="M20 20v-5h-5" />
        </svg>
      );

    case "folder":
      return (
        <svg {...common}>
          <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
        </svg>
      );

    case "file":
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
          <path d="M14 2v6h6" />
        </svg>
      );

    case "code":
      return (
        <svg {...common}>
          <path d="m8 9-4 3 4 3" />
          <path d="m16 9 4 3-4 3" />
          <path d="m14 5-4 14" />
        </svg>
      );

    case "search":
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
      );

    case "copy":
      return (
        <svg {...common}>
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      );

    case "check":
      return (
        <svg {...common}>
          <path d="m5 12 4 4L19 6" />
        </svg>
      );

    case "alert":
      return (
        <svg {...common}>
          <path d="M12 3 2.8 19a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L12 3Z" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </svg>
      );

    case "shield":
      return (
        <svg {...common}>
          <path d="M12 3 5 6v5c0 4.8 2.9 8.8 7 10 4.1-1.2 7-5.2 7-10V6l-7-3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );

    case "x":
      return (
        <svg {...common}>
          <path d="m6 6 12 12" />
          <path d="m18 6-12 12" />
        </svg>
      );

    default:
      return null;
  }
}

function normalizeSeverity(value) {
  const severity = String(value || "")
    .trim()
    .toUpperCase();

  return severityOrder[severity] !== undefined ? severity : "INFO";
}

function severityLabel(value) {
  return normalizeSeverity(value);
}

function formatBytes(value) {
  const bytes = Number(value);

  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }

  if (bytes < 1024) {
    return `${Math.round(bytes)} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getErrorMessage(payload, fallback) {
  if (typeof payload === "string" && payload.trim()) {
    return payload;
  }

  if (payload?.error) {
    return String(payload.error);
  }

  if (payload?.message) {
    return String(payload.message);
  }

  return fallback;
}

async function parseResponse(response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  return response.text();
}

function normalizeFiles(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.files)) {
    return payload.files;
  }

  if (Array.isArray(payload?.data?.files)) {
    return payload.data.files;
  }

  return [];
}

function normalizeFindings(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.findings)) {
    return payload.findings;
  }

  return [];
}

function getFindingCounts(findings) {
  const counts = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
    INFO: 0,
  };

  for (const finding of findings) {
    const severity = normalizeSeverity(finding?.severity);

    counts[severity] += 1;
  }

  return counts;
}

function PageShell({ children }) {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#050608] text-white">
      <Background />

      <div className="relative z-10 min-h-screen">
        <Topbar />
        <Sidebar />
        {children}
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <PageShell>
      <main className="min-h-screen pl-0 pt-16 lg:pl-64">
        <div className="mx-auto max-w-[1500px] p-6 lg:p-8">
          <div className="animate-pulse space-y-5">
            <div className="h-7 w-64 rounded bg-white/[0.05]" />

            <div className="h-32 rounded-2xl border border-white/5 bg-white/[0.025]" />

            <div className="grid gap-5 lg:grid-cols-5">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-24 rounded-2xl border border-white/5 bg-white/[0.025]"
                />
              ))}
            </div>

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="h-[520px] rounded-2xl border border-white/5 bg-white/[0.025]" />

              <div className="h-[520px] rounded-2xl border border-white/5 bg-white/[0.025]" />
            </div>
          </div>
        </div>
      </main>
    </PageShell>
  );
}

function EmptyProjectState({ router }) {
  return (
    <PageShell>
      <main className="min-h-screen pl-0 pt-16 lg:pl-64">
        <div className="flex min-h-[75vh] items-center justify-center p-6">
          <div className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
              <Icon name="folder" size={24} className="text-zinc-500" />
            </div>

            <h1 className="mt-5 text-xl font-semibold text-white">
              Project not found
            </h1>

            <p className="mt-2 text-sm text-zinc-500">
              This project may have been deleted or you may no longer have
              access to it.
            </p>

            <button
              type="button"
              onClick={() => router.push("/projects")}
              className="mt-6 inline-flex items-center gap-2 rounded-xl border border-purple-400/25 bg-purple-500/10 px-4 py-2.5 text-xs font-medium text-purple-200 transition hover:bg-purple-500/20"
            >
              Back to Projects
              <Icon name="arrow" size={14} />
            </button>
          </div>
        </div>
      </main>
    </PageShell>
  );
}

export default function ProjectDetailPage() {
  const router = useRouter();
  const params = useParams();

  const projectId = String(params?.id || "");

  const uploadInputRef = useRef(null);
  const sourceViewerRef = useRef(null);
  const requestRef = useRef(null);
  const sourceRequestRef = useRef(null);
  const copyTimeoutRef = useRef(null);

  const [project, setProject] = useState(null);
  const [findings, setFindings] = useState([]);
  const [files, setFiles] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState("");
  const [sourceError, setSourceError] = useState("");

  const [selectedFile, setSelectedFile] = useState(null);
  const [source, setSource] = useState("");
  const [loadingSource, setLoadingSource] = useState(false);

  const [fileSearch, setFileSearch] = useState("");
  const [copied, setCopied] = useState(false);

  const [modal, setModal] = useState(null);

  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [fileDeleting, setFileDeleting] = useState(false);

  const loadProject = useCallback(
    async (showRefresh = false) => {
      if (!projectId) {
        return;
      }

      requestRef.current?.abort();

      const controller = new AbortController();

      requestRef.current = controller;

      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const response = await fetch(
          `/api/projects/${encodeURIComponent(projectId)}`,
          {
            method: "GET",
            cache: "no-store",
            credentials: "include",
            signal: controller.signal,
          },
        );

        if (response.status === 401) {
          router.push("/login");
          return;
        }

        const payload = await parseResponse(response);

        if (!response.ok) {
          throw new Error(
            getErrorMessage(payload, "Unable to load this project."),
          );
        }

        const nextProject = payload?.project || payload?.data?.project;

        if (!nextProject) {
          throw new Error("Project data was not returned.");
        }

        const nextFindings = normalizeFindings(
          payload?.findings || payload?.data?.findings,
        );

        const nextFiles = normalizeFiles(
          payload?.files || payload?.data?.files,
        );

        if (controller.signal.aborted) {
          return;
        }

        setProject(nextProject);
        setFindings(nextFindings);
        setFiles(nextFiles);

        setEditName(nextProject.name || "");
        setEditDescription(nextProject.description || "");

        setSelectedFile((current) => {
          if (!current?.id) {
            return current;
          }

          const refreshedFile = nextFiles.find(
            (file) => String(file?.id) === String(current.id),
          );

          return refreshedFile || null;
        });
      } catch (err) {
        if (err?.name === "AbortError") {
          return;
        }

        console.error("Project detail loading error:", err);

        if (!controller.signal.aborted) {
          setError(err?.message || "Unable to load this project.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [projectId, router],
  );

  useEffect(() => {
    Promise.resolve().then(() => {
      loadProject();
    });

    return () => {
      requestRef.current?.abort();
    };
  }, [loadProject]);

  const counts = useMemo(() => {
    const fallback = getFindingCounts(findings);

    const countData = project?._count || {};

    return {
      total: Number(countData.findings) || findings.length,

      files: Number(countData.files) || files.length,

      critical: Number.isFinite(Number(project?.criticalCount))
        ? Number(project.criticalCount)
        : fallback.CRITICAL,

      high: Number.isFinite(Number(project?.highCount))
        ? Number(project.highCount)
        : fallback.HIGH,

      medium: Number.isFinite(Number(project?.mediumCount))
        ? Number(project.mediumCount)
        : fallback.MEDIUM,

      low: Number.isFinite(Number(project?.lowCount))
        ? Number(project.lowCount)
        : fallback.LOW,
    };
  }, [findings, files, project]);

  const riskLevel = useMemo(() => {
    if (counts.critical > 0) {
      return {
        label: "Critical Risk",
        className: "border-red-500/25 bg-red-500/10 text-red-300",
        dot: "bg-red-400",
      };
    }

    if (counts.high > 0) {
      return {
        label: "High Risk",
        className: "border-orange-500/25 bg-orange-500/10 text-orange-300",
        dot: "bg-orange-400",
      };
    }

    if (counts.medium > 0) {
      return {
        label: "Moderate Risk",
        className: "border-yellow-500/25 bg-yellow-500/10 text-yellow-300",
        dot: "bg-yellow-400",
      };
    }

    if (counts.low > 0) {
      return {
        label: "Low Risk",
        className: "border-blue-500/25 bg-blue-500/10 text-blue-300",
        dot: "bg-blue-400",
      };
    }

    return {
      label: "No Significant Risk",
      className: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
      dot: "bg-emerald-400",
    };
  }, [counts]);

  const visibleFiles = useMemo(() => {
    const query = fileSearch.trim().toLowerCase();

    const sorted = [...files].sort((a, b) =>
      String(a?.path || a?.filename || "").localeCompare(
        String(b?.path || b?.filename || ""),
        undefined,
        {
          numeric: true,
          sensitivity: "base",
        },
      ),
    );

    if (!query) {
      return sorted;
    }

    return sorted.filter((file) => {
      const value = `${file?.path || ""} ${
        file?.filename || ""
      } ${file?.language || ""}`.toLowerCase();

      return value.includes(query);
    });
  }, [files, fileSearch]);

  const sortedFindings = useMemo(() => {
    return [...findings].sort(
      (a, b) =>
        (severityOrder[normalizeSeverity(a?.severity)] ?? 99) -
        (severityOrder[normalizeSeverity(b?.severity)] ?? 99),
    );
  }, [findings]);

  const loadSource = useCallback(
    async (file) => {
      if (!file?.id || !projectId) {
        return;
      }

      sourceRequestRef.current?.abort();

      const controller = new AbortController();

      sourceRequestRef.current = controller;

      setSelectedFile(file);
      setSource("");
      setSourceError("");
      setCopied(false);
      setLoadingSource(true);

      try {
        const response = await fetch(
          `/api/projects/${encodeURIComponent(projectId)}/files/${encodeURIComponent(file.id)}`,
          {
            method: "GET",
            cache: "no-store",
            credentials: "include",
            signal: controller.signal,
          },
        );

        if (response.status === 401) {
          router.push("/login");
          return;
        }

        const payload = await parseResponse(response);

        if (!response.ok) {
          throw new Error(getErrorMessage(payload, "Unable to load source."));
        }

        const loadedFile = payload?.file || payload?.data?.file || payload;

        if (controller.signal.aborted) {
          return;
        }

        setSource(String(loadedFile?.content || ""));

        requestAnimationFrame(() => {
          sourceViewerRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        });
      } catch (err) {
        if (err?.name === "AbortError") {
          return;
        }

        console.error("Project source loading error:", err);

        if (!controller.signal.aborted) {
          setSourceError(err?.message || "Unable to load source.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingSource(false);
        }
      }
    },
    [projectId, router],
  );

  const handleAnalyzeSource = useCallback(() => {
    if (!selectedFile?.id || !projectId || !source) {
      return;
    }

    router.push(
      `/analysis?projectId=${encodeURIComponent(projectId)}&fileId=${encodeURIComponent(
        selectedFile.id,
      )}`,
    );
  }, [projectId, router, selectedFile, source]);

  const handleCopySource = useCallback(async () => {
    if (!source) {
      return;
    }

    try {
      await navigator.clipboard.writeText(source);

      setCopied(true);

      if (copyTimeoutRef.current) {
        window.clearTimeout(copyTimeoutRef.current);
      }

      copyTimeoutRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 1600);
    } catch (err) {
      console.error("Source copy failed:", err);

      setError("Unable to copy source to clipboard.");
    }
  }, [source]);

  const handleDeleteFile = useCallback(async () => {
    if (!selectedFile?.id || !projectId) {
      return;
    }

    setFileDeleting(true);
    setError("");

    try {
      const response = await fetch(
        `/api/projects/${encodeURIComponent(projectId)}/files/${encodeURIComponent(
          selectedFile.id,
        )}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      const payload = await parseResponse(response);

      if (!response.ok) {
        throw new Error(getErrorMessage(payload, "Unable to delete file."));
      }

      sourceRequestRef.current?.abort();

      setModal(null);
      setSelectedFile(null);
      setSource("");
      setSourceError("");
      setCopied(false);

      await loadProject(true);
    } catch (err) {
      console.error("Project file deletion error:", err);

      setError(err?.message || "Unable to delete file.");
    } finally {
      setFileDeleting(false);
    }
  }, [loadProject, projectId, router, selectedFile]);

  const handleUpload = useCallback(
    async (event) => {
      const input = event.target;

      const selected = Array.from(input.files || []);

      if (!selected.length) {
        input.value = "";
        return;
      }

      setError("");
      setUploading(true);

      try {
        if (selected.length > MAX_UPLOAD_FILES) {
          throw new Error(
            `You can upload up to ${MAX_UPLOAD_FILES} files at once.`,
          );
        }

        const invalid = selected.find((file) => {
          const name = file.name.toLowerCase();

          return !allowedExtensions.some((extension) =>
            name.endsWith(extension),
          );
        });

        if (invalid) {
          throw new Error(`"${invalid.name}" is not a supported source file.`);
        }

        const oversized = selected.find((file) => file.size > MAX_FILE_SIZE);

        if (oversized) {
          throw new Error(
            `"${oversized.name}" exceeds the ${formatBytes(MAX_FILE_SIZE)} upload limit.`,
          );
        }

        const totalSize = selected.reduce(
          (total, file) => total + file.size,
          0,
        );

        if (totalSize > MAX_UPLOAD_TOTAL_SIZE) {
          throw new Error(
            `Selected files exceed the ${formatBytes(MAX_UPLOAD_TOTAL_SIZE)} total upload limit.`,
          );
        }

        const formData = new FormData();

        for (const file of selected) {
          formData.append("files", file);
        }

        formData.append(
          "paths",
          JSON.stringify(
            selected.map((file) =>
              String(file.webkitRelativePath || file.name)
                .replaceAll("\\", "/")
                .replace(/^\.\/+/, ""),
            ),
          ),
        );

        const response = await fetch(
          `/api/projects/${encodeURIComponent(projectId)}/files`,
          {
            method: "POST",
            credentials: "include",
            body: formData,
          },
        );

        if (response.status === 401) {
          router.push("/login");
          return;
        }

        if (response.status === 413) {
          throw new Error(
            "The upload request exceeds the server size limit. Choose fewer or smaller files and try again.",
          );
        }

        const payload = await parseResponse(response);

        if (!response.ok) {
          const rejected = Array.isArray(payload?.rejected)
            ? payload.rejected
            : [];
          const details = rejected
            .map(
              (item) =>
                `${item.filename || "File"}: ${item.reason || "Upload rejected."}`,
            )
            .join(" ");
          throw new Error(
            details || getErrorMessage(payload, "Unable to upload files."),
          );
        }

        await loadProject(true);

        const rejected = Array.isArray(payload?.rejected)
          ? payload.rejected
          : [];

        if (rejected.length) {
          const details = rejected
            .map(
              (item) =>
                `${item.filename || "File"}: ${item.reason || "Upload rejected."}`,
            )
            .join(" ");
          setError(
            `${rejected.length} file${rejected.length === 1 ? " was" : "s were"} rejected. ${details}`,
          );
        }
      } catch (err) {
        console.error("Project upload error:", err);

        setError(
          err instanceof TypeError
            ? "The upload request could not reach the server. Check your connection and try again."
            : err?.message || "Unable to upload files.",
        );
      } finally {
        setUploading(false);
        input.value = "";
      }
    },
    [loadProject, projectId, router],
  );

  const handleSaveProject = useCallback(async () => {
    const name = editName.trim();

    const description = editDescription.trim();

    if (!name) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = await fetch(
        `/api/projects/${encodeURIComponent(projectId)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            action: "update",
            name,
            description,
          }),
        },
      );

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      const payload = await parseResponse(response);

      if (!response.ok) {
        throw new Error(getErrorMessage(payload, "Unable to update project."));
      }

      setModal(null);

      await loadProject(true);
    } catch (err) {
      console.error("Project update error:", err);

      setError(err?.message || "Unable to update project.");
    } finally {
      setSaving(false);
    }
  }, [editDescription, editName, loadProject, projectId, router]);

  const handleArchive = useCallback(async () => {
    setActionLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/projects/${encodeURIComponent(projectId)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            action: project?.archivedAt ? "unarchive" : "archive",
          }),
        },
      );

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      const payload = await parseResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(payload, "Unable to update project status."),
        );
      }

      setModal(null);

      await loadProject(true);
    } catch (err) {
      console.error("Project archive error:", err);

      setError(err?.message || "Unable to update project status.");
    } finally {
      setActionLoading(false);
    }
  }, [loadProject, project, projectId, router]);

  const handleDelete = useCallback(async () => {
    setActionLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/projects/${encodeURIComponent(projectId)}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      const payload = await parseResponse(response);

      if (!response.ok) {
        throw new Error(getErrorMessage(payload, "Unable to delete project."));
      }

      router.push("/projects");
    } catch (err) {
      console.error("Project deletion error:", err);

      setError(err?.message || "Unable to delete project.");

      setActionLoading(false);
    }
  }, [projectId, router]);

  if (loading) {
    return <LoadingScreen />;
  }

  if (!project) {
    return <EmptyProjectState router={router} />;
  }

  return (
    <PageShell>
      <main className="min-h-screen pl-0 pt-16 lg:pl-64">
        <div className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8">
          {}
          <div className="mb-5 flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-zinc-600">
            <button
              type="button"
              onClick={() => router.push("/projects")}
              className="transition hover:text-zinc-300"
            >
              Projects
            </button>

            <span>/</span>

            <span className="max-w-[220px] truncate text-zinc-400">
              {project.name}
            </span>
          </div>

          {}
          <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#08090c]/85 shadow-2xl shadow-black/20">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.10),transparent_35%)]" />

            <div className="relative p-5 sm:p-6 lg:p-7">
              <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
                <div className="min-w-0">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${riskLevel.className}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${riskLevel.dot}`}
                      />

                      {riskLevel.label}
                    </span>

                    {project.archivedAt && (
                      <span className="rounded-full border border-zinc-500/20 bg-zinc-500/5 px-2.5 py-1 text-[10px] font-medium text-zinc-500">
                        Archived
                      </span>
                    )}
                  </div>

                  <h1 className="truncate text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    {project.name}
                  </h1>

                  {project.description && (
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">
                      {project.description}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] text-zinc-600">
                    <span>
                      Created{" "}
                      {project.createdAt
                        ? new Date(project.createdAt).toLocaleDateString()
                        : "—"}
                    </span>

                    <span>
                      Updated{" "}
                      {project.updatedAt
                        ? new Date(project.updatedAt).toLocaleDateString()
                        : "—"}
                    </span>

                    <span className="font-mono">{project.id}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setModal("edit")}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.06] hover:text-white"
                  >
                    <Icon name="edit" size={14} />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => setModal("archive")}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.06] hover:text-white"
                  >
                    <Icon
                      name={project.archivedAt ? "restore" : "archive"}
                      size={14}
                    />

                    {project.archivedAt ? "Restore" : "Archive"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setModal("delete")}
                    className="inline-flex items-center gap-2 rounded-xl border border-red-500/15 bg-red-500/[0.04] px-3.5 py-2.5 text-xs font-medium text-red-300 transition hover:bg-red-500/10"
                  >
                    <Icon name="trash" size={14} />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </section>

          {}
          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.05] px-4 py-3 text-xs text-red-300"
            >
              <Icon name="alert" size={15} className="mt-0.5 shrink-0" />

              <span>{error}</span>

              <button
                type="button"
                onClick={() => setError("")}
                className="ml-auto text-red-400/60 transition hover:text-red-300"
                aria-label="Dismiss error"
              >
                <Icon name="x" size={14} />
              </button>
            </div>
          )}

          {}
          <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
            {[
              {
                label: "Findings",
                value: counts.total,
                icon: "shield",
                valueClass: "text-white",
              },
              {
                label: "Critical",
                value: counts.critical,
                icon: "alert",
                valueClass: "text-red-300",
              },
              {
                label: "High",
                value: counts.high,
                icon: "alert",
                valueClass: "text-orange-300",
              },
              {
                label: "Medium",
                value: counts.medium,
                icon: "alert",
                valueClass: "text-yellow-300",
              },
              {
                label: "Files",
                value: counts.files,
                icon: "file",
                valueClass: "text-purple-300",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-[#08090c]/80 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-600">
                    {item.label}
                  </span>

                  <Icon name={item.icon} size={14} className="text-zinc-700" />
                </div>

                <p className={`mt-3 text-2xl font-semibold ${item.valueClass}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </section>

          {}
          <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
            {}
            <section className="min-w-0 rounded-2xl border border-white/10 bg-[#08090c]/80">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Security Findings
                  </h2>

                  <p className="mt-1 text-[10px] text-zinc-600">
                    {sortedFindings.length} displayed
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/findings?projectId=${encodeURIComponent(projectId)}`,
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[10px] font-medium text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"
                >
                  View all
                  <Icon name="arrow" size={12} />
                </button>
              </div>

              {sortedFindings.length ? (
                <div className="divide-y divide-white/[0.07]">
                  {sortedFindings.map((finding, index) => {
                    const severity = normalizeSeverity(finding?.severity);

                    const styles =
                      severityStyles[severity] || severityStyles.INFO;

                    return (
                      <article
                        key={finding?.id || `${finding?.title}-${index}`}
                        className="group px-5 py-5 transition hover:bg-white/[0.015]"
                      >
                        <div className="flex gap-4">
                          <span
                            className={`mt-1 h-2 w-2 shrink-0 rounded-full ${styles.dot}`}
                          />

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h3 className="text-sm font-medium text-zinc-100">
                                  {finding?.title ||
                                    finding?.name ||
                                    "Security Finding"}
                                </h3>

                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <span
                                    className={`rounded-md border px-2 py-1 text-[9px] font-semibold tracking-wide ${styles.badge}`}
                                  >
                                    {severityLabel(severity)}
                                  </span>

                                  {finding?.category && (
                                    <span className="text-[9px] uppercase tracking-[0.12em] text-zinc-600">
                                      {finding.category}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {finding?.line && (
                                <span className="font-mono text-[10px] text-zinc-700">
                                  L{finding.line}
                                </span>
                              )}
                            </div>

                            {finding?.description && (
                              <FormattedText
                                value={finding.description}
                                className="mt-3 max-w-3xl text-xs leading-5 text-zinc-500"
                              />
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="flex min-h-[330px] flex-col items-center justify-center px-6 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-500/15 bg-emerald-500/[0.04]">
                    <Icon name="check" size={21} className="text-emerald-300" />
                  </div>

                  <h3 className="mt-4 text-sm font-medium text-zinc-300">
                    No findings
                  </h3>

                  <p className="mt-1 max-w-xs text-xs leading-5 text-zinc-600">
                    No security findings are currently associated with this
                    project.
                  </p>
                </div>
              )}
            </section>

            {}
            <section className="flex min-h-[500px] min-w-0 flex-col rounded-2xl border border-white/10 bg-[#08090c]/80">
              <div className="border-b border-white/10 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Project Files
                    </h2>

                    <p className="mt-1 text-[10px] text-zinc-600">
                      {files.length} files
                    </p>
                  </div>

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => uploadInputRef.current?.click()}
                      disabled={uploading || Boolean(project.archivedAt)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/20 bg-purple-500/10 px-2.5 py-2 text-[10px] font-medium text-purple-200 transition hover:bg-purple-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Icon name="upload" size={12} />

                      {uploading ? "Uploading" : "Upload"}
                    </button>

                    <button
                      type="button"
                      onClick={() => loadProject(true)}
                      disabled={refreshing}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-zinc-500 transition hover:bg-white/[0.06] hover:text-white disabled:opacity-40"
                      aria-label="Refresh project"
                    >
                      <Icon
                        name="refresh"
                        size={13}
                        className={refreshing ? "animate-spin" : ""}
                      />
                    </button>
                  </div>
                </div>

                <div className="relative mt-4">
                  <Icon
                    name="search"
                    size={13}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-700"
                  />

                  <input
                    value={fileSearch}
                    onChange={(event) => setFileSearch(event.target.value)}
                    placeholder="Search files..."
                    className="w-full rounded-lg border border-white/10 bg-black/30 py-2.5 pl-9 pr-3 text-xs text-zinc-300 outline-none placeholder:text-zinc-700 focus:border-purple-400/30"
                  />
                </div>

                <input
                  ref={uploadInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  accept={allowedExtensions.join(",")}
                  onChange={handleUpload}
                  aria-label="Upload project files"
                />
              </div>

              <div className="flex-1 overflow-y-auto">
                {visibleFiles.length ? (
                  <div className="divide-y divide-white/[0.05]">
                    {visibleFiles.map((file) => {
                      const active =
                        String(selectedFile?.id || "") ===
                        String(file?.id || "");

                      return (
                        <button
                          key={file.id}
                          type="button"
                          onClick={() => loadSource(file)}
                          className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${
                            active
                              ? "bg-purple-500/[0.07]"
                              : "hover:bg-white/[0.025]"
                          }`}
                        >
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                              active
                                ? "border-purple-400/20 bg-purple-500/10 text-purple-300"
                                : "border-white/10 bg-white/[0.02] text-zinc-600"
                            }`}
                          >
                            <Icon name="file" size={14} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`truncate text-xs font-medium ${
                                active ? "text-purple-200" : "text-zinc-300"
                              }`}
                            >
                              {file.path || file.filename || "Unnamed file"}
                            </p>

                            <p className="mt-1 text-[9px] text-zinc-700">
                              {file.language || "Unknown"} ·{" "}
                              {formatBytes(file.size)}
                            </p>
                          </div>

                          {active && (
                            <span className="h-1.5 w-1.5 rounded-full bg-purple-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex min-h-[300px] items-center justify-center px-6 text-center">
                    <div>
                      <Icon
                        name="file"
                        size={22}
                        className="mx-auto text-zinc-700"
                      />

                      <p className="mt-3 text-xs text-zinc-500">
                        {files.length
                          ? "No matching files"
                          : "No project files"}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>

          {}
          {selectedFile && (
            <section
              ref={sourceViewerRef}
              className="mt-5 scroll-mt-24 overflow-hidden rounded-2xl border border-white/10 bg-[#07080a]/90"
            >
              <div className="flex flex-col gap-3 border-b border-white/10 bg-white/[0.015] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-purple-400/15 bg-purple-500/[0.06] text-purple-300">
                    <Icon name="code" size={14} />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-zinc-200">
                      {selectedFile.path || selectedFile.filename}
                    </p>

                    <p className="mt-0.5 text-[9px] uppercase tracking-[0.14em] text-zinc-700">
                      {selectedFile.language || "Source"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleAnalyzeSource}
                    disabled={!selectedFile || loadingSource || !source}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-purple-400/20 bg-purple-500/10 px-3 py-2 text-[10px] font-medium text-purple-200 transition hover:bg-purple-500/20 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Icon name="shield" size={12} />
                    Analyze Source
                  </button>

                  <button
                    type="button"
                    onClick={handleCopySource}
                    disabled={!source || loadingSource}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[10px] font-medium text-zinc-400 transition hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Icon name={copied ? "check" : "copy"} size={12} />

                    {copied ? "Copied" : "Copy"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setModal("delete-file")}
                    disabled={fileDeleting}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-500/15 bg-red-500/[0.04] px-3 py-2 text-[10px] font-medium text-red-300 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Icon name="trash" size={12} />
                    Delete
                  </button>
                </div>
              </div>

              <div className="relative min-h-[300px] max-h-[650px] overflow-auto bg-[#050608]">
                {loadingSource ? (
                  <div className="flex min-h-[300px] items-center justify-center">
                    <div className="flex items-center gap-3 text-xs text-zinc-600">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-purple-400/20 border-t-purple-400" />
                      Loading source...
                    </div>
                  </div>
                ) : sourceError ? (
                  <div className="flex min-h-[300px] flex-col items-center justify-center px-6 text-center">
                    <Icon name="alert" size={22} className="text-orange-300" />

                    <p className="mt-3 text-sm text-zinc-300">
                      Unable to load source
                    </p>

                    <p className="mt-1 max-w-md text-xs leading-5 text-zinc-600">
                      {sourceError}
                    </p>

                    <button
                      type="button"
                      onClick={() => loadSource(selectedFile)}
                      className="mt-4 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[10px] text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"
                    >
                      Retry
                    </button>
                  </div>
                ) : source ? (
                  <pre className="min-w-max p-5 font-mono text-[11px] leading-6 text-zinc-400">
                    {source.split("\n").map((line, index) => (
                      <div key={index} className="flex">
                        <span className="mr-6 w-10 select-none text-right text-zinc-800">
                          {index + 1}
                        </span>

                        <code className="whitespace-pre">{line || " "}</code>
                      </div>
                    ))}
                  </pre>
                ) : (
                  <div className="flex min-h-[300px] items-center justify-center text-xs text-zinc-700">
                    No source content available.
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </main>

      {}
      {modal === "delete-file" && selectedFile && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-file-title"
            className="w-full max-w-md rounded-2xl border border-red-500/15 bg-[#090a0d] shadow-2xl"
          >
            <div className="p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/[0.06] text-red-300">
                <Icon name="trash" size={18} />
              </div>

              <h2
                id="delete-file-title"
                className="mt-4 text-sm font-semibold text-white"
              >
                Delete uploaded file?
              </h2>

              <p className="mt-2 text-xs leading-5 text-zinc-500">
                This permanently removes the uploaded source file from this
                project.
              </p>

              <div className="mt-4 rounded-xl border border-white/10 bg-black/30 px-4 py-3">
                <p className="truncate font-mono text-xs font-medium text-zinc-300">
                  {selectedFile.path || selectedFile.filename || "Unnamed file"}
                </p>

                <p className="mt-1 text-[9px] text-zinc-700">
                  {selectedFile.language || "Unknown"} ·{" "}
                  {formatBytes(selectedFile.size)}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-white/10 px-5 py-4">
              <button
                type="button"
                onClick={() => setModal(null)}
                disabled={fileDeleting}
                className="rounded-lg border border-white/10 px-4 py-2.5 text-xs text-zinc-400 transition hover:bg-white/[0.04] hover:text-white disabled:opacity-40"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteFile}
                disabled={fileDeleting}
                className="rounded-lg border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-300 transition hover:bg-red-500/15 disabled:opacity-40"
              >
                {fileDeleting ? "Deleting..." : "Delete file"}
              </button>
            </div>
          </div>
        </div>
      )}

      {}
      {modal === "edit" && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-project-title"
            className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#090a0d] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <h2
                  id="edit-project-title"
                  className="text-sm font-semibold text-white"
                >
                  Edit Project
                </h2>

                <p className="mt-1 text-[10px] text-zinc-600">
                  Update project details
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModal(null)}
                className="text-zinc-600 transition hover:text-white"
                aria-label="Close"
              >
                <Icon name="x" size={17} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <label
                  htmlFor="edit-project-name"
                  className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500"
                >
                  Name
                </label>

                <input
                  id="edit-project-name"
                  value={editName}
                  onChange={(event) => setEditName(event.target.value)}
                  maxLength={100}
                  className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none focus:border-purple-400/30"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-project-description"
                  className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500"
                >
                  Description
                </label>

                <textarea
                  id="edit-project-description"
                  value={editDescription}
                  onChange={(event) => setEditDescription(event.target.value)}
                  maxLength={1000}
                  rows={4}
                  className="w-full resize-none rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm leading-6 text-white outline-none focus:border-purple-400/30"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-white/10 px-5 py-4">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg border border-white/10 px-4 py-2.5 text-xs text-zinc-400 transition hover:bg-white/[0.04] hover:text-white"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSaveProject}
                disabled={saving || !editName.trim()}
                className="rounded-lg border border-purple-400/25 bg-purple-500/15 px-4 py-2.5 text-xs font-medium text-purple-100 transition hover:bg-purple-500/25 disabled:opacity-40"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {}
      {modal === "archive" && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="archive-project-title"
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#090a0d] shadow-2xl"
          >
            <div className="p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-yellow-500/20 bg-yellow-500/[0.06] text-yellow-300">
                <Icon
                  name={project.archivedAt ? "restore" : "archive"}
                  size={18}
                />
              </div>

              <h2
                id="archive-project-title"
                className="mt-4 text-sm font-semibold text-white"
              >
                {project.archivedAt ? "Restore project?" : "Archive project?"}
              </h2>

              <p className="mt-2 text-xs leading-5 text-zinc-500">
                {project.archivedAt
                  ? "This will make the project active again."
                  : "The project will be hidden from active project lists. Its data will remain available."}
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-white/10 px-5 py-4">
              <button
                type="button"
                onClick={() => setModal(null)}
                disabled={actionLoading}
                className="rounded-lg border border-white/10 px-4 py-2.5 text-xs text-zinc-400 hover:bg-white/[0.04] disabled:opacity-40"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleArchive}
                disabled={actionLoading}
                className="rounded-lg border border-yellow-400/20 bg-yellow-500/10 px-4 py-2.5 text-xs font-medium text-yellow-200 hover:bg-yellow-500/15 disabled:opacity-40"
              >
                {actionLoading
                  ? "Working..."
                  : project.archivedAt
                    ? "Restore"
                    : "Archive"}
              </button>
            </div>
          </div>
        </div>
      )}

      {}
      {modal === "delete" && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-project-title"
            className="w-full max-w-md rounded-2xl border border-red-500/15 bg-[#090a0d] shadow-2xl"
          >
            <div className="p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/[0.06] text-red-300">
                <Icon name="trash" size={18} />
              </div>

              <h2
                id="delete-project-title"
                className="mt-4 text-sm font-semibold text-white"
              >
                Delete project?
              </h2>

              <p className="mt-2 text-xs leading-5 text-zinc-500">
                This permanently deletes the project and its associated files
                and findings.
              </p>

              <div className="mt-4 rounded-xl border border-white/10 bg-black/30 px-4 py-3">
                <p className="truncate text-xs font-medium text-zinc-300">
                  {project.name}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-white/10 px-5 py-4">
              <button
                type="button"
                onClick={() => setModal(null)}
                disabled={actionLoading}
                className="rounded-lg border border-white/10 px-4 py-2.5 text-xs text-zinc-400 hover:bg-white/[0.04] disabled:opacity-40"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={actionLoading}
                className="rounded-lg border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-300 hover:bg-red-500/15 disabled:opacity-40"
              >
                {actionLoading ? "Deleting..." : "Delete permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
}
