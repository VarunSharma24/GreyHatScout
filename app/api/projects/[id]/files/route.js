import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { decodeSourceBytes } from "@/lib/sourceInput.mjs";
import { ownedProjectWhere } from "@/lib/projectFileAccess.mjs";
import { getDatabaseFailure } from "@/lib/databaseErrorDetails.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PROJECT_ID_LENGTH = 100;

const MAX_FILE_SIZE = 1 * 1024 * 1024;
const MAX_FILES_PER_UPLOAD = 50;
const MAX_TOTAL_UPLOAD_SIZE = 4 * 1024 * 1024;
const MAX_MULTIPART_BODY_SIZE = 4_400_000;
const MAX_PROJECT_FILES = 500;

const ALLOWED_EXTENSIONS = new Set([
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
  ".sql",
  ".sh",
  ".bash",
  ".zsh",
  ".md",
  ".txt",
  ".env.example",
]);

const IGNORED_DIRECTORIES = new Set([
  "node_modules",
  ".git",
  ".next",
  ".turbo",
  "dist",
  "build",
  "coverage",
  "__pycache__",
  ".venv",
  "venv",
  ".idea",
  ".vscode",
]);

function getRequestId() {
  return randomUUID();
}

function responseHeaders(requestId) {
  return {
    "Cache-Control": "private, no-store, max-age=0",
    "X-Content-Type-Options": "nosniff",
    "X-Request-ID": requestId,
  };
}

function normalizeProjectId(value) {
  if (Array.isArray(value)) {
    return String(value[0] || "").trim();
  }

  return String(value || "").trim();
}

function isValidProjectId(projectId) {
  return (
    typeof projectId === "string" &&
    projectId.length > 0 &&
    projectId.length <= MAX_PROJECT_ID_LENGTH
  );
}

function getExtension(filename) {
  if (typeof filename !== "string") {
    return "";
  }

  const lowerFilename = filename.toLowerCase();

  if (lowerFilename.endsWith(".env.example")) {
    return ".env.example";
  }

  const lastDot = lowerFilename.lastIndexOf(".");

  if (lastDot <= 0) {
    return "";
  }

  return lowerFilename.slice(lastDot);
}

function detectLanguage(filename) {
  const extension = getExtension(filename);

  const languages = {
    ".js": "JavaScript",
    ".jsx": "JavaScript",
    ".mjs": "JavaScript",
    ".cjs": "JavaScript",

    ".ts": "TypeScript",
    ".tsx": "TypeScript",

    ".py": "Python",

    ".java": "Java",

    ".kt": "Kotlin",
    ".kts": "Kotlin",

    ".c": "C",
    ".h": "C",

    ".cpp": "C++",
    ".cc": "C++",
    ".cxx": "C++",
    ".hpp": "C++",

    ".cs": "C#",

    ".go": "Go",

    ".rs": "Rust",

    ".php": "PHP",

    ".rb": "Ruby",

    ".swift": "Swift",

    ".html": "HTML",
    ".htm": "HTML",

    ".css": "CSS",
    ".scss": "SCSS",
    ".sass": "Sass",
    ".less": "Less",

    ".json": "JSON",

    ".xml": "XML",

    ".yaml": "YAML",
    ".yml": "YAML",

    ".sql": "SQL",

    ".sh": "Shell",
    ".bash": "Shell",
    ".zsh": "Shell",

    ".md": "Markdown",

    ".txt": "Text",

    ".env.example": "Environment",
  };

  return languages[extension] || "Unknown";
}

function normalizePath(inputPath) {
  if (!inputPath) {
    return "";
  }

  let value = String(inputPath).trim();

  value = value.replace(/\\/g, "/");
  value = value.replace(/^[A-Za-z]:\//, "");
  value = value.replace(/^(?:\.\/)+/, "");
  value = value.replace(/^\/+/, "");
  value = value.replace(/\/+/g, "/");
  value = value.replace(/\/+$/, "");

  return value;
}

function isUnsafePath(filePath) {
  if (!filePath) {
    return true;
  }

  const normalized = normalizePath(filePath);

  if (!normalized) {
    return true;
  }

  if (normalized.startsWith("/") || /^[A-Za-z]:\//.test(normalized)) {
    return true;
  }

  const parts = normalized.split("/");

  if (parts.some((part) => part === "..")) {
    return true;
  }

  return false;
}

function containsIgnoredDirectory(filePath) {
  const parts = normalizePath(filePath).split("/").filter(Boolean);

  return parts.some((part) => IGNORED_DIRECTORIES.has(part));
}

function isAllowedSourceFile(filename) {
  const extension = getExtension(filename);

  return ALLOWED_EXTENSIONS.has(extension);
}

function safeFilename(filePath) {
  const normalized = normalizePath(filePath);
  const parts = normalized.split("/");

  return parts[parts.length - 1] || "";
}

function parseClientPaths(formData) {
  const pathsField = formData.get("paths");

  if (!pathsField) {
    return [];
  }

  try {
    const parsed = typeof pathsField === "string" ? JSON.parse(pathsField) : [];

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.map((value) => (typeof value === "string" ? value : ""));
  } catch {
    return [];
  }
}

function serializeProjectFile(file) {
  return {
    id: file.id,
    projectId: file.projectId,
    path: file.path,
    filename: file.filename,
    language: file.language,
    size: file.size,
    createdAt: file.createdAt,
    updatedAt: file.updatedAt,
  };
}

async function getOwnedProject(userId, projectId) {
  if (!userId || !projectId) {
    return null;
  }

  return prisma.project.findFirst({
    where: ownedProjectWhere(userId, projectId),
    select: {
      id: true,
    },
  });
}

export async function GET(request, { params }) {
  const requestId = getRequestId();

  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized.",
        },
        {
          status: 401,
          headers: responseHeaders(requestId),
        },
      );
    }

    const routeParams = await params;

    const projectId = normalizeProjectId(routeParams?.id);

    if (!isValidProjectId(projectId)) {
      return NextResponse.json(
        {
          success: false,
          error: projectId ? "Invalid project ID." : "Project ID is required.",
        },
        {
          status: 400,
          headers: responseHeaders(requestId),
        },
      );
    }

    const project = await getOwnedProject(userId, projectId);

    if (!project) {
      return NextResponse.json(
        {
          success: false,
          error: "Project not found.",
        },
        {
          status: 404,
          headers: responseHeaders(requestId),
        },
      );
    }

    const files = await prisma.projectFile.findMany({
      where: {
        projectId,
      },

      orderBy: {
        path: "asc",
      },

      select: {
        id: true,
        projectId: true,
        path: true,
        filename: true,
        language: true,
        size: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        files,
        count: files.length,
      },
      {
        status: 200,
        headers: responseHeaders(requestId),
      },
    );
  } catch (error) {
    const failure = getDatabaseFailure(error, "Failed to load project files.");
    console.error(
      `[Project Files API][${requestId}] GET error:`,
      failure.diagnostic,
    );

    return NextResponse.json(
      {
        success: false,
        error: failure.message,
        requestId,
      },
      {
        status: failure.status,
        headers: responseHeaders(requestId),
      },
    );
  }
}

export async function POST(request, { params }) {
  const requestId = getRequestId();

  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized.",
        },
        {
          status: 401,
          headers: responseHeaders(requestId),
        },
      );
    }

    const routeParams = await params;

    const projectId = normalizeProjectId(routeParams?.id);

    if (!isValidProjectId(projectId)) {
      return NextResponse.json(
        {
          success: false,
          error: projectId ? "Invalid project ID." : "Project ID is required.",
        },
        {
          status: 400,
          headers: responseHeaders(requestId),
        },
      );
    }

    const project = await getOwnedProject(userId, projectId);

    if (!project) {
      return NextResponse.json(
        {
          success: false,
          error: "Project not found.",
        },
        {
          status: 404,
          headers: responseHeaders(requestId),
        },
      );
    }

    const contentLength = Number(request.headers.get("content-length") || 0);

    if (
      Number.isFinite(contentLength) &&
      contentLength > MAX_MULTIPART_BODY_SIZE
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Upload request exceeds the server request size limit.",
        },
        {
          status: 413,
          headers: responseHeaders(requestId),
        },
      );
    }

    let formData;

    try {
      formData = await request.formData();
    } catch (error) {
      const bodyTooLarge =
        /body.{0,24}(too large|limit)|(?:too large|limit).{0,24}body/i.test(
          error?.message || "",
        );

      return NextResponse.json(
        {
          success: false,
          error: bodyTooLarge
            ? "Upload request exceeds the server request size limit."
            : "Invalid multipart upload request.",
        },
        {
          status: bodyTooLarge ? 413 : 400,
          headers: responseHeaders(requestId),
        },
      );
    }

    const uploadedFiles = formData.getAll("files");

    if (!uploadedFiles.length) {
      return NextResponse.json(
        {
          success: false,
          error: "No files were provided.",
        },
        {
          status: 400,
          headers: responseHeaders(requestId),
        },
      );
    }

    if (uploadedFiles.length > MAX_FILES_PER_UPLOAD) {
      return NextResponse.json(
        {
          success: false,
          error: `Too many files. Maximum ${MAX_FILES_PER_UPLOAD} files can be uploaded at once.`,
        },
        {
          status: 400,
          headers: responseHeaders(requestId),
        },
      );
    }

    const existingFiles = await prisma.projectFile.findMany({
      where: {
        projectId,
      },

      select: {
        path: true,
      },
    });

    const existingPaths = new Set(existingFiles.map((file) => file.path));

    const acceptedFiles = [];
    const rejectedFiles = [];

    let totalUploadSize = 0;

    const clientPaths = parseClientPaths(formData);

    for (let index = 0; index < uploadedFiles.length; index++) {
      const file = uploadedFiles[index];

      if (!(file instanceof File)) {
        rejectedFiles.push({
          filename: "unknown",
          reason: "Invalid file upload.",
        });

        continue;
      }

      let filePath = clientPaths[index] || file.webkitRelativePath || file.name;

      filePath = normalizePath(filePath);

      if (!filePath) {
        rejectedFiles.push({
          filename: file.name || "unknown",
          reason: "Invalid file path.",
        });

        continue;
      }

      if (isUnsafePath(filePath)) {
        rejectedFiles.push({
          filename: file.name || "unknown",
          path: filePath,
          reason: "Unsafe file path.",
        });

        continue;
      }

      if (containsIgnoredDirectory(filePath)) {
        rejectedFiles.push({
          filename: file.name || "unknown",
          path: filePath,
          reason: "Ignored directory.",
        });

        continue;
      }

      const filename = safeFilename(filePath);

      if (!filename) {
        rejectedFiles.push({
          filename: file.name || "unknown",
          path: filePath,
          reason: "Invalid filename.",
        });

        continue;
      }

      if (!isAllowedSourceFile(filename)) {
        rejectedFiles.push({
          filename,
          path: filePath,
          reason: "Unsupported source file type.",
        });

        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        rejectedFiles.push({
          filename,
          path: filePath,
          reason: "File exceeds 1 MB limit.",
        });

        continue;
      }

      if (totalUploadSize + file.size > MAX_TOTAL_UPLOAD_SIZE) {
        rejectedFiles.push({
          filename,
          path: filePath,
          reason: "Total upload exceeds 4 MB limit.",
        });

        continue;
      }

      let content;

      try {
        content = decodeSourceBytes(await file.arrayBuffer());
      } catch (error) {
        rejectedFiles.push({
          filename,
          path: filePath,
          reason: error?.message || "Unable to read file.",
        });

        continue;
      }

      const contentSize = Buffer.byteLength(content, "utf8");

      if (contentSize > MAX_FILE_SIZE) {
        rejectedFiles.push({
          filename,
          path: filePath,
          reason: "Decoded content exceeds 1 MB limit.",
        });

        continue;
      }

      totalUploadSize += contentSize;

      const language = detectLanguage(filename);

      acceptedFiles.push({
        path: filePath,
        filename,
        language,
        content,
        size: contentSize,
      });
    }

    const filesByPath = new Map();

    for (const file of acceptedFiles) {
      filesByPath.set(file.path, file);
    }

    const filesToSave = Array.from(filesByPath.values());

    if (!filesToSave.length) {
      return NextResponse.json(
        {
          success: false,
          error: "No valid source files were available for upload.",
          files: [],
          saved: [],
          rejected: rejectedFiles,
        },
        {
          status: 400,
          headers: responseHeaders(requestId),
        },
      );
    }

    const uniqueNewPaths = new Set();

    for (const file of filesToSave) {
      if (!existingPaths.has(file.path)) {
        uniqueNewPaths.add(file.path);
      }
    }

    if (existingPaths.size + uniqueNewPaths.size > MAX_PROJECT_FILES) {
      return NextResponse.json(
        {
          success: false,
          error: `Project file limit exceeded. A project can contain a maximum of ${MAX_PROJECT_FILES} files.`,
          currentFiles: existingPaths.size,
          newFiles: uniqueNewPaths.size,
          maxFiles: MAX_PROJECT_FILES,
        },
        {
          status: 400,
          headers: responseHeaders(requestId),
        },
      );
    }

    const savedFiles = [];

    for (const file of filesToSave) {
      const savedFile = await prisma.projectFile.upsert({
        where: {
          projectId_path: {
            projectId,
            path: file.path,
          },
        },

        update: {
          filename: file.filename,
          language: file.language,
          content: file.content,
          size: file.size,
          updatedAt: new Date(),
        },

        create: {
          projectId,
          path: file.path,
          filename: file.filename,
          language: file.language,
          content: file.content,
          size: file.size,
        },

        select: {
          id: true,
          projectId: true,
          path: true,
          filename: true,
          language: true,
          size: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      savedFiles.push(savedFile);
    }

    const serializedFiles = savedFiles.map(serializeProjectFile);

    return NextResponse.json(
      {
        success: true,

        message: `${savedFiles.length} file${
          savedFiles.length === 1 ? "" : "s"
        } saved successfully.`,

        files: serializedFiles,
        saved: serializedFiles,
        rejected: rejectedFiles,

        summary: {
          received: uploadedFiles.length,

          saved: savedFiles.length,

          rejected: rejectedFiles.length,

          totalUploadSize,
        },
      },
      {
        status: 200,
        headers: responseHeaders(requestId),
      },
    );
  } catch (error) {
    const failure = getDatabaseFailure(
      error,
      "Failed to upload project files.",
    );
    console.error(
      `[Project Files API][${requestId}] POST error:`,
      failure.diagnostic,
    );

    return NextResponse.json(
      {
        success: false,
        error: failure.message,
        requestId,
      },
      {
        status: failure.status,
        headers: responseHeaders(requestId),
      },
    );
  }
}
