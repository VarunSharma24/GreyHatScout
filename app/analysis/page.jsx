"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";

import Sidebar from "@/component/layout/Sidebar";
import Topbar from "@/component/layout/Topbar";
import Background from "@/component/Background";
import FormattedText from "@/component/FormattedText";
import { generateFallbackImpact } from "@/lib/findingImpact";
import { focusAndScrollToError } from "@/lib/errorNavigation.mjs";
import {
  MAX_SOURCE_LENGTH,
  MAX_SOURCE_TOKENS,
  SUPPORTED_SOURCE_EXTENSIONS,
  estimateSourceTokens,
  extractProjectFileSource,
  readSourceFile,
  validateSource,
} from "@/lib/sourceInput.mjs";

const MAX_UPLOAD_FILE_SIZE = 500 * 1024;
const MAX_UPLOAD_FILES = 50;
const MAX_UPLOAD_TOTAL_SIZE = 5 * 1024 * 1024;

const ALLOWED_EXTENSIONS = SUPPORTED_SOURCE_EXTENSIONS;

const severityOrder = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
  INFO: 4,
};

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
    case "shield":
      return (
        <svg {...common}>
          <path d="M12 3 5 6v5c0 4.8 2.9 8.8 7 10 4.1-1.2 7-5.2 7-10V6l-7-3Z" />
          <path d="m9 12 2 2 4-4" />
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

    case "file":
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
          <path d="M14 2v6h6" />
          <path d="M8 13h8" />
          <path d="M8 17h6" />
        </svg>
      );

    case "folder":
      return (
        <svg {...common}>
          <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
        </svg>
      );

    case "play":
      return (
        <svg {...common}>
          <path d="m8 5 11 7-11 7V5Z" />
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

    case "code":
      return (
        <svg {...common}>
          <path d="m8 9-4 3 4 3" />
          <path d="m16 9 4 3-4 3" />
          <path d="m14 5-4 14" />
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

    case "check":
      return (
        <svg {...common}>
          <path d="m5 12 4 4L19 6" />
        </svg>
      );

    case "arrow":
      return (
        <svg {...common}>
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </svg>
      );

    default:
      return null;
  }
}

function normalizeCategory(value) {
  const category = String(value || "")
    .trim()
    .toLowerCase();

  if (
    category.includes("sql") ||
    category.includes("injection") ||
    category === "sqli"
  ) {
    return "injection";
  }

  if (category.includes("xss") || category.includes("cross-site scripting")) {
    return "xss";
  }

  if (
    category.includes("auth") ||
    category.includes("access control") ||
    category.includes("authorization")
  ) {
    return "access";
  }

  if (
    category.includes("secret") ||
    category.includes("credential") ||
    category.includes("sensitive")
  ) {
    return "secrets";
  }

  if (category.includes("crypto") || category.includes("cryptograph")) {
    return "cryptography";
  }

  if (category.includes("validation") || category.includes("input")) {
    return "input";
  }

  return category || "security";
}

function normalizeSeverity(value) {
  const severity = String(value || "")
    .trim()
    .toUpperCase();

  if (severity === "CRITICAL") return "CRITICAL";
  if (severity === "HIGH") return "HIGH";
  if (severity === "MEDIUM") return "MEDIUM";
  if (severity === "LOW") return "LOW";

  return "INFO";
}

function severityClasses(severity) {
  switch (normalizeSeverity(severity)) {
    case "CRITICAL":
      return "border-red-400/25 bg-red-400/[0.06] text-red-300";

    case "HIGH":
      return "border-orange-400/25 bg-orange-400/[0.06] text-orange-300";

    case "MEDIUM":
      return "border-yellow-400/25 bg-yellow-400/[0.06] text-yellow-300";

    case "LOW":
      return "border-blue-400/25 bg-blue-400/[0.06] text-blue-300";

    default:
      return "border-zinc-500/25 bg-zinc-500/[0.06] text-zinc-300";
  }
}

function categoryClasses(category) {
  switch (normalizeCategory(category)) {
    case "injection":
      return "text-red-300";

    case "xss":
      return "text-orange-300";

    case "access":
      return "text-purple-300";

    case "secrets":
      return "text-yellow-300";

    case "cryptography":
      return "text-cyan-300";

    default:
      return "text-zinc-400";
  }
}

function categoryLabel(category) {
  return normalizeCategory(category)
    .split(/[-_\s]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function normalizePath(value) {
  return String(value || "")
    .replaceAll("\\", "/")
    .replace(/^\.\/+/, "")
    .replace(/^\/+/, "")
    .trim();
}

function isAllowedFile(file) {
  const name = String(file?.name || "").toLowerCase();

  return ALLOWED_EXTENSIONS.some((extension) => name.endsWith(extension));
}

function formatBytes(bytes) {
  const value = Number(bytes);

  if (!Number.isFinite(value) || value <= 0) {
    return "0 B";
  }

  if (value < 1024) {
    return `${Math.round(value)} B`;
  }

  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }

  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

function formatCount(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "0";
  }

  return String(Math.max(0, Math.trunc(number)));
}

function extractFiles(payload) {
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

function extractUploadedFiles(payload) {
  if (Array.isArray(payload?.files)) {
    return payload.files;
  }

  if (payload?.file) {
    return [payload.file];
  }

  if (Array.isArray(payload?.data?.files)) {
    return payload.data.files;
  }

  if (payload?.data?.file) {
    return [payload.data.file];
  }

  return [];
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

function sortFiles(files) {
  return [...files].sort((a, b) =>
    String(a?.path || a?.filename || "").localeCompare(
      String(b?.path || b?.filename || ""),
      undefined,
      {
        numeric: true,
        sensitivity: "base",
      },
    ),
  );
}

async function readApiResponse(response, fallback) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    try {
      return await response.json();
    } catch {
      throw new Error(
        `The server returned invalid JSON (HTTP ${response.status}).`,
      );
    }
  }

  const text = await response.text();

  if (!response.ok) {
    console.error("[Analysis] Non-JSON API response:", {
      status: response.status,
      contentType,
      url: response.url,
      response: text.slice(0, 500),
    });

    throw new Error(`Request failed with HTTP ${response.status}.`);
  }

  if (text.trim()) {
    console.warn("[Analysis] Successful non-JSON response:", {
      status: response.status,
      contentType,
      url: response.url,
    });
  }

  return text;
}

function PageShell({ children }) {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#050608] text-white">
      <Background />

      <div className="relative">
        <Topbar />
        <Sidebar />
        {children}
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <PageShell>
      <main className="min-h-screen pl-0 pt-16 lg:pl-64">
        <div className="mx-auto flex min-h-[70vh] max-w-7xl items-center justify-center p-6">
          <div className="flex items-center gap-3 text-xs text-zinc-600">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-purple-400/20 border-t-purple-400" />
            Loading
          </div>
        </div>
      </main>
    </PageShell>
  );
}

function AnalysisWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const uploadInputRef = useRef(null);
  const localInputRef = useRef(null);
  const analysisResultsRef = useRef(null);
  const analysisErrorRef = useRef(null);
  const handledErrorNavigationRef = useRef(0);

  const projectsRequestRef = useRef(null);
  const filesRequestRef = useRef(null);
  const storedFileRequestRef = useRef(null);
  const analysisRequestRef = useRef(null);
  const analysisInFlightRef = useRef(false);
  const projectFilesLoadedForRef = useRef("");
  const autoLaunchAttemptedRef = useRef("");
  const autoAnalysisSubmittedRef = useRef("");
  const pendingAutoAnalysisRef = useRef(null);

  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState("");

  const [projectFiles, setProjectFiles] = useState([]);
  const [selectedFileId, setSelectedFileId] = useState("");

  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [loadingStoredFile, setLoadingStoredFile] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [autoAnalysisReadyKey, setAutoAnalysisReadyKey] = useState("");

  const [source, setSource] = useState("");
  const [filename, setFilename] = useState("");

  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [errorNavigationCount, setErrorNavigationCount] = useState(0);

  const requestedProjectId = searchParams.get("projectId") || "";
  const requestedFileId = searchParams.get("fileId") || "";

  const project = useMemo(
    () =>
      projects.find((item) => String(item?.id) === String(projectId)) || null,
    [projects, projectId],
  );

  const selectedFile = useMemo(
    () =>
      projectFiles.find(
        (file) => String(file?.id) === String(selectedFileId),
      ) || null,
    [projectFiles, selectedFileId],
  );

  const reportAnalysisError = useCallback((message) => {
    setError(message);
    setErrorNavigationCount((count) => count + 1);
  }, []);

  const summary = useMemo(() => {
    const raw = analysis?.summary || {};

    const findings = Array.isArray(analysis?.findings) ? analysis.findings : [];

    const derived = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      info: 0,
    };

    for (const finding of findings) {
      const severity = normalizeSeverity(finding?.severity).toLowerCase();

      if (severity in derived) {
        derived[severity] += 1;
      }
    }

    const hasRawCounts = ["critical", "high", "medium", "low", "info"].some(
      (key) => Number.isFinite(Number(raw[key])),
    );

    const counts = hasRawCounts
      ? {
          critical: Math.max(0, Number(raw.critical) || 0),
          high: Math.max(0, Number(raw.high) || 0),
          medium: Math.max(0, Number(raw.medium) || 0),
          low: Math.max(0, Number(raw.low) || 0),
          info: Math.max(0, Number(raw.info) || 0),
        }
      : derived;

    const calculatedTotal =
      counts.critical + counts.high + counts.medium + counts.low + counts.info;

    const rawTotal = Number(raw.total);

    const total =
      Number.isFinite(rawTotal) && rawTotal >= 0 ? rawTotal : calculatedTotal;

    return {
      total,
      ...counts,
    };
  }, [analysis]);

  const findings = useMemo(() => {
    const items = Array.isArray(analysis?.findings) ? analysis.findings : [];

    return [...items].sort(
      (a, b) =>
        (severityOrder[normalizeSeverity(a?.severity)] ?? 99) -
        (severityOrder[normalizeSeverity(b?.severity)] ?? 99),
    );
  }, [analysis]);

  const updateProjectUrl = useCallback(
    (nextProjectId) => {
      const currentId = searchParams.get("projectId") || "";

      if (String(currentId) === String(nextProjectId)) {
        return;
      }

      const params = new URLSearchParams(searchParams.toString());

      if (nextProjectId) {
        params.set("projectId", String(nextProjectId));
      } else {
        params.delete("projectId");
      }

      if (String(currentId) !== String(nextProjectId)) {
        params.delete("fileId");
      }

      const query = params.toString();

      router.replace(query ? `/analysis?${query}` : "/analysis", {
        scroll: false,
      });
    },
    [router, searchParams],
  );

  const loadProjects = useCallback(
    async (signal) => {
      projectsRequestRef.current?.abort();

      const controller = new AbortController();

      projectsRequestRef.current = controller;

      const forwardAbort = () => {
        controller.abort();
      };

      if (signal) {
        if (signal.aborted) {
          controller.abort();
        } else {
          signal.addEventListener("abort", forwardAbort, { once: true });
        }
      }

      setLoadingProjects(true);

      try {
        const response = await fetch("/api/projects", {
          method: "GET",
          cache: "no-store",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
          signal: controller.signal,
        });

        if (response.status === 401) {
          router.push("/login");
          return [];
        }

        const payload = await readApiResponse(
          response,
          "Unable to load projects.",
        );

        if (!response.ok) {
          throw new Error(getErrorMessage(payload, "Unable to load projects."));
        }

        const rawProjects = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.projects)
            ? payload.projects
            : Array.isArray(payload?.data)
              ? payload.data
              : [];

        const activeProjects = rawProjects.filter((item) => !item?.archivedAt);

        if (!controller.signal.aborted) {
          setProjects(activeProjects);
        }

        return activeProjects;
      } catch (err) {
        if (err?.name === "AbortError") {
          return [];
        }

        console.error("[Analysis] Project loading error:", err);

        if (!controller.signal.aborted) {
          setError(err?.message || "Unable to load projects.");
        }

        return [];
      } finally {
        if (!controller.signal.aborted) {
          setLoadingProjects(false);
        }

        if (signal) {
          signal.removeEventListener("abort", forwardAbort);
        }
      }
    },
    [router],
  );

  const loadProjectFiles = useCallback(
    async (targetProjectId, preferredFileId = "") => {
      if (!targetProjectId) {
        projectFilesLoadedForRef.current = "";
        setProjectFiles([]);
        setSelectedFileId("");
        return [];
      }

      filesRequestRef.current?.abort();
      projectFilesLoadedForRef.current = "";

      const controller = new AbortController();

      filesRequestRef.current = controller;

      setLoadingFiles(true);

      try {
        const url = `/api/projects/${encodeURIComponent(targetProjectId)}/files`;

        const response = await fetch(url, {
          method: "GET",
          cache: "no-store",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
          signal: controller.signal,
        });

        if (response.status === 401) {
          router.push("/login");
          return [];
        }

        const payload = await readApiResponse(
          response,
          "Unable to load project files.",
        );

        if (!response.ok) {
          throw new Error(
            getErrorMessage(payload, "Unable to load project files."),
          );
        }

        const files = sortFiles(extractFiles(payload));

        if (controller.signal.aborted) {
          return [];
        }

        projectFilesLoadedForRef.current = String(targetProjectId);
        setProjectFiles(files);

        setSelectedFileId((current) => {
          const preferred = String(preferredFileId || "");

          const currentValue = String(current || "");

          if (
            preferred &&
            files.some((file) => String(file?.id) === preferred)
          ) {
            return preferred;
          }

          if (
            currentValue &&
            files.some((file) => String(file?.id) === currentValue)
          ) {
            return currentValue;
          }

          return "";
        });

        return files;
      } catch (err) {
        if (err?.name === "AbortError") {
          return [];
        }

        projectFilesLoadedForRef.current = "";

        console.error("[Analysis] Project files loading error:", err);

        if (!controller.signal.aborted) {
          setProjectFiles([]);
          setSelectedFileId("");

          setError(err?.message || "Unable to load project files.");
        }

        return [];
      } finally {
        if (!controller.signal.aborted) {
          setLoadingFiles(false);
        }
      }
    },
    [router],
  );

  useEffect(() => {
    const controller = new AbortController();

    const scheduleLoad = () => {
      if (controller.signal.aborted) {
        return;
      }

      loadProjects(controller.signal).then((loadedProjects) => {
        if (controller.signal.aborted) {
          return;
        }

        const requestedProject = requestedProjectId
          ? loadedProjects.find(
              (item) => String(item?.id) === String(requestedProjectId),
            )
          : null;

        const nextProjectId =
          requestedProject?.id || loadedProjects[0]?.id || "";

        setProjectId(String(nextProjectId || ""));
      });
    };

    const task =
      typeof queueMicrotask === "function"
        ? queueMicrotask
        : (callback) => {
            Promise.resolve().then(callback);
          };

    task(scheduleLoad);

    return () => {
      controller.abort();
      projectsRequestRef.current?.abort();
    };
  }, [loadProjects, requestedProjectId]);

  useEffect(() => {
    if (!projectId) {
      return;
    }

    const currentUrlProjectId = searchParams.get("projectId") || "";

    if (String(currentUrlProjectId) !== String(projectId)) {
      updateProjectUrl(projectId);
    }
  }, [projectId, searchParams, updateProjectUrl]);

  useEffect(() => {
    const controller = new AbortController();

    const scheduleProjectLoad = () => {
      if (controller.signal.aborted) {
        return;
      }

      if (!projectId) {
        setProjectFiles([]);
        setSelectedFileId("");
        return;
      }

      setProjectFiles([]);
      setSelectedFileId("");
      setSource("");
      setFilename("");
      setAnalysis(null);
      setError("");
      setLoadingStoredFile(false);
      pendingAutoAnalysisRef.current = null;
      setAutoAnalysisReadyKey("");

      loadProjectFiles(
        projectId,
        String(projectId) === String(requestedProjectId) ? requestedFileId : "",
      );
    };

    const task =
      typeof queueMicrotask === "function"
        ? queueMicrotask
        : (callback) => {
            Promise.resolve().then(callback);
          };

    task(scheduleProjectLoad);

    return () => {
      controller.abort();
      filesRequestRef.current?.abort();
      storedFileRequestRef.current?.abort();
    };
  }, [projectId, loadProjectFiles, requestedFileId, requestedProjectId]);

  const handleProjectChange = useCallback(
    (event) => {
      const nextProjectId = event.target.value;

      storedFileRequestRef.current?.abort();

      setProjectId(nextProjectId);
      setSelectedFileId("");
      setSource("");
      setFilename("");
      setAnalysis(null);
      setLoadingStoredFile(false);
      pendingAutoAnalysisRef.current = null;
      setAutoAnalysisReadyKey("");
      setError("");

      updateProjectUrl(nextProjectId);
    },
    [updateProjectUrl],
  );

  const loadStoredFile = useCallback(
    async (file) => {
      if (!file?.id || !projectId) {
        return false;
      }

      storedFileRequestRef.current?.abort();

      const controller = new AbortController();

      storedFileRequestRef.current = controller;

      const encodedProjectId = encodeURIComponent(String(projectId));

      const encodedFileId = encodeURIComponent(String(file.id));

      const url = `/api/projects/${encodedProjectId}/files/${encodedFileId}`;

      setLoadingStoredFile(true);
      setSource("");
      setFilename("");
      setAnalysis(null);
      setError("");

      try {
        const response = await fetch(url, {
          method: "GET",
          cache: "no-store",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
          signal: controller.signal,
        });

        if (response.status === 401) {
          router.push("/login");
          return false;
        }

        const contentType = response.headers.get("content-type") || "";

        if (!contentType.toLowerCase().includes("application/json")) {
          const text = await response.text();

          console.error("[Analysis] Stored-file endpoint returned non-JSON:", {
            status: response.status,
            contentType,
            url,
            response: text.slice(0, 500),
          });

          throw new Error(
            `Stored file request returned HTTP ${response.status}.`,
          );
        }

        let payload;

        try {
          payload = await response.json();
        } catch {
          throw new Error(
            `Stored file endpoint returned invalid JSON (HTTP ${response.status}).`,
          );
        }

        if (!response.ok) {
          throw new Error(
            getErrorMessage(
              payload,
              `Unable to load ${file.filename || "file"}.`,
            ),
          );
        }

        const storedFile =
          payload?.file || payload?.data?.file || payload?.data || payload;

        if (
          !storedFile ||
          typeof storedFile !== "object" ||
          Array.isArray(storedFile)
        ) {
          throw new Error("The stored-file API returned an invalid response.");
        }

        const loadedSource = extractProjectFileSource(
          storedFile,
          projectId,
          file.id,
        );

        if (controller.signal.aborted) {
          return false;
        }

        const resolvedFileId = storedFile.id;

        const resolvedFilename =
          storedFile?.filename || file.filename || file.path || "source.txt";

        setSource(loadedSource);
        setFilename(String(resolvedFilename));
        setSelectedFileId(String(resolvedFileId));
        setAnalysis(null);
        setError("");

        return {
          projectId: String(storedFile.projectId),
          fileId: String(resolvedFileId),
          filename: String(resolvedFilename),
          source: loadedSource,
        };
      } catch (err) {
        if (err?.name === "AbortError") {
          return false;
        }

        console.error("[Analysis] Stored file loading error:", err);

        if (!controller.signal.aborted) {
          setError(err?.message || "Unable to load the selected file.");
        }

        return false;
      } finally {
        if (!controller.signal.aborted) {
          setLoadingStoredFile(false);
        }
      }
    },
    [projectId, router],
  );

  const handleStoredFileChange = useCallback(
    async (event) => {
      const nextFileId = event.target.value;

      storedFileRequestRef.current?.abort();

      if (!nextFileId) {
        setSelectedFileId("");
        setSource("");
        setFilename("");
        setAnalysis(null);
        setLoadingStoredFile(false);
        pendingAutoAnalysisRef.current = null;
        setAutoAnalysisReadyKey("");
        setError("");
        return;
      }

      const file = projectFiles.find(
        (item) => String(item?.id) === String(nextFileId),
      );

      if (!file) {
        setSelectedFileId("");
        setSource("");
        setFilename("");
        setAnalysis(null);
        setLoadingStoredFile(false);
        pendingAutoAnalysisRef.current = null;
        setAutoAnalysisReadyKey("");

        setError("Selected project file was not found.");

        return;
      }

      setSelectedFileId(String(file.id));
      setError("");

      await loadStoredFile(file);
    },
    [loadStoredFile, projectFiles],
  );

  const handleRefreshFiles = useCallback(async () => {
    if (!projectId) {
      return;
    }

    setError("");

    await loadProjectFiles(projectId, selectedFileId);
  }, [loadProjectFiles, projectId, selectedFileId]);

  const handleProjectUpload = useCallback(
    async (event) => {
      const input = event.target;

      const files = Array.from(input.files || []);

      if (!files.length || !projectId) {
        input.value = "";
        return;
      }

      setError("");
      setUploadingFile(true);

      try {
        if (files.length > MAX_UPLOAD_FILES) {
          throw new Error(
            `You can upload up to ${MAX_UPLOAD_FILES} files at once.`,
          );
        }

        const invalidType = files.find((file) => !isAllowedFile(file));

        if (invalidType) {
          throw new Error(
            `"${invalidType.name}" is not a supported source file.`,
          );
        }

        const oversized = files.find(
          (file) => file.size > MAX_UPLOAD_FILE_SIZE,
        );

        if (oversized) {
          throw new Error(
            `"${oversized.name}" exceeds the ${formatBytes(MAX_UPLOAD_FILE_SIZE)} upload limit.`,
          );
        }

        const totalSize = files.reduce((total, file) => total + file.size, 0);

        if (totalSize > MAX_UPLOAD_TOTAL_SIZE) {
          throw new Error(
            `The selected files exceed the ${formatBytes(
              MAX_UPLOAD_TOTAL_SIZE,
            )} total upload limit.`,
          );
        }

        const fileSources = new Map();

        for (const file of files) {
          fileSources.set(file, await readSourceFile(file));
        }

        const formData = new FormData();

        for (const file of files) {
          formData.append("files", file);
        }

        formData.append(
          "paths",
          JSON.stringify(
            files.map((file) =>
              normalizePath(file.webkitRelativePath || file.name),
            ),
          ),
        );

        const response = await fetch(
          `/api/projects/${encodeURIComponent(projectId)}/files`,
          {
            method: "POST",
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
            body: formData,
          },
        );

        if (response.status === 401) {
          router.push("/login");
          return;
        }

        const payload = await readApiResponse(
          response,
          "Unable to upload project files.",
        );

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
            details ||
              getErrorMessage(payload, "Unable to upload project files."),
          );
        }

        const uploadedFiles = extractUploadedFiles(payload);
        const rejected = Array.isArray(payload?.rejected)
          ? payload.rejected
          : [];

        const refreshedFiles = await loadProjectFiles(projectId);

        const uploadedPaths = new Set(
          files.map((file) =>
            normalizePath(file.webkitRelativePath || file.name),
          ),
        );

        let matchingFile = refreshedFiles.find((file) =>
          uploadedPaths.has(normalizePath(file?.path || file?.filename)),
        );

        if (!matchingFile && uploadedFiles.length) {
          const uploadedId = uploadedFiles[0]?.id;

          matchingFile = refreshedFiles.find(
            (file) => String(file?.id) === String(uploadedId),
          );
        }

        if (matchingFile?.id) {
          await loadStoredFile(matchingFile);
        } else if (files.length === 1) {
          const file = files[0];
          const text = fileSources.get(file);

          setSource(text);
          setFilename(file.name);
          setSelectedFileId("");
          setAnalysis(null);
        }

        setProjectFiles(sortFiles(refreshedFiles));

        if (rejected.length) {
          const summary = rejected
            .map(
              (item) =>
                `${item.filename || "File"}: ${item.reason || "Upload rejected."}`,
            )
            .join(" ");
          setError(
            `${rejected.length} file${rejected.length === 1 ? " was" : "s were"} rejected. ${summary}`,
          );
        }
      } catch (err) {
        if (err?.name !== "AbortError") {
          console.error("[Analysis] Project file upload error:", err);

          setError(err?.message || "Unable to upload the selected files.");
        }
      } finally {
        setUploadingFile(false);
        input.value = "";
      }
    },
    [loadProjectFiles, loadStoredFile, projectId, router],
  );

  const handleLocalImport = useCallback(async (event) => {
    const input = event.target;

    const file = input.files?.[0];

    if (!file) {
      return;
    }

    setError("");

    try {
      if (!isAllowedFile(file)) {
        throw new Error(`"${file.name}" is not a supported source file.`);
      }

      if (file.size > MAX_UPLOAD_FILE_SIZE) {
        throw new Error(
          `"${file.name}" exceeds the ${formatBytes(MAX_UPLOAD_FILE_SIZE)} import limit.`,
        );
      }

      const text = await readSourceFile(file);

      storedFileRequestRef.current?.abort();

      setSource(text);
      setFilename(file.name);
      setSelectedFileId("");
      setAnalysis(null);
    } catch (err) {
      console.error("[Analysis] Local file import error:", err);

      setError(err?.message || "Unable to import the selected file.");
    } finally {
      input.value = "";
    }
  }, []);

  const handleClear = useCallback(() => {
    storedFileRequestRef.current?.abort();
    analysisRequestRef.current?.abort();

    setSource("");
    setFilename("");
    setAnalysis(null);
    setSelectedFileId("");
    setLoadingStoredFile(false);
    pendingAutoAnalysisRef.current = null;
    setAutoAnalysisReadyKey("");
    setError("");
  }, []);

  const handleSourceChange = useCallback((event) => {
    const nextSource = event.target.value;

    if (nextSource.length > MAX_SOURCE_LENGTH) {
      setError(
        `Input rejected. Source is limited to ${formatCount(MAX_SOURCE_LENGTH)} characters per analysis.`,
      );
      return;
    }

    setSource(nextSource);
    setError("");
  }, []);

  const handleSourcePaste = useCallback(
    (event) => {
      const pastedText = event.clipboardData.getData("text");
      const textarea = event.currentTarget;
      const nextSource =
        source.slice(0, textarea.selectionStart) +
        pastedText +
        source.slice(textarea.selectionEnd);

      if (nextSource.length > MAX_SOURCE_LENGTH) {
        event.preventDefault();
        setError(
          `Paste rejected. Source is limited to ${formatCount(MAX_SOURCE_LENGTH)} characters per analysis.`,
        );
      }
    },
    [source],
  );

  const handleAnalyze = useCallback(
    async (options = {}) => {
      if (analysisInFlightRef.current) {
        return;
      }

      const analysisProjectId = String(options.projectId ?? projectId);
      const hasSourceOverride = typeof options.source === "string";
      const selectedSource = hasSourceOverride ? options.source : source;
      const selectedFilename =
        typeof options.filename === "string" ? options.filename : filename;

      if (!analysisProjectId) {
        reportAnalysisError("Select a project before starting analysis.");
        return;
      }

      const trimmedSource = selectedSource.trim();

      if (!trimmedSource) {
        reportAnalysisError("Add source code before starting analysis.");
        return;
      }

      if (selectedSource.length > MAX_SOURCE_LENGTH) {
        reportAnalysisError(
          `Source code exceeds the ${formatCount(MAX_SOURCE_LENGTH)}-character analysis limit and was not sent.`,
        );
        return;
      }

      try {
        validateSource(selectedSource);
      } catch (validationError) {
        reportAnalysisError(validationError.message);
        return;
      }

      analysisInFlightRef.current = true;

      const controller = new AbortController();

      analysisRequestRef.current = controller;

      setAnalyzing(true);
      setError("");
      setAnalysis(null);

      try {
        const requestBody = {
          projectId: analysisProjectId,
          source: selectedSource,
          filename: selectedFilename.trim() || "source.txt",
        };

        const response = await fetch("/api/analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
          body: JSON.stringify(requestBody),
        });

        if (response.status === 401) {
          router.push("/login");
          throw new Error(
            "Your session expired. Please sign in and try again.",
          );
        }

        const payload = await readApiResponse(
          response,
          "Analysis failed. Please try again.",
        );

        if (!response.ok) {
          throw new Error(
            getErrorMessage(payload, "Analysis failed. Please try again."),
          );
        }

        const result =
          payload?.data &&
          typeof payload.data === "object" &&
          !Array.isArray(payload.data)
            ? payload.data
            : payload;

        if (
          !result ||
          typeof result !== "object" ||
          Array.isArray(result) ||
          result.success !== true
        ) {
          throw new Error(
            getErrorMessage(
              result,
              "The analysis service returned an invalid response.",
            ),
          );
        }

        setAnalysis(result);

        requestAnimationFrame(() => {
          analysisResultsRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        });
      } catch (err) {
        if (err?.name === "AbortError") {
          return;
        }

        console.error("[Analysis] Source analysis error:", err);

        if (!controller.signal.aborted) {
          reportAnalysisError(
            err?.message || "Analysis failed. Please try again.",
          );
        }
      } finally {
        analysisInFlightRef.current = false;
        setAnalyzing(false);
      }
    },
    [filename, projectId, reportAnalysisError, router, source],
  );

  useEffect(() => {
    if (
      !requestedProjectId ||
      !requestedFileId ||
      String(projectId) !== String(requestedProjectId) ||
      loadingProjects ||
      loadingFiles ||
      String(projectFilesLoadedForRef.current) !== String(projectId)
    ) {
      return;
    }

    const launchKey = `${requestedProjectId}:${requestedFileId}`;

    if (autoLaunchAttemptedRef.current === launchKey) {
      return;
    }

    autoLaunchAttemptedRef.current = launchKey;
    autoAnalysisSubmittedRef.current = "";
    pendingAutoAnalysisRef.current = null;

    const file = projectFiles.find(
      (item) => String(item?.id) === String(requestedFileId),
    );

    if (!file) {
      queueMicrotask(() => {
        setError("The requested file could not be found in this project.");
      });
      return;
    }

    queueMicrotask(() => {
      loadStoredFile(file).then((storedFile) => {
        if (!storedFile) {
          return;
        }

        pendingAutoAnalysisRef.current = storedFile;
        setAutoAnalysisReadyKey(launchKey);
      });
    });
  }, [
    loadStoredFile,
    loadingFiles,
    loadingProjects,
    projectFiles,
    projectId,
    requestedFileId,
    requestedProjectId,
  ]);

  useEffect(() => {
    const pending = pendingAutoAnalysisRef.current;

    if (
      !pending ||
      !autoAnalysisReadyKey ||
      autoAnalysisReadyKey !== `${pending.projectId}:${pending.fileId}` ||
      String(projectId) !== String(pending.projectId) ||
      String(selectedFileId) !== String(pending.fileId) ||
      filename !== pending.filename ||
      source !== pending.source ||
      loadingStoredFile
    ) {
      return;
    }

    if (autoAnalysisSubmittedRef.current === autoAnalysisReadyKey) {
      return;
    }

    autoAnalysisSubmittedRef.current = autoAnalysisReadyKey;
    pendingAutoAnalysisRef.current = null;
    setAutoAnalysisReadyKey("");

    handleAnalyze({
      projectId: pending.projectId,
      source: pending.source,
      filename: pending.filename,
    });
  }, [
    autoAnalysisReadyKey,
    filename,
    handleAnalyze,
    loadingStoredFile,
    projectId,
    selectedFileId,
    source,
  ]);

  useEffect(() => {
    return () => {
      projectsRequestRef.current?.abort();
      filesRequestRef.current?.abort();
      storedFileRequestRef.current?.abort();
      analysisRequestRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!error || errorNavigationCount <= handledErrorNavigationRef.current) {
      return;
    }

    handledErrorNavigationRef.current = errorNavigationCount;

    const frame = requestAnimationFrame(() => {
      const target = analysisErrorRef.current;
      if (!target) return;

      const reduceMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      focusAndScrollToError(target, {
        reducedMotion: reduceMotion,
        block: "center",
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [error, errorNavigationCount]);

  if (loadingProjects) {
    return <LoadingState />;
  }

  if (!projects.length) {
    return (
      <PageShell>
        <main className="min-h-screen pl-0 pt-16 lg:pl-64">
          <div className="mx-auto flex min-h-[70vh] max-w-7xl items-center justify-center p-6">
            <div className="text-center">
              <Icon name="folder" size={28} className="mx-auto text-zinc-700" />

              <h1 className="mt-5 text-lg font-semibold text-white">
                No active projects
              </h1>

              <p className="mt-2 text-sm text-zinc-600">
                Create a project before running analysis.
              </p>

              <button
                type="button"
                onClick={() => router.push("/projects")}
                className="mt-5 inline-flex items-center gap-2 rounded-lg border border-purple-400/25 bg-purple-500/10 px-4 py-2.5 text-xs font-medium text-purple-200 transition hover:bg-purple-500/20 focus:outline-none focus:ring-2 focus:ring-purple-400/30"
              >
                Open Projects
                <Icon name="arrow" size={14} />
              </button>
            </div>
          </div>
        </main>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <main className="min-h-screen pl-0 pt-16 lg:pl-64">
        <div className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6 lg:px-8">
          <header className="mb-6 flex flex-col gap-4 border-b border-white/[0.07] pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-purple-400 shadow-[0_0_10px_rgba(168,85,247,0.8)]" />

                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-purple-300">
                  Analysis
                </span>
              </div>

              <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Analyze Source
              </h1>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  router.push(
                    projectId
                      ? `/findings?projectId=${encodeURIComponent(projectId)}`
                      : "/findings",
                  )
                }
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.025] px-3.5 py-2.5 text-xs font-medium text-zinc-400 transition hover:border-white/15 hover:bg-white/[0.05] hover:text-white"
              >
                <Icon name="shield" size={14} />
                Findings
              </button>

              <button
                type="button"
                onClick={() => router.push("/projects")}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.025] px-3.5 py-2.5 text-xs font-medium text-zinc-400 transition hover:border-white/15 hover:bg-white/[0.05] hover:text-white"
              >
                <Icon name="folder" size={14} />
                Projects
              </button>
            </div>
          </header>

          <div className="space-y-5">
            <section className="rounded-xl border border-white/[0.08] bg-[#0a0b0e]/90 p-3 shadow-2xl shadow-black/20">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-purple-400/10 bg-purple-500/[0.06] sm:flex">
                    <Icon name="folder" size={16} className="text-purple-300" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <label htmlFor="analysis-project" className="sr-only">
                      Project
                    </label>

                    <select
                      id="analysis-project"
                      value={projectId}
                      onChange={handleProjectChange}
                      disabled={analyzing || loadingStoredFile}
                      className="min-h-11 w-full min-w-0 rounded-lg border border-white/[0.08] bg-black/30 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-purple-400/40 focus:ring-1 focus:ring-purple-400/20 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {projects.map((item) => (
                        <option
                          key={item.id}
                          value={item.id}
                          className="bg-[#09090b]"
                        >
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:shrink-0">
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    disabled={!projectId || uploadingFile || analyzing}
                    className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-purple-400/20 bg-purple-500/10 px-3.5 py-2.5 text-xs font-medium text-purple-200 transition hover:border-purple-400/30 hover:bg-purple-500/15 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Icon name="upload" size={14} />
                    Upload
                  </button>

                  <button
                    type="button"
                    onClick={() => localInputRef.current?.click()}
                    disabled={analyzing || uploadingFile}
                    className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-white/[0.08] bg-white/[0.025] px-3.5 py-2.5 text-xs font-medium text-zinc-400 transition hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Icon name="file" size={14} />
                    Import
                  </button>
                </div>
              </div>

              <input
                ref={uploadInputRef}
                type="file"
                multiple
                className="hidden"
                accept={ALLOWED_EXTENSIONS.join(",")}
                onChange={handleProjectUpload}
                aria-label="Upload project source files"
              />

              <input
                ref={localInputRef}
                type="file"
                className="hidden"
                accept={ALLOWED_EXTENSIONS.join(",")}
                onChange={handleLocalImport}
                aria-label="Import local source file"
              />
            </section>

            <section className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#0a0b0e]/90 p-3 sm:flex-row sm:items-center">
              <div className="flex shrink-0 items-center gap-2 px-1">
                <Icon name="folder" size={14} className="text-zinc-600" />

                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                  Files
                </span>
              </div>

              <select
                value={selectedFileId}
                onChange={handleStoredFileChange}
                disabled={
                  analyzing ||
                  uploadingFile ||
                  loadingFiles ||
                  loadingStoredFile
                }
                aria-label="Select stored project file"
                className="min-h-11 w-full min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-black/30 px-3.5 py-2.5 text-xs text-zinc-300 outline-none transition focus:border-purple-400/40 focus:ring-1 focus:ring-purple-400/20 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                <option value="" className="bg-[#09090b]">
                  {loadingFiles
                    ? "Loading files..."
                    : projectFiles.length
                      ? "Select a stored file"
                      : "No stored files"}
                </option>

                {projectFiles.map((file) => (
                  <option
                    key={file.id}
                    value={file.id}
                    className="bg-[#09090b]"
                  >
                    {file.path || file.filename || "Unnamed file"}
                  </option>
                ))}
              </select>

              {selectedFile && (
                <div className="flex min-w-0 items-center gap-2 px-1">
                  <Icon
                    name="file"
                    size={14}
                    className="shrink-0 text-purple-300"
                  />

                  <span className="max-w-[220px] truncate text-xs text-zinc-400">
                    {selectedFile.filename || selectedFile.path}
                  </span>

                  <span className="shrink-0 text-[10px] text-zinc-700">
                    {formatBytes(selectedFile.size)}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={handleRefreshFiles}
                disabled={
                  !projectId || loadingFiles || uploadingFile || analyzing
                }
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.025] px-3 py-2.5 text-xs text-zinc-500 transition hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Refresh project files"
              >
                <Icon
                  name="refresh"
                  size={13}
                  className={loadingFiles ? "animate-spin" : ""}
                />
              </button>
            </section>

            {loadingStoredFile && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-purple-400/15 bg-purple-500/[0.04] px-3.5 py-3 text-xs text-purple-200"
              >
                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-purple-200/20 border-t-purple-200" />
                Loading source from the selected project file...
              </div>
            )}

            <section className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#08090b] shadow-2xl shadow-black/20">
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] bg-white/[0.015] p-3">
                <div className="min-w-0 flex-1">
                  <label htmlFor="analysis-filename" className="sr-only">
                    Filename
                  </label>

                  <div className="w-full truncate bg-transparent px-2 py-1.5 text-xs font-medium text-zinc-300">
                    {filename || "source.txt"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={analyzing || (!source && !filename && !analysis)}
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.025] px-3 py-2 text-xs font-medium text-zinc-500 transition hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
                >
                  <Icon name="trash" size={14} />
                  Clear
                </button>
              </div>

              <div className="flex flex-col gap-1.5 border-b border-white/[0.07] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Icon name="code" size={13} className="text-purple-300" />

                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-600">
                    Source
                  </span>
                </div>

                <span
                  aria-live="polite"
                  aria-label={`${formatCount(source.length)} of ${formatCount(MAX_SOURCE_LENGTH)} source characters; approximately ${formatCount(estimateSourceTokens(source))} of ${formatCount(MAX_SOURCE_TOKENS)} estimated source tokens`}
                  className={`font-mono text-[9px] sm:text-[10px] ${
                    source.length >= MAX_SOURCE_LENGTH
                      ? "text-amber-300"
                      : "text-zinc-500"
                  }`}
                >
                  {formatCount(source.length)} /{" "}
                  {formatCount(MAX_SOURCE_LENGTH)} chars
                  <span className="px-1.5 text-zinc-700">·</span>~
                  {formatCount(estimateSourceTokens(source))} /{" "}
                  {formatCount(MAX_SOURCE_TOKENS)} estimated source tokens
                </span>
              </div>

              <label htmlFor="analysis-source" className="sr-only">
                Source code
              </label>

              <textarea
                id="analysis-source"
                value={source}
                onChange={handleSourceChange}
                onPaste={handleSourcePaste}
                spellCheck={false}
                disabled={analyzing || loadingStoredFile}
                className="min-h-[460px] w-full resize-y bg-[#060709] px-4 py-5 font-mono text-[12px] leading-6 text-zinc-300 outline-none placeholder:text-zinc-800 disabled:cursor-not-allowed disabled:opacity-70 sm:min-h-[560px] sm:px-6"
                placeholder={`Paste source code here...

Example:
const user = await getUser(req.query.id);
return db.query("SELECT * FROM users WHERE id = '" + user + "'");`}
              />

              <div className="border-t border-white/[0.07] bg-white/[0.012]">
                {error && (
                  <div
                    ref={analysisErrorRef}
                    role="alert"
                    tabIndex={-1}
                    className="scout-error-anchor mx-3 mt-3 flex items-start gap-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.04] px-3.5 py-3 text-xs leading-5 text-red-200 outline-none focus-visible:ring-1 focus-visible:ring-red-400/50 sm:mx-4"
                  >
                    <Icon name="alert" size={14} className="mt-0.5 shrink-0" />

                    <span>{error}</span>
                  </div>
                )}

                <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                  <div className="min-w-0 px-1 text-[10px] text-zinc-700">
                    <span className="truncate">
                      {project?.name || "No project"}
                    </span>

                    {filename && (
                      <>
                        <span className="mx-1.5">/</span>

                        <span>{filename}</span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleAnalyze}
                    disabled={
                      analyzing ||
                      loadingStoredFile ||
                      !projectId ||
                      !source.trim()
                    }
                    aria-busy={analyzing}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-purple-400/30 bg-purple-500/15 px-5 py-2.5 text-xs font-semibold text-purple-100 transition hover:border-purple-400/50 hover:bg-purple-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {analyzing ? (
                      <>
                        <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-purple-200/20 border-t-purple-200" />
                        Analyzing
                      </>
                    ) : (
                      <>
                        <Icon name="play" size={13} />
                        Analyze
                      </>
                    )}
                  </button>
                </div>

                {analyzing && (
                  <div
                    role="status"
                    className="flex items-center gap-2 border-t border-purple-500/10 bg-purple-500/[0.025] px-4 py-2.5 text-[10px] text-zinc-600"
                  >
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-purple-400" />
                    Analyzing source code
                  </div>
                )}
              </div>
            </section>

            {analysis && (
              <section
                ref={analysisResultsRef}
                aria-labelledby="analysis-results-heading"
                className="space-y-4 scroll-mt-24"
              >
                <div className="flex flex-col gap-3 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />

                      <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                        {findings.length
                          ? "Analysis complete"
                          : "Analysis complete · no findings"}
                      </span>
                    </div>

                    <h2
                      id="analysis-results-heading"
                      className="mt-2 text-xl font-semibold tracking-tight text-white"
                    >
                      Findings
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        projectId
                          ? `/findings?projectId=${encodeURIComponent(projectId)}`
                          : "/findings",
                      )
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.025] px-3.5 py-2.5 text-xs font-medium text-zinc-400 transition hover:bg-white/[0.05] hover:text-white"
                  >
                    View Findings
                    <Icon name="arrow" size={13} />
                  </button>
                </div>

                <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0b0e] sm:grid-cols-5">
                  {[
                    ["Total", summary.total, "text-white"],
                    ["Critical", summary.critical, "text-red-300"],
                    ["High", summary.high, "text-orange-300"],
                    ["Medium", summary.medium, "text-yellow-300"],
                    ["Low", summary.low, "text-blue-300"],
                  ].map(([label, value, color]) => (
                    <div
                      key={label}
                      className="border-b border-white/[0.07] px-4 py-3 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0"
                    >
                      <div className="flex items-center justify-between gap-3 sm:block">
                        <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-zinc-600">
                          {label}
                        </span>

                        <span className={`text-lg font-semibold ${color}`}>
                          {formatCount(value)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {findings.length ? (
                  <div className="space-y-3">
                    {findings.map((finding, index) => {
                      const severity = normalizeSeverity(finding?.severity);

                      const category =
                        finding?.category || finding?.type || "Security";

                      return (
                        <article
                          key={
                            finding?.id ||
                            `${finding?.title || "finding"}-${index}`
                          }
                          className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0b0e] transition hover:border-white/[0.12]"
                        >
                          <div className="flex flex-col gap-4 border-b border-white/[0.07] p-5 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                              <div className="mb-2.5 flex flex-wrap items-center gap-2">
                                <span
                                  className={`rounded-md border px-2 py-1 text-[9px] font-semibold tracking-[0.08em] ${severityClasses(
                                    severity,
                                  )}`}
                                >
                                  {severity}
                                </span>

                                <span
                                  className={`text-[10px] font-medium ${categoryClasses(category)}`}
                                >
                                  {categoryLabel(category)}
                                </span>
                              </div>

                              <h3 className="text-sm font-semibold text-white sm:text-base">
                                {finding?.title ||
                                  finding?.name ||
                                  "Security Finding"}
                              </h3>

                              {finding?.description && (
                                <FormattedText
                                  value={finding.description}
                                  className="mt-2 max-w-4xl text-xs leading-6 text-zinc-500"
                                />
                              )}
                            </div>

                            {finding?.line && (
                              <span className="shrink-0 font-mono text-[10px] text-zinc-700">
                                line {finding.line}
                              </span>
                            )}
                          </div>

                          <div className="grid lg:grid-cols-3">
                            <div className="border-b border-white/[0.07] p-5 lg:border-b-0 lg:border-r">
                              <div className="mb-3 flex items-center gap-2">
                                <Icon
                                  name="code"
                                  size={13}
                                  className="text-purple-300"
                                />

                                <h4 className="text-[9px] font-semibold uppercase tracking-[0.17em] text-zinc-600">
                                  Evidence
                                </h4>
                              </div>

                              <FormattedText
                                as="pre"
                                variant="evidence"
                                value={
                                  finding?.evidence ||
                                  finding?.code ||
                                  finding?.snippet ||
                                  ""
                                }
                                fallback="No evidence supplied."
                                className="max-h-64 overflow-auto rounded-lg border border-white/[0.06] bg-black/30 p-3 font-mono text-[10px] leading-5 text-zinc-400"
                              />
                            </div>

                            <div className="border-b border-white/[0.07] p-5 lg:border-b-0 lg:border-r">
                              <div className="mb-3 flex items-center gap-2">
                                <Icon
                                  name="alert"
                                  size={13}
                                  className="text-orange-300"
                                />

                                <h4 className="text-[9px] font-semibold uppercase tracking-[0.17em] text-zinc-600">
                                  Impact
                                </h4>
                              </div>

                              <p className="text-xs leading-6 text-zinc-500">
                                <FormattedText
                                  as="span"
                                  value={
                                    finding?.impact ||
                                    finding?.why ||
                                    finding?.explanation ||
                                    generateFallbackImpact(
                                      finding?.title,
                                      finding?.description,
                                      finding?.severity,
                                    )
                                  }
                                />
                              </p>
                            </div>

                            <div className="p-5">
                              <div className="mb-3 flex items-center gap-2">
                                <Icon
                                  name="check"
                                  size={13}
                                  className="text-emerald-300"
                                />

                                <h4 className="text-[9px] font-semibold uppercase tracking-[0.17em] text-zinc-600">
                                  Remediation
                                </h4>
                              </div>

                              <p className="text-xs leading-6 text-zinc-500">
                                <FormattedText
                                  as="span"
                                  value={
                                    finding?.recommendation ||
                                    finding?.fix ||
                                    finding?.remediation ||
                                    "No remediation guidance was provided."
                                  }
                                />
                              </p>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-500/15 bg-emerald-500/[0.025] px-6 py-10 text-center">
                    <Icon
                      name="check"
                      size={22}
                      className="mx-auto text-emerald-300"
                    />

                    <h3 className="mt-3 text-sm font-semibold text-emerald-200">
                      No findings identified
                    </h3>

                    <p className="mt-2 text-xs text-zinc-600">
                      The source was analyzed for security and code-quality
                      issues; no supported findings were identified.
                    </p>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </main>
    </PageShell>
  );
}

function AnalysisPageFallback() {
  return <LoadingState />;
}

export default function AnalysisPage() {
  return (
    <Suspense fallback={<AnalysisPageFallback />}>
      <AnalysisWorkspace />
    </Suspense>
  );
}
