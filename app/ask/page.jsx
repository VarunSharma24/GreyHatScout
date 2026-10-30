"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { formatAskScoutMarkdown } from "@/lib/formatText";
import { buildAskRequestPayload } from "@/lib/askAttachments.mjs";

import Sidebar from "@/component/layout/Sidebar";
import Topbar from "@/component/layout/Topbar";
import Background from "@/component/Background";

const STARTER_PROMPTS = [
  "What are the highest-risk findings?",
  "Explain my security posture.",
  "What should I fix first?",
  "Explain this security issue in simple terms.",
];

const THINKING_STAGES = [
  "Reading your request",
  "Loading security context",
  "Analyzing the workspace",
  "Preparing the response",
];

const MAX_MESSAGE_LENGTH = 12000;
const AI_REQUEST_TIMEOUT_MS = 35_000;

const MAX_FILES = 50;
const MAX_FILE_SIZE = 500 * 1024;
const MAX_TOTAL_SIZE = 5 * 1024 * 1024;

const TYPEWRITER_CHUNK_SIZE = 4;
const TYPEWRITER_INTERVAL = 24;

const SCROLL_THRESHOLD = 120;

const ALLOWED_EXTENSIONS = new Set([
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".mjs",
  ".cjs",
  ".json",
  ".html",
  ".css",
  ".scss",
  ".sass",
  ".less",
  ".md",
  ".mdx",
  ".txt",
  ".py",
  ".java",
  ".c",
  ".h",
  ".cpp",
  ".hpp",
  ".cs",
  ".go",
  ".rs",
  ".rb",
  ".php",
  ".swift",
  ".kt",
  ".kts",
  ".sql",
  ".sh",
  ".yaml",
  ".yml",
  ".xml",
  ".vue",
  ".svelte",
]);

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

function getProjectId(project) {
  if (!project) {
    return "";
  }

  return String(project.id || project.projectId || "");
}

function getProjectFileName(file) {
  return file?.filename || file?.path || "Project file";
}

function formatBytes(bytes) {
  const value = Number(bytes);

  if (!Number.isFinite(value) || value <= 0) {
    return "0 B";
  }

  if (value < 1024) {
    return `${value} B`;
  }

  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }

  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileExtension(name) {
  const value = typeof name === "string" ? name.trim().toLowerCase() : "";

  const lastDot = value.lastIndexOf(".");

  if (lastDot < 0 || lastDot === value.length - 1) {
    return "";
  }

  return value.slice(lastDot);
}

function isAllowedFile(file) {
  if (!file) {
    return false;
  }

  return ALLOWED_EXTENSIONS.has(getFileExtension(file.name));
}

function normalizeMessages(messages) {
  if (!Array.isArray(messages)) {
    return [];
  }

  return messages
    .filter(
      (message) =>
        message &&
        (message.role === "user" || message.role === "assistant") &&
        typeof message.content === "string",
    )
    .map((message, index) => ({
      ...message,
      __restoreIndex: index,
    }))
    .sort((a, b) => {
      const timeA = a?.createdAt ? new Date(a.createdAt).getTime() : 0;

      const timeB = b?.createdAt ? new Date(b.createdAt).getTime() : 0;

      const validA = Number.isFinite(timeA);
      const validB = Number.isFinite(timeB);

      if (validA && validB && timeA !== timeB) {
        return timeA - timeB;
      }

      if (a.role !== b.role) {
        return a.role === "user" ? -1 : 1;
      }

      return a.__restoreIndex - b.__restoreIndex;
    })
    .map(({ __restoreIndex, ...message }) => message);
}

function Icon({ name, size = 18, className = "" }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
    "aria-hidden": true,
  };

  switch (name) {
    case "send":
      return (
        <svg {...common}>
          <path d="M22 2 11 13" />
          <path d="m22 2-7 20-4-9-9-4Z" />
        </svg>
      );

    case "folder":
      return (
        <svg {...common}>
          <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5Z" />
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

    case "x":
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      );

    case "chevron":
      return (
        <svg {...common}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      );

    case "spark":
      return (
        <svg {...common}>
          <path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7Z" />
        </svg>
      );

    case "file":
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
          <path d="M14 2v6h6" />
        </svg>
      );

    case "close":
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      );

    case "copy":
      return (
        <svg {...common}>
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" />
        </svg>
      );

    case "check":
      return (
        <svg {...common}>
          <path d="m5 12 4 4L19 6" />
        </svg>
      );

    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
        </svg>
      );
  }
}

function CodeBlock({ children }) {
  const [copied, setCopied] = useState(false);

  const codeText = String(children || "").replace(/\n$/, "");

  const copyCode = async () => {
    if (!codeText) {
      return;
    }

    try {
      await navigator.clipboard.writeText(codeText);

      setCopied(true);

      window.setTimeout(() => {
        setCopied(false);
      }, 1500);
    } catch (error) {
      console.error("Code copy error:", error);
    }
  };

  return (
    <div
      className="
        my-3
        min-w-0
        max-w-full
        overflow-hidden
        rounded-xl
        border
        border-white/[0.08]
        bg-black/40
      "
    >
      <div
        className="
          flex
          h-8
          min-w-0
          items-center
          justify-between
          gap-2
          border-b
          border-white/[0.06]
          px-3
        "
      >
        <span className="min-w-0 truncate text-[9px] font-semibold uppercase tracking-[0.16em] text-white/25">
          Code
        </span>

        <button
          type="button"
          onClick={copyCode}
          className="
            flex
            shrink-0
            items-center
            gap-1.5
            rounded-md
            px-1.5
            py-1
            text-[9px]
            font-medium
            text-white/25
            transition
            hover:bg-white/[0.05]
            hover:text-white/60
          "
          aria-label="Copy code"
        >
          <Icon name={copied ? "check" : "copy"} size={11} />

          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      <pre
        className="
          m-0
          max-w-full
          overflow-x-auto
          p-4
          text-[12px]
          leading-6
          text-white/70
        "
      >
        <code className="font-mono whitespace-pre">{codeText}</code>
      </pre>
    </div>
  );
}

function MessageContent({ content }) {
  return (
    <div
      className="
        prose
        prose-invert
        min-w-0
        max-w-none
        overflow-hidden
        break-words
        text-sm
        leading-7
        [overflow-wrap:anywhere]
        prose-p:my-2
        prose-p:max-w-full
        prose-headings:max-w-full
        prose-headings:break-words
        prose-headings:text-white
        prose-strong:text-white
        prose-code:rounded
        prose-code:bg-white/[0.06]
        prose-code:px-1.5
        prose-code:py-0.5
        prose-code:text-violet-200
        prose-code:before:content-none
        prose-code:after:content-none
        prose-pre:m-0
        prose-pre:max-w-full
        prose-pre:overflow-x-auto
        prose-pre:bg-transparent
        prose-pre:p-0
        prose-li:max-w-full
        prose-li:break-words
        prose-li:text-white/65
        prose-a:break-all
        prose-a:text-violet-300
        prose-a:no-underline
        hover:prose-a:text-violet-200
        hover:prose-a:underline
      "
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p({ children }) {
            return (
              <p
                className="
                  max-w-full
                  break-words
                  [overflow-wrap:anywhere]
                  whitespace-pre-line
                "
              >
                {children}
              </p>
            );
          },

          h1({ children }) {
            return (
              <h1
                className="
                  max-w-full
                  break-words
                  text-xl
                  font-semibold
                "
              >
                {children}
              </h1>
            );
          },

          h2({ children }) {
            return (
              <h2
                className="
                  max-w-full
                  break-words
                  text-lg
                  font-semibold
                "
              >
                {children}
              </h2>
            );
          },

          h3({ children }) {
            return (
              <h3
                className="
                  max-w-full
                  break-words
                  text-base
                  font-semibold
                "
              >
                {children}
              </h3>
            );
          },

          li({ children }) {
            return (
              <li
                className="
                  max-w-full
                  break-words
                  [overflow-wrap:anywhere]
                "
              >
                {children}
              </li>
            );
          },

          pre({ children }) {
            let codeText = "";

            if (children && typeof children === "object" && children.props) {
              const childValue = children.props.children;

              if (typeof childValue === "string") {
                codeText = childValue;
              } else if (Array.isArray(childValue)) {
                codeText = childValue
                  .filter((value) => typeof value === "string")
                  .join("");
              }
            }

            return <CodeBlock>{codeText}</CodeBlock>;
          },

          code({ children, className }) {
            const isBlock =
              typeof className === "string" && className.includes("language-");

            if (isBlock) {
              return (
                <code
                  className={`
                    max-w-full
                    font-mono
                    ${className}
                  `}
                >
                  {children}
                </code>
              );
            }

            return (
              <code
                className="
                  break-words
                  font-mono
                  [overflow-wrap:anywhere]
                "
              >
                {children}
              </code>
            );
          },

          a({ children, href }) {
            if (!href) {
              return <>{children}</>;
            }

            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="
                  break-all
                  [overflow-wrap:anywhere]
                "
              >
                {children}
              </a>
            );
          },

          table({ children }) {
            return (
              <div
                className="
                  my-4
                  min-w-0
                  max-w-full
                  overflow-x-auto
                  rounded-xl
                  border
                  border-white/[0.08]
                "
              >
                <table
                  className="
                    w-full
                    min-w-[560px]
                    border-collapse
                    text-left
                    text-xs
                  "
                >
                  {children}
                </table>
              </div>
            );
          },

          th({ children }) {
            return (
              <th className="border-b border-white/[0.08] bg-white/[0.025] px-3 py-2 font-semibold text-white/65">
                {children}
              </th>
            );
          },

          td({ children }) {
            return (
              <td className="border-b border-white/[0.05] px-3 py-2 text-white/55">
                {children}
              </td>
            );
          },

          blockquote({ children }) {
            return (
              <blockquote
                className="
                  my-3
                  max-w-full
                  overflow-hidden
                  border-l-2
                  border-violet-400/25
                  pl-4
                  text-white/55
                "
              >
                {children}
              </blockquote>
            );
          },

          hr() {
            return <hr className="my-5 border-white/[0.07]" />;
          },
        }}
      >
        {formatAskScoutMarkdown(content)}
      </ReactMarkdown>
    </div>
  );
}

function ThinkingIndicator({ stage }) {
  return (
    <div className="flex min-w-0 items-center gap-3 text-xs text-white/35">
      <div className="flex shrink-0 items-center gap-1">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300" />

        <span
          className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300"
          style={{
            animationDelay: "120ms",
          }}
        />

        <span
          className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300"
          style={{
            animationDelay: "240ms",
          }}
        />
      </div>

      <span className="min-w-0 truncate">{stage}</span>
    </div>
  );
}

function EmptyState({ onPrompt }) {
  return (
    <section
      className="
        mx-auto
        flex
        min-h-[calc(100dvh-350px)]
        min-w-0
        max-w-3xl
        flex-col
        items-center
        justify-center
        px-4
        pb-8
        pt-10
        text-center
      "
    >
      <div className="relative">
        <div className="absolute -inset-8 rounded-full bg-violet-500/[0.04] blur-3xl" />

        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/15 bg-violet-400/[0.055] text-violet-200 shadow-[0_0_40px_rgba(139,92,246,0.08)]">
          <Icon name="spark" size={25} />
        </div>
      </div>

      <div className="mt-6 min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300/55">
          Security intelligence
        </p>

        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          Ask Scout anything.
        </h2>

        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/35">
          Investigate findings, understand risk, analyze project context, and
          get practical remediation guidance from one security workspace.
        </p>
      </div>

      <div className="mt-8 grid w-full max-w-2xl gap-2 sm:grid-cols-2">
        {STARTER_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onPrompt(prompt)}
            className="
              group
              flex
              min-h-[52px]
              min-w-0
              items-center
              justify-between
              gap-4
              rounded-xl
              border
              border-white/[0.07]
              bg-white/[0.018]
              px-4
              text-left
              text-xs
              text-white/45
              transition
              duration-200
              hover:border-violet-400/20
              hover:bg-violet-400/[0.045]
              hover:text-white/75
            "
          >
            <span className="min-w-0 break-words">{prompt}</span>

            <span className="shrink-0 text-white/15 transition group-hover:translate-x-0.5 group-hover:text-violet-300/70">
              →
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function ProjectContextPanel({
  selectedProject,
  projects,
  contextEnabled,
  setContextEnabled,
  setSelectedProject,
  loadingProjects,
  projectFiles,
  fileCount,
  files,
  attachmentError,
  onToggleProjectFile,
  onUploadFiles,
  onRemoveFile,
  onClose,
}) {
  const fileInputRef = useRef(null);
  const [filePickerOpen, setFilePickerOpen] = useState(false);

  const selectedProjectId = getProjectId(selectedProject);

  const totalSize = files.reduce(
    (sum, file) => sum + (Number(file?.size) || 0),
    0,
  );

  const openUploadPicker = () => {
    fileInputRef.current?.click();
  };

  return (
    <div
      className="
        absolute
        bottom-[calc(100%+8px)]
        left-0
        z-[80]
        w-[min(370px,calc(100vw-24px))]
        max-w-[calc(100vw-24px)]
        overflow-hidden
        rounded-2xl
        border
        border-white/10
        bg-[#0a0a0d]/[0.98]
        shadow-[0_24px_80px_rgba(0,0,0,0.58)]
        backdrop-blur-2xl
      "
    >
      <div className="flex min-w-0 items-center justify-between gap-3 border-b border-white/[0.07] px-3.5 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-violet-400/15 bg-violet-400/[0.06] text-violet-200">
            <Icon name="folder" size={15} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">
                Project context
              </p>

              {contextEnabled && (
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
              )}
            </div>

            <p className="mt-0.5 truncate text-xs text-white/65">
              {selectedProject?.name || "No project selected"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setContextEnabled((value) => !value)}
            className={`relative h-6 w-11 shrink-0 rounded-full border transition ${
              contextEnabled
                ? "border-violet-300/30 bg-violet-400/25"
                : "border-white/10 bg-white/[0.04]"
            }`}
            aria-pressed={contextEnabled}
            aria-label={
              contextEnabled
                ? "Disable project context"
                : "Enable project context"
            }
          >
            <span
              className={`absolute top-1 h-4 w-4 rounded-full transition ${
                contextEnabled ? "left-6 bg-violet-200" : "left-1 bg-white/35"
              }`}
            />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white/25 transition hover:bg-white/[0.05] hover:text-white/65"
            aria-label="Close project context"
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      </div>

      <div className="space-y-3 p-3">
        <div>
          <label
            htmlFor="ask-project-context"
            className="mb-1.5 block text-[9px] font-semibold uppercase tracking-[0.15em] text-white/30"
          >
            Project
          </label>

          <div className="relative min-w-0">
            <select
              id="ask-project-context"
              value={selectedProjectId}
              onChange={(event) => {
                const project =
                  projects.find(
                    (item) => getProjectId(item) === event.target.value,
                  ) || null;

                setSelectedProject(project);
              }}
              disabled={loadingProjects || !contextEnabled}
              className="
                w-full
                min-w-0
                appearance-none
                rounded-xl
                border
                border-white/[0.08]
                bg-black/30
                px-3
                py-2.5
                pr-9
                text-xs
                text-white/70
                outline-none
                transition
                focus:border-violet-400/25
                disabled:cursor-not-allowed
                disabled:opacity-45
              "
            >
              <option value="">
                {loadingProjects ? "Loading projects..." : "Select a project"}
              </option>

              {projects.map((project) => {
                const id = getProjectId(project);

                if (!id) {
                  return null;
                }

                return (
                  <option key={id} value={id}>
                    {project.name || "Untitled project"}
                  </option>
                );
              })}
            </select>

            <Icon
              name="chevron"
              size={14}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/25"
            />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-white/[0.06] bg-white/[0.018] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-white/25">
              Workspace files
            </p>

            <p className="mt-1 truncate text-xs text-white/45">
              {fileCount} project file
              {fileCount === 1 ? "" : "s"}
              {files.length > 0 ? ` · ${files.length} attached` : ""}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilePickerOpen((value) => !value)}
              disabled={!contextEnabled || !selectedProjectId}
              aria-expanded={filePickerOpen}
              aria-controls="ask-project-file-picker"
              className="
                inline-flex
                shrink-0
                items-center
                gap-2
                whitespace-nowrap
                rounded-lg
                border
                border-white/[0.08]
                bg-white/[0.03]
                px-3
                py-2
                text-[11px]
                font-medium
                text-white/50
                transition
                hover:border-violet-400/20
                hover:bg-violet-400/[0.05]
                hover:text-white/75
                disabled:cursor-not-allowed
                disabled:opacity-35
              "
            >
              <Icon name="folder" size={13} />
              Attach
            </button>

            <button
              type="button"
              onClick={openUploadPicker}
              disabled={!contextEnabled || !selectedProjectId}
              className="
                inline-flex
                shrink-0
                items-center
                gap-2
                whitespace-nowrap
                rounded-lg
                border
                border-white/[0.08]
                bg-white/[0.03]
                px-2.5
                py-2
                text-[11px]
                font-medium
                text-white/50
                transition
                hover:border-cyan-400/20
                hover:bg-cyan-400/[0.05]
                hover:text-white/75
                disabled:cursor-not-allowed
                disabled:opacity-35
              "
            >
              <Icon name="upload" size={13} />
              Upload new file
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            hidden
            accept={[...ALLOWED_EXTENSIONS].join(",")}
            onChange={onUploadFiles}
          />
        </div>

        {attachmentError && (
          <p
            role="alert"
            className="rounded-lg border border-red-400/15 bg-red-500/[0.04] px-3 py-2 text-[10px] leading-5 text-red-200/80"
          >
            {attachmentError}
          </p>
        )}

        {filePickerOpen && (
          <div
            id="ask-project-file-picker"
            className="rounded-xl border border-white/[0.07] bg-black/25 p-2.5"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-white/30">
                Existing project files
              </p>
              <span className="text-[9px] text-white/25">
                {projectFiles.length} available
              </span>
            </div>

            {projectFiles.length > 0 ? (
              <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
                {projectFiles.map((file) => {
                  const fileId = String(file?.id || "");
                  const fileName = getProjectFileName(file);
                  const isSelected = files.some(
                    (item) => String(item?.id || "") === fileId,
                  );
                  const size = Number(file?.size) || 0;
                  const disabled =
                    !fileId ||
                    (!isSelected &&
                      (files.length >= MAX_FILES ||
                        size > MAX_FILE_SIZE ||
                        totalSize + size > MAX_TOTAL_SIZE));

                  return (
                    <button
                      key={fileId || fileName}
                      type="button"
                      onClick={() => onToggleProjectFile(file)}
                      disabled={disabled}
                      aria-pressed={isSelected}
                      className={`flex w-full min-w-0 items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition disabled:cursor-not-allowed disabled:opacity-35 ${
                        isSelected
                          ? "border-violet-400/20 bg-violet-400/[0.07]"
                          : "border-transparent bg-white/[0.015] hover:border-white/[0.07] hover:bg-white/[0.035]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          isSelected
                            ? "border-violet-300/50 bg-violet-400/20 text-violet-100"
                            : "border-white/15 text-transparent"
                        }`}
                      >
                        {isSelected && <Icon name="check" size={11} />}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11px] text-white/60">
                          {fileName}
                        </span>
                        {file?.path && file.path !== fileName && (
                          <span className="mt-0.5 block truncate text-[9px] text-white/25">
                            {file.path}
                          </span>
                        )}
                      </span>

                      <span className="shrink-0 text-[9px] text-white/25">
                        {formatBytes(size)}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-lg bg-white/[0.02] px-3 py-3 text-center text-[10px] text-white/30">
                No project files available.
              </p>
            )}
          </div>
        )}

        {files.length > 0 && (
          <div className="border-t border-white/[0.06] pt-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="min-w-0 truncate text-[9px] font-semibold uppercase tracking-[0.15em] text-white/25">
                Attached context
              </span>

              <span className="shrink-0 text-[9px] text-white/25">
                {formatBytes(totalSize)}
              </span>
            </div>

            <div className="max-h-28 space-y-1.5 overflow-y-auto pr-1">
              {files.map((file) => {
                const fileName = getProjectFileName(file);

                return (
                  <div
                    key={file.id}
                    className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Icon
                        name="file"
                        size={13}
                        className="shrink-0 text-white/25"
                      />

                      <div className="min-w-0">
                        <p className="truncate text-xs text-white/55">
                          {fileName}
                        </p>

                        <p className="mt-0.5 text-[9px] text-white/20">
                          {formatBytes(file.size)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveFile(file.id)}
                      className="shrink-0 rounded-md p-1 text-white/20 transition hover:bg-white/[0.05] hover:text-white/60"
                      aria-label={`Remove ${fileName}`}
                    >
                      <Icon name="x" size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AskPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [thinkingStage, setThinkingStage] = useState(THINKING_STAGES[0]);

  const [displayedAnswer, setDisplayedAnswer] = useState("");

  const [typingId, setTypingId] = useState(null);

  const [conversationId, setConversationId] = useState(null);

  const [projects, setProjects] = useState([]);

  const [selectedProject, setSelectedProject] = useState(null);
  const selectedProjectIdRef = useRef("");

  const [contextEnabled, setContextEnabled] = useState(true);

  const [loadingProjects, setLoadingProjects] = useState(true);

  const [files, setFiles] = useState([]);
  const [projectFiles, setProjectFiles] = useState([]);
  const [attachmentError, setAttachmentError] = useState("");

  const [fileCount, setFileCount] = useState(0);

  const [restoring, setRestoring] = useState(true);

  const [contextOpen, setContextOpen] = useState(false);

  const [composerHeight, setComposerHeight] = useState(220);

  const textareaRef = useRef(null);

  const conversationScrollRef = useRef(null);

  const composerRef = useRef(null);

  const typewriterTimerRef = useRef(null);

  const typewriterTextRef = useRef("");

  const typewriterIndexRef = useRef(0);

  const restoreRequestRef = useRef(null);

  const projectRequestRef = useRef(null);

  const fileRequestRef = useRef(null);

  const contextRef = useRef(null);

  const activeConversationRef = useRef(null);

  useEffect(() => {
    return () => {
      if (typewriterTimerRef.current) {
        window.clearInterval(typewriterTimerRef.current);

        typewriterTimerRef.current = null;
      }

      if (restoreRequestRef.current) {
        restoreRequestRef.current.abort();
      }

      if (projectRequestRef.current) {
        projectRequestRef.current.abort();
      }

      if (fileRequestRef.current) {
        fileRequestRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    const element = composerRef.current;

    if (!element) {
      return undefined;
    }

    const updateHeight = () => {
      setComposerHeight(Math.max(180, element.offsetHeight + 24));
    };

    updateHeight();

    const observer = new ResizeObserver(updateHeight);

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const element = textareaRef.current;

    if (!element) {
      return;
    }

    element.style.height = "auto";

    const maxHeight = window.innerWidth < 640 ? 128 : 160;

    const nextHeight = Math.min(element.scrollHeight, maxHeight);

    element.style.height = `${nextHeight}px`;
  }, [input]);

  useEffect(() => {
    if (!contextOpen) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (contextRef.current && !contextRef.current.contains(event.target)) {
        setContextOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setContextOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);

      document.removeEventListener("keydown", handleEscape);
    };
  }, [contextOpen]);

  useEffect(() => {
    let cancelled = false;

    const restoreConversation = async () => {
      try {
        setRestoring(true);

        const storedId = window.sessionStorage.getItem(
          "scout-active-conversation",
        );

        if (!storedId) {
          if (!cancelled) {
            setRestoring(false);
          }

          return;
        }

        const controller = new AbortController();

        restoreRequestRef.current = controller;

        const response = await fetch(
          `/api/conversations/${encodeURIComponent(storedId)}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          if (response.status === 404) {
            window.sessionStorage.removeItem("scout-active-conversation");
          }

          if (!cancelled) {
            setConversationId(null);

            activeConversationRef.current = null;

            setMessages([]);
            setDisplayedAnswer("");
            setTypingId(null);
          }

          return;
        }

        const data = await response.json();

        if (cancelled || controller.signal.aborted) {
          return;
        }

        if (!data?.success || !data?.conversation) {
          window.sessionStorage.removeItem("scout-active-conversation");

          setConversationId(null);

          activeConversationRef.current = null;

          setMessages([]);
          setDisplayedAnswer("");
          setTypingId(null);

          return;
        }

        const restored = normalizeMessages(data.conversation.messages);

        const restoredId = data.conversation.id || storedId;

        setConversationId(restoredId);

        activeConversationRef.current = restoredId;

        setMessages(restored);

        const latest = restored[restored.length - 1];

        setTypingId(null);

        setDisplayedAnswer(latest?.role === "assistant" ? latest.content : "");
      } catch (error) {
        if (error?.name === "AbortError") {
          return;
        }

        console.error("Conversation restore error:", error);
      } finally {
        if (!cancelled) {
          setRestoring(false);
        }
      }
    };

    restoreConversation();

    return () => {
      cancelled = true;

      if (restoreRequestRef.current) {
        restoreRequestRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const controller = new AbortController();

    projectRequestRef.current = controller;

    const loadProjects = async () => {
      try {
        setLoadingProjects(true);

        const response = await fetch("/api/projects", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          return;
        }

        const data = await response.json();

        if (cancelled || controller.signal.aborted) {
          return;
        }

        const list = Array.isArray(data?.projects)
          ? data.projects
          : Array.isArray(data)
            ? data
            : [];

        setProjects(list);

        setSelectedProject((current) => {
          if (!list.length) {
            return null;
          }

          const currentId = getProjectId(current);

          if (currentId) {
            const existing = list.find(
              (project) => getProjectId(project) === currentId,
            );

            if (existing) {
              return existing;
            }
          }

          return list[0];
        });
      } catch (error) {
        if (error?.name === "AbortError") {
          return;
        }

        console.error("Projects load error:", error);
      } finally {
        if (!cancelled) {
          setLoadingProjects(false);
        }
      }
    };

    loadProjects();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  const handleProjectChange = useCallback((project) => {
    selectedProjectIdRef.current = getProjectId(project);
    setProjectFiles([]);
    setFileCount(0);
    setFiles([]);
    setSelectedProject(project);
  }, []);

  useEffect(() => {
    const projectId = getProjectId(selectedProject);

    selectedProjectIdRef.current = projectId;

    if (!projectId) {
      return undefined;
    }

    const controller = new AbortController();

    let cancelled = false;

    fileRequestRef.current = controller;

    const loadProjectFiles = async () => {
      try {
        const response = await fetch(
          `/api/projects/${encodeURIComponent(projectId)}/files`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          return;
        }

        const data = await response.json();

        if (cancelled || controller.signal.aborted) {
          return;
        }

        const list = Array.isArray(data?.files)
          ? data.files
          : Array.isArray(data)
            ? data
            : [];

        setProjectFiles(list);
        setFileCount(list.length);
      } catch (error) {
        if (error?.name === "AbortError") {
          return;
        }

        console.error("Project files load error:", error);
      }
    };

    loadProjectFiles();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [selectedProject]);

  const scrollToBottom = useCallback((behavior = "auto") => {
    const container = conversationScrollRef.current;

    if (!container) {
      return;
    }

    const targetTop = Math.max(
      0,
      container.scrollHeight - container.clientHeight,
    );

    container.scrollTo({
      top: targetTop,
      behavior,
    });
  }, []);

  useEffect(() => {
    if (restoring) {
      return undefined;
    }

    const container = conversationScrollRef.current;

    if (!container) {
      return undefined;
    }

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;

    const nearBottom = distanceFromBottom <= SCROLL_THRESHOLD;

    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const current = conversationScrollRef.current;

        if (!current) {
          return;
        }

        if (nearBottom || !messages.length) {
          const targetTop = Math.max(
            0,
            current.scrollHeight - current.clientHeight,
          );

          current.scrollTo({
            top: targetTop,
            behavior: loading || typingId ? "auto" : "smooth",
          });
        }
      });
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [messages.length, displayedAnswer, loading, typingId, restoring]);

  useEffect(() => {
    if (restoring || !messages.length) {
      return;
    }

    const timer = window.setTimeout(() => {
      scrollToBottom("auto");
    }, 50);

    return () => {
      window.clearTimeout(timer);
    };
  }, [restoring, messages.length, scrollToBottom]);

  const stopTypewriter = useCallback(() => {
    if (typewriterTimerRef.current) {
      window.clearInterval(typewriterTimerRef.current);

      typewriterTimerRef.current = null;
    }

    typewriterTextRef.current = "";
    typewriterIndexRef.current = 0;

    setTypingId(null);
  }, []);

  const typeAnswer = useCallback(
    (answer, messageId) => {
      stopTypewriter();

      const text = typeof answer === "string" ? answer : "";

      if (!text) {
        setDisplayedAnswer("");
        setTypingId(null);
        return;
      }

      const characters = Array.from(text);

      typewriterTextRef.current = text;

      typewriterIndexRef.current = 0;

      setTypingId(messageId);
      setDisplayedAnswer("");

      typewriterTimerRef.current = window.setInterval(() => {
        const nextIndex = Math.min(
          typewriterIndexRef.current + TYPEWRITER_CHUNK_SIZE,
          characters.length,
        );

        typewriterIndexRef.current = nextIndex;

        setDisplayedAnswer(characters.slice(0, nextIndex).join(""));

        if (nextIndex >= characters.length) {
          if (typewriterTimerRef.current) {
            window.clearInterval(typewriterTimerRef.current);

            typewriterTimerRef.current = null;
          }

          typewriterTextRef.current = "";

          typewriterIndexRef.current = 0;

          setDisplayedAnswer(text);
          setTypingId(null);
        }
      }, TYPEWRITER_INTERVAL);
    },
    [stopTypewriter],
  );

  const handleFilesSelected = useCallback(
    async (event) => {
      const selected = Array.from(event.target?.files || []);

      event.target.value = "";

      if (!selected.length) {
        return;
      }

      setAttachmentError("");

      const projectId = getProjectId(selectedProject);

      if (!projectId) {
        setAttachmentError("Select a project before uploading source files.");
        return;
      }

      if (files.length >= MAX_FILES) {
        setAttachmentError(
          `You can attach up to ${MAX_FILES} files at a time.`,
        );
        return;
      }

      const remainingSlots = MAX_FILES - files.length;

      const candidates = selected.slice(0, remainingSlots);

      const validFiles = [];
      let selectionError =
        selected.length > candidates.length
          ? `Select no more than ${MAX_FILES} files at a time.`
          : "";

      let totalSize = files.reduce(
        (sum, file) => sum + (Number(file?.size) || 0),
        0,
      );

      for (const file of candidates) {
        if (!file || !isAllowedFile(file)) {
          selectionError ||= `${file?.name || "This file"} is not a supported source type. Choose a supported source-code or text file.`;
          continue;
        }

        if (Number(file.size) > MAX_FILE_SIZE) {
          selectionError ||= `${file.name} exceeds the ${formatBytes(MAX_FILE_SIZE)} per-file limit. Choose a smaller file.`;
          continue;
        }

        if (totalSize + Number(file.size) > MAX_TOTAL_SIZE) {
          selectionError ||= `Attachments exceed the ${formatBytes(MAX_TOTAL_SIZE)} total limit. Remove a file or choose a smaller file.`;
          continue;
        }

        validFiles.push(file);

        totalSize += Number(file.size) || 0;
      }

      if (!validFiles.length) {
        setAttachmentError(
          selectionError || "No supported files were selected.",
        );
        return;
      }

      try {
        let uploadedCount = 0;
        let uploadError = selectionError;

        for (const file of validFiles) {
          const formData = new FormData();

          formData.append("files", file);

          const response = await fetch(
            `/api/projects/${encodeURIComponent(projectId)}/files`,
            {
              method: "POST",

              body: formData,
            },
          );

          let data = null;
          try {
            data = await response.json();
          } catch {
            data = null;
          }

          if (!response.ok) {
            uploadError ||=
              data?.error ||
              `Could not upload ${file.name}. Check the file and try again.`;
            continue;
          }

          const rejectedFile = Array.isArray(data?.rejected)
            ? data.rejected[0]
            : null;
          if (rejectedFile) {
            uploadError ||= `${rejectedFile.filename || file.name}: ${rejectedFile.reason || "The file could not be read."} Choose a supported UTF-8 source-text file and try again.`;
          }

          if (data?.success && (data?.files?.length || data?.summary?.saved)) {
            uploadedCount += 1;
          } else if (!rejectedFile) {
            uploadError ||=
              data?.error ||
              `Could not upload ${file.name}. Check the file and try again.`;
          }
        }

        if (!uploadedCount) {
          setAttachmentError(
            uploadError ||
              "No files were uploaded. Check the file and try again.",
          );
          return;
        }

        const response = await fetch(
          `/api/projects/${encodeURIComponent(projectId)}/files`,
          {
            method: "GET",
            cache: "no-store",
          },
        );

        if (!response.ok) {
          throw new Error("Unable to refresh project files after upload.");
        }

        const data = await response.json();
        const list = Array.isArray(data?.files)
          ? data.files
          : Array.isArray(data)
            ? data
            : [];

        if (selectedProjectIdRef.current !== projectId) {
          return;
        }

        setProjectFiles(list);
        setFileCount(list.length);
        setAttachmentError(uploadError);
      } catch (error) {
        console.error("File upload error:", error);
        setAttachmentError(
          "File upload failed. Check your connection and try again.",
        );
      }
    },
    [files, selectedProject],
  );

  const toggleProjectFile = useCallback(
    (file) => {
      const fileId = String(file?.id || "");
      const projectId = getProjectId(selectedProject);

      if (
        !fileId ||
        !projectId ||
        String(file?.projectId || "") !== projectId
      ) {
        return;
      }

      setFiles((current) => {
        const exists = current.some(
          (item) => String(item?.id || "") === fileId,
        );

        if (exists) {
          return current.filter((item) => String(item?.id || "") !== fileId);
        }

        const size = Number(file?.size) || 0;
        const currentSize = current.reduce(
          (sum, item) => sum + (Number(item?.size) || 0),
          0,
        );

        if (
          current.length >= MAX_FILES ||
          size > MAX_FILE_SIZE ||
          currentSize + size > MAX_TOTAL_SIZE
        ) {
          return current;
        }

        return [...current, file];
      });
      setAttachmentError("");
    },
    [selectedProject],
  );

  const removeFile = useCallback((fileId) => {
    setFiles((current) =>
      current.filter((file) => String(file?.id || "") !== String(fileId)),
    );
    setAttachmentError("");
  }, []);

  const sendMessage = useCallback(
    async (rawMessage) => {
      const message = clean(rawMessage);

      if (!message || loading) {
        return;
      }

      if (message.length > MAX_MESSAGE_LENGTH) {
        return;
      }

      const activeConversationId =
        conversationId || activeConversationRef.current || null;
      const requestPayload = buildAskRequestPayload({
        message,
        conversationId: activeConversationId,
        contextEnabled,
        projectId: getProjectId(selectedProject),
        projectName: selectedProject?.name,
        files,
      });
      const { contextSnapshot } = requestPayload;

      stopTypewriter();

      const now = new Date().toISOString();

      const userMessage = {
        id: `local-user-${Date.now()}`,
        role: "user",
        content: message,
        contextSnapshot,
        createdAt: now,
      };

      setInput("");

      setMessages((current) => [...current, userMessage]);

      setDisplayedAnswer("");
      setTypingId(null);

      setLoading(true);

      setThinkingStage(THINKING_STAGES[0]);

      const stageTimer = window.setInterval(() => {
        setThinkingStage((current) => {
          const currentIndex = THINKING_STAGES.indexOf(current);

          const nextIndex =
            currentIndex >= THINKING_STAGES.length - 1
              ? currentIndex
              : currentIndex + 1;

          return THINKING_STAGES[nextIndex];
        });
      }, 1100);

      try {
        const controller = new AbortController();

        const timeoutId = setTimeout(() => {
          controller.abort();
        }, AI_REQUEST_TIMEOUT_MS);

        const response = await fetch("/api/ai", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          signal: controller.signal,
          body: JSON.stringify(requestPayload),
        });

        clearTimeout(timeoutId);

        let data = null;

        try {
          data = await response.json();
        } catch {
          data = null;
        }

        if (!response.ok) {
          throw new Error(
            data?.error || "Scout could not process the request.",
          );
        }

        if (data?.contextSnapshot) {
          setMessages((current) =>
            current.map((item) =>
              item.id === userMessage.id
                ? {
                    ...item,
                    contextSnapshot: data.contextSnapshot,
                  }
                : item,
            ),
          );
        }

        const nextConversationId =
          data?.conversationId ||
          data?.conversation?.id ||
          activeConversationId ||
          null;

        if (nextConversationId) {
          setConversationId(nextConversationId);

          activeConversationRef.current = nextConversationId;

          window.sessionStorage.setItem(
            "scout-active-conversation",
            nextConversationId,
          );
        }

        const answer =
          typeof data?.answer === "string"
            ? data.answer
            : typeof data?.message === "string"
              ? data.message
              : "";

        const finalAnswer = answer || "Scout did not return a response.";

        const assistantTimestamp =
          data?.createdAt ||
          new Date(
            Math.max(Date.now(), new Date(now).getTime() + 1),
          ).toISOString();

        const assistantMessage = {
          id: data?.messageId || `local-assistant-${Date.now()}`,
          role: "assistant",
          content: finalAnswer,
          createdAt: assistantTimestamp,
        };

        setMessages((current) => [...current, assistantMessage]);

        typeAnswer(finalAnswer, assistantMessage.id);
      } catch (error) {
        console.error("Scout AI error:", error);

        let errorMessage;

        if (error?.name === "AbortError") {
          errorMessage =
            "Grey Hat Scout took too long to respond. Please try again.";
        } else {
          errorMessage =
            error?.message || "Something went wrong while contacting Scout.";
        }

        const assistantMessage = {
          id: `local-error-${Date.now()}`,
          role: "assistant",
          content: errorMessage,
          createdAt: new Date().toISOString(),
        };

        setMessages((current) => [...current, assistantMessage]);

        typeAnswer(errorMessage, assistantMessage.id);
      } finally {
        window.clearInterval(stageTimer);

        setLoading(false);

        setThinkingStage(THINKING_STAGES[0]);

        window.requestAnimationFrame(() => {
          textareaRef.current?.focus();

          window.requestAnimationFrame(() => {
            scrollToBottom("auto");
          });
        });
      }
    },
    [
      loading,
      contextEnabled,
      selectedProject,
      files,
      conversationId,
      stopTypewriter,
      typeAnswer,
      scrollToBottom,
    ],
  );

  const handleSubmit = useCallback(
    (event) => {
      event.preventDefault();

      sendMessage(input);
    },
    [input, sendMessage],
  );

  const handlePrompt = useCallback((prompt) => {
    setInput(prompt);

    window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  }, []);

  const handleKeyDown = useCallback(
    (event) => {
      if (event.nativeEvent.isComposing) {
        return;
      }

      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();

        if (!loading && clean(input)) {
          sendMessage(input);
        }
      }
    },
    [input, loading, sendMessage],
  );

  const hasMessages = messages.length > 0;

  const projectLabel = selectedProject?.name || "Project context";

  const inputCount = input.length;

  const counterText = `${inputCount}/${MAX_MESSAGE_LENGTH}`;

  return (
    <div
      className="
        min-h-dvh
        w-full
        max-w-full
        overflow-hidden
        bg-[#050506]
        text-white
      "
    >
      <Background />

      <div className="relative z-50">
        <Topbar />
        <Sidebar />
      </div>

      <main
        className="
          relative
          h-dvh
          min-h-0
          min-w-0
          w-full
          max-w-full
          overflow-hidden
          pl-0
          lg:pl-64
        "
      >
        {}

        <div
          ref={conversationScrollRef}
          className="
            h-full
            min-h-0
            min-w-0
            w-full
            max-w-full
            overflow-x-hidden
            overflow-y-auto
            overscroll-contain
            [scrollbar-color:rgba(255,255,255,0.12)_transparent]
            [scrollbar-width:thin]
          "
        >
          <div
            className="
              mx-auto
              w-full
              max-w-[1540px]
              min-w-0
              px-3
              sm:px-6
              lg:px-8
            "
            style={{
              paddingBottom: composerHeight,
            }}
          >
            <div
              className="
                mx-auto
                min-w-0
                max-w-[1320px]
                pt-24
                sm:pt-28
              "
            >
              {}

              <header className="min-w-0 border-b border-white/[0.07] pb-6 sm:pb-7">
                <div className="flex min-w-0 items-start justify-between gap-5">
                  <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-violet-300/65 sm:text-[10px]">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-violet-300 shadow-[0_0_10px_rgba(167,139,250,0.7)]" />

                      <span className="truncate">Intelligence</span>
                    </div>

                    <h1 className="mt-2 break-words text-[24px] font-semibold tracking-[-0.025em] text-white sm:mt-3 sm:text-[30px]">
                      Ask Grey Hat Scout
                    </h1>

                    <p className="mt-2 max-w-2xl break-words text-xs leading-6 text-white/35 sm:text-sm">
                      Security intelligence, context and remediation guidance in
                      one workspace.
                    </p>
                  </div>

                  <div className="hidden shrink-0 items-center gap-2 sm:flex">
                    <div className="flex shrink-0 items-center gap-2 rounded-full border border-emerald-400/10 bg-emerald-400/[0.025] px-3 py-1.5 text-[10px] font-medium text-white/35">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.65)]" />
                      Your AI Security Engineer
                    </div>
                  </div>
                </div>
              </header>

              {}

              {restoring ? (
                <div className="flex min-h-[calc(100dvh-390px)] min-w-0 items-center justify-center">
                  <ThinkingIndicator stage="Restoring conversation" />
                </div>
              ) : !hasMessages ? (
                <EmptyState onPrompt={handlePrompt} />
              ) : (
                <section
                  className="
                    mx-auto
                    min-w-0
                    max-w-4xl
                    pt-7
                    sm:pt-8
                  "
                >
                  <div className="min-w-0 space-y-5">
                    {messages.map((message, index) => {
                      const isUser = message.role === "user";

                      const isTyping = message.id === typingId;

                      const content = isTyping
                        ? displayedAnswer
                        : message.content;
                      const contextSnapshot =
                        message.role === "user" &&
                        message.contextSnapshot &&
                        typeof message.contextSnapshot.projectName === "string"
                          ? message.contextSnapshot
                          : null;
                      const contextFiles = Array.isArray(contextSnapshot?.files)
                        ? contextSnapshot.files.filter(
                            (file) => file && typeof file.name === "string",
                          )
                        : [];

                      return (
                        <div
                          key={
                            message.id ||
                            `${message.role}-${message.createdAt || "message"}-${index}`
                          }
                          className={
                            isUser
                              ? "flex min-w-0 justify-end"
                              : "flex min-w-0 justify-start"
                          }
                        >
                          {isUser ? (
                            <div className="min-w-0 max-w-[92%] sm:max-w-[76%]">
                              <div className="mb-1.5 flex justify-end">
                                <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/20">
                                  You
                                </span>
                              </div>

                              <div
                                className="
                                    min-w-0
                                    max-w-full
                                    overflow-hidden
                                    rounded-2xl
                                    rounded-tr-md
                                    border
                                    border-violet-300/10
                                    bg-violet-400/[0.07]
                                    px-4
                                    py-3.5
                                    text-sm
                                    leading-7
                                    text-white/75
                                    shadow-[0_8px_30px_rgba(0,0,0,0.12)]
                                  "
                              >
                                <p className="m-0 max-w-full break-words [overflow-wrap:anywhere] whitespace-pre-wrap">
                                  {content}
                                </p>
                              </div>

                              {contextSnapshot?.projectName && (
                                <div className="mt-1 flex min-w-0 flex-col items-end gap-0.5 text-right text-[10px] leading-4">
                                  <div
                                    className="flex min-w-0 max-w-full items-start justify-end gap-1.5 text-violet-200/75"
                                    title={contextSnapshot.projectName}
                                  >
                                    <Icon
                                      name="folder"
                                      size={12}
                                      className="mt-0.5 shrink-0 text-violet-300/60"
                                    />
                                    <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                                      {contextSnapshot.projectName}
                                    </span>
                                  </div>

                                  {contextFiles.length > 0 ? (
                                    <div className="flex min-w-0 max-w-full flex-wrap justify-end gap-x-2 gap-y-0.5 text-white/50">
                                      {contextFiles.map((file, fileIndex) => (
                                        <span
                                          key={
                                            file.id ||
                                            `${file.name}-${fileIndex}`
                                          }
                                          className="inline-flex min-w-0 max-w-full items-start gap-1"
                                          title={file.name}
                                        >
                                          <Icon
                                            name="file"
                                            size={11}
                                            className="mt-0.5 shrink-0 text-violet-200/45"
                                          />
                                          <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                                            {file.name}
                                          </span>
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="max-w-full break-words text-white/45 [overflow-wrap:anywhere]">
                                      No specific files attached
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div
                              className="
                                  min-w-0
                                  w-full
                                  max-w-full
                                  sm:max-w-[88%]
                                "
                            >
                              <div className="mb-2 flex min-w-0 items-center gap-2">
                                <div className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-cyan-400/10 bg-cyan-400/[0.04] text-cyan-200/70">
                                  <Image
                                    src="/favicon.ico"
                                    alt=""
                                    width={24}
                                    height={24}
                                    className="h-full w-full object-contain"
                                  />
                                </div>

                                <span className="min-w-0 truncate text-[9px] font-semibold uppercase tracking-[0.16em] text-white/25">
                                  Grey Hat{" "}
                                  <span className="text-orange-400/70">
                                    Scout
                                  </span>
                                </span>

                                <span className="h-1 w-1 shrink-0 rounded-full bg-emerald-400/70" />
                              </div>

                              <div
                                className="
                                    min-w-0
                                    max-w-full
                                    overflow-hidden
                                    rounded-2xl
                                    rounded-tl-md
                                    border
                                    border-white/[0.07]
                                    bg-white/[0.018]
                                    px-4
                                    py-3.5
                                    shadow-[0_10px_40px_rgba(0,0,0,0.12)]
                                    sm:px-5
                                    sm:py-4
                                  "
                              >
                                <MessageContent content={content} />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {}

                    {loading && (
                      <div className="flex min-w-0 justify-start">
                        <div
                          className="
                            min-w-0
                            w-full
                            max-w-full
                            sm:max-w-[88%]
                          "
                        >
                          <div className="mb-2 flex min-w-0 items-center gap-2">
                            <div className="flex h-3 w-3 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-cyan-400/10 bg-cyan-400/[0.04] text-cyan-200/70">
                              <Image
                                src="/favicon.ico"
                                alt=""
                                width={12}
                                height={12}
                                className="h-full w-full object-contain"
                              />
                            </div>

                            <span className="min-w-0 truncate text-[9px] font-semibold uppercase tracking-[0.16em] text-white/25">
                              Grey Hat{" "}
                              <span className="text-orange-400/70">Scout</span>
                            </span>

                            <span className="h-1 w-1 shrink-0 rounded-full bg-emerald-400/70" />
                          </div>

                          <div
                            className="
                              min-w-0
                              max-w-full
                              overflow-hidden
                              rounded-2xl
                              rounded-tl-md
                              border
                              border-white/[0.07]
                              bg-white/[0.018]
                              px-4
                              py-3.5
                              sm:px-5
                              sm:py-4
                            "
                          >
                            <ThinkingIndicator stage={thinkingStage} />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>

        {}

        <div
          className="
            pointer-events-none
            fixed
            inset-x-0
            bottom-0
            z-40
            min-w-0
            lg:left-64
          "
        >
          {}

          <div
            className="
              pointer-events-none
              absolute
              inset-x-0
              bottom-0
              h-36
              bg-gradient-to-t
              from-[#050506]
              via-[#050506]/95
              to-transparent
              sm:h-40
            "
            aria-hidden="true"
          />

          <div
            ref={composerRef}
            className="
              pointer-events-none
              relative
              mx-auto
              w-full
              max-w-[1540px]
              min-w-0
              px-2.5
              pb-2.5
              pt-4
              sm:px-6
              sm:pb-3
              sm:pt-5
              lg:px-8
            "
          >
            <div className="pointer-events-auto mx-auto min-w-0 max-w-4xl">
              {}

              <form
                onSubmit={handleSubmit}
                className="
                  relative
                  min-w-0
                  max-w-full
                  rounded-2xl
                  border
                  border-white/10
                  bg-[#09090b]/[0.97]
                  p-1.5
                  shadow-[0_-18px_60px_rgba(0,0,0,0.4),0_10px_40px_rgba(0,0,0,0.2)]
                  backdrop-blur-2xl
                  sm:p-2
                "
              >
                <div
                  className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 px-2.5 pb-2 pt-1.5"
                  aria-live="polite"
                >
                  <span className="shrink-0 text-[9px] font-semibold uppercase tracking-[0.14em] text-white/25">
                    Project context · {contextEnabled ? "Enabled" : "Inactive"}
                  </span>

                  {!contextEnabled ? (
                    <span className="min-w-0 truncate text-[10px] text-white/30">
                      Project context is off
                    </span>
                  ) : selectedProject ? (
                    <>
                      <span className="min-w-0 truncate text-[10px] text-violet-100/65">
                        {selectedProject.name || "Untitled project"}
                      </span>

                      <span className="shrink-0 text-[9px] text-white/25">
                        {files.length > 0
                          ? `${files.length} file${files.length === 1 ? "" : "s"} attached`
                          : "No specific files attached"}
                      </span>

                      {files.map((file) => {
                        const fileId = String(file?.id || "");
                        const fileName = getProjectFileName(file);

                        return (
                          <button
                            key={fileId || fileName}
                            type="button"
                            onClick={() => removeFile(fileId)}
                            className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-md border border-white/[0.07] bg-white/[0.025] px-1.5 py-0.5 text-[9px] text-white/40 transition hover:border-violet-300/20 hover:text-white/70"
                            aria-label={`Remove ${fileName} from project context`}
                          >
                            <span className="min-w-0 truncate">{fileName}</span>
                            <Icon name="x" size={11} />
                          </button>
                        );
                      })}
                    </>
                  ) : (
                    <span className="min-w-0 truncate text-[10px] text-white/30">
                      No project selected
                    </span>
                  )}
                </div>

                <div className="flex min-w-0 items-end gap-1.5 sm:gap-2">
                  {}

                  <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={1}
                    maxLength={MAX_MESSAGE_LENGTH}
                    readOnly={loading}
                    placeholder="Ask Scout about your security..."
                    className="
                      block
                      min-h-11
                      min-w-0
                      max-h-32
                      w-full
                      flex-1
                      resize-none
                      overflow-x-hidden
                      overflow-y-auto
                      bg-transparent
                      px-2.5
                      py-2.5
                      text-sm
                      leading-6
                      text-white
                      outline-none
                      placeholder:text-white/22
                      read-only:cursor-default
                      read-only:opacity-60
                      [overflow-wrap:anywhere]
                      sm:max-h-40
                      sm:px-3
                      sm:py-3
                    "
                    aria-label="Ask Grey Hat Scout"
                  />

                  {}

                  <button
                    type="submit"
                    disabled={loading || !clean(input)}
                    className="
                      flex
                      h-10
                      w-10
                      shrink-0
                      items-center
                      justify-center
                      rounded-xl
                      border
                      border-violet-300/15
                      bg-violet-400/[0.08]
                      text-violet-100
                      transition
                      duration-200
                      hover:border-violet-300/25
                      hover:bg-violet-400/[0.13]
                      disabled:cursor-not-allowed
                      disabled:opacity-25
                      sm:h-11
                      sm:w-11
                    "
                    aria-label="Send message"
                  >
                    <Icon name="send" size={16} />
                  </button>
                </div>

                {}

                <div
                  className="
                    mt-0.5
                    flex
                    min-h-9
                    min-w-0
                    items-center
                    justify-between
                    gap-2
                    border-t
                    border-white/[0.05]
                    px-0.5
                    pt-1
                    sm:mt-1
                    sm:px-1
                    sm:pt-1
                  "
                >
                  {}

                  <div ref={contextRef} className="relative min-w-0">
                    {contextOpen && (
                      <ProjectContextPanel
                        selectedProject={selectedProject}
                        projects={projects}
                        contextEnabled={contextEnabled}
                        setContextEnabled={setContextEnabled}
                        setSelectedProject={handleProjectChange}
                        loadingProjects={loadingProjects}
                        projectFiles={projectFiles}
                        fileCount={fileCount}
                        files={files}
                        attachmentError={attachmentError}
                        onToggleProjectFile={toggleProjectFile}
                        onUploadFiles={handleFilesSelected}
                        onRemoveFile={removeFile}
                        onClose={() => setContextOpen(false)}
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => setContextOpen((value) => !value)}
                      className={`group flex h-8 max-w-[160px] min-w-0 items-center gap-1.5 rounded-lg border px-2 transition duration-200 sm:max-w-[230px] sm:gap-2 sm:px-2.5 ${
                        contextEnabled
                          ? "border-violet-400/15 bg-violet-400/[0.045] text-white/55 hover:border-violet-400/25 hover:bg-violet-400/[0.07] hover:text-white/75"
                          : "border-white/[0.07] bg-white/[0.018] text-white/30 hover:bg-white/[0.035]"
                      }`}
                      aria-expanded={contextOpen}
                      aria-haspopup="dialog"
                      aria-label="Project context"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-violet-400/15 bg-violet-400/[0.05] text-violet-200/80">
                        <Icon name="folder" size={12} />
                      </span>

                      <span className="min-w-0 truncate text-[10px] font-medium sm:text-[11px]">
                        {projectLabel}
                      </span>

                      {contextEnabled && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400/80 shadow-[0_0_7px_rgba(52,211,153,0.45)]" />
                      )}

                      <Icon
                        name="chevron"
                        size={12}
                        className={`shrink-0 text-white/20 transition-transform duration-200 ${
                          contextOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>

                  {}

                  <div
                    className="
                      flex
                      min-w-0
                      shrink
                      items-center
                      gap-2
                      text-[9px]
                      text-white/20
                    "
                  >
                    <span className="hidden truncate sm:inline">
                      Enter to send · Shift+Enter for newline
                    </span>

                    <span className="shrink-0 tabular-nums">{counterText}</span>
                  </div>
                </div>
              </form>

              {}

              <p className="mt-2 hidden text-center text-[9px] text-white/15 sm:block">
                Scout can make mistakes. Verify critical security decisions
                before taking action.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
