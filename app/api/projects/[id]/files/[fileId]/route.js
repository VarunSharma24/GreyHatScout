import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ownedProjectFileWhere } from "@/lib/projectFileAccess.mjs";
import { getDatabaseFailure } from "@/lib/databaseErrorDetails.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_ID_LENGTH = 100;
const MAX_FILE_SIZE = 1 * 1024 * 1024;
const MAX_FILENAME_LENGTH = 255;
const MAX_PATH_LENGTH = 500;
const MAX_BODY_SIZE = 2 * 1024 * 1024;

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
  ".md",
  ".txt",
  ".sql",
  ".sh",
  ".bash",
  ".zsh",
  ".env.example",
]);

const LANGUAGE_BY_EXTENSION = {
  js: "JavaScript",
  jsx: "JavaScript",
  mjs: "JavaScript",
  cjs: "JavaScript",
  ts: "TypeScript",
  tsx: "TypeScript",
  py: "Python",
  java: "Java",
  kt: "Kotlin",
  kts: "Kotlin",
  c: "C",
  h: "C",
  cpp: "C++",
  cc: "C++",
  cxx: "C++",
  hpp: "C++",
  cs: "C#",
  go: "Go",
  rs: "Rust",
  php: "PHP",
  rb: "Ruby",
  swift: "Swift",
  html: "HTML",
  htm: "HTML",
  css: "CSS",
  scss: "SCSS",
  sass: "Sass",
  less: "Less",
  json: "JSON",
  xml: "XML",
  yaml: "YAML",
  yml: "YAML",
  md: "Markdown",
  txt: "Text",
  sql: "SQL",
  sh: "Shell",
  bash: "Shell",
  zsh: "Shell",
};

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

function jsonResponse(body, status = 200, requestId) {
  return NextResponse.json(body, {
    status,
    headers: responseHeaders(requestId),
  });
}

function errorResponse(message, status = 400, requestId, extra = {}) {
  return jsonResponse(
    {
      success: false,
      error: message,
      ...extra,
    },
    status,
    requestId,
  );
}

function cleanString(value) {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

function isValidId(value) {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= MAX_ID_LENGTH
  );
}

function isWithinLength(value, maxLength) {
  return typeof value === "string" && value.length <= maxLength;
}

function normalizePath(value) {
  if (typeof value !== "string") {
    return "";
  }

  let normalized = value.trim();

  normalized = normalized.replace(/\\/g, "/");
  normalized = normalized.replace(/^[A-Za-z]:\//, "");
  normalized = normalized.replace(/^(?:\.\/)+/, "");
  normalized = normalized.replace(/^\/+/, "");
  normalized = normalized.replace(/\/+/g, "/");
  normalized = normalized.replace(/\/+$/, "");

  return normalized;
}

function isValidPath(filePath) {
  if (!filePath || !isWithinLength(filePath, MAX_PATH_LENGTH)) {
    return false;
  }

  if (filePath.includes("\0")) {
    return false;
  }

  if (filePath.startsWith("/")) {
    return false;
  }

  if (/^[A-Za-z]:\//.test(filePath)) {
    return false;
  }

  const segments = filePath.split("/");

  if (!segments.length) {
    return false;
  }

  if (segments.some((segment) => !segment)) {
    return false;
  }

  if (segments.some((segment) => segment === ".")) {
    return false;
  }

  if (segments.some((segment) => segment === "..")) {
    return false;
  }

  return true;
}

function getExtension(filename) {
  const lower = filename.toLowerCase();

  if (lower.endsWith(".env.example")) {
    return ".env.example";
  }

  const lastDot = lower.lastIndexOf(".");

  if (lastDot === -1) {
    return "";
  }

  return lower.slice(lastDot);
}

function isAllowedFilename(filename) {
  const lower = filename.toLowerCase();

  return Array.from(ALLOWED_EXTENSIONS).some((extension) =>
    lower.endsWith(extension),
  );
}

function isValidFilename(filename) {
  if (!filename || !isWithinLength(filename, MAX_FILENAME_LENGTH)) {
    return false;
  }

  if (filename.includes("\0")) {
    return false;
  }

  if (filename === "." || filename === "..") {
    return false;
  }

  if (filename.includes("/") || filename.includes("\\")) {
    return false;
  }

  return true;
}

function detectLanguage(filename) {
  const lower = filename.toLowerCase();

  if (lower.endsWith(".env.example")) {
    return "Environment";
  }

  const extension = getExtension(filename);

  return LANGUAGE_BY_EXTENSION[extension.slice(1)] || "Unknown";
}

async function parseJsonBody(request) {
  const contentType = request.headers.get("content-type") || "";

  if (!contentType.toLowerCase().includes("application/json")) {
    return {
      ok: false,
      error: "Content-Type must be application/json.",
    };
  }

  const contentLength = Number(request.headers.get("content-length") || 0);

  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_SIZE) {
    return {
      ok: false,
      error: "Request body is too large.",
    };
  }

  let rawBody;

  try {
    rawBody = await request.text();
  } catch {
    return {
      ok: false,
      error: "Unable to read request body.",
    };
  }

  if (rawBody.length > MAX_BODY_SIZE) {
    return {
      ok: false,
      error: "Request body is too large.",
    };
  }

  if (!rawBody.trim()) {
    return {
      ok: false,
      error: "Request body is required.",
    };
  }

  try {
    const body = JSON.parse(rawBody);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return {
        ok: false,
        error: "Request body must be an object.",
      };
    }

    return {
      ok: true,
      body,
    };
  } catch {
    return {
      ok: false,
      error: "Invalid JSON request body.",
    };
  }
}

function serializeFile(file) {
  return {
    id: file.id,
    projectId: file.projectId,
    path: file.path,
    filename: file.filename,
    language: file.language,
    content: file.content,
    size: file.size,
    createdAt: file.createdAt,
    updatedAt: file.updatedAt,
  };
}

async function getOwnedProjectFile(userId, projectId, fileId) {
  if (!userId || !projectId || !fileId) {
    return null;
  }

  return prisma.projectFile.findFirst({
    where: ownedProjectFileWhere(userId, projectId, fileId),
  });
}

export async function GET(request, { params }) {
  const requestId = getRequestId();

  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return errorResponse("Authentication required.", 401, requestId);
    }

    const routeParams = await params;

    const projectId = cleanString(routeParams?.id);

    const projectFileId = cleanString(routeParams?.fileId);

    if (!isValidId(projectId) || !isValidId(projectFileId)) {
      return errorResponse("Invalid project or file ID.", 400, requestId);
    }

    const file = await getOwnedProjectFile(userId, projectId, projectFileId);

    if (!file) {
      console.warn(`[Project File API][${requestId}] File not found`);

      return errorResponse("Project file not found.", 404, requestId);
    }

    return jsonResponse(
      {
        success: true,
        file: serializeFile(file),
      },
      200,
      requestId,
    );
  } catch (error) {
    const failure = getDatabaseFailure(
      error,
      "Unable to load the project file.",
    );
    console.error(
      `[Project File API][${requestId}] GET error:`,
      failure.diagnostic,
    );

    return errorResponse(failure.message, failure.status, requestId);
  }
}

export async function PATCH(request, { params }) {
  const requestId = getRequestId();

  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return errorResponse("Authentication required.", 401, requestId);
    }

    const routeParams = await params;

    const projectId = cleanString(routeParams?.id);

    const projectFileId = cleanString(routeParams?.fileId);

    if (!isValidId(projectId) || !isValidId(projectFileId)) {
      return errorResponse("Invalid project or file ID.", 400, requestId);
    }

    const existingFile = await getOwnedProjectFile(
      userId,
      projectId,
      projectFileId,
    );

    if (!existingFile) {
      return errorResponse("Project file not found.", 404, requestId);
    }

    const parsed = await parseJsonBody(request);

    if (!parsed.ok) {
      return errorResponse(parsed.error, 400, requestId);
    }

    const body = parsed.body;

    const allowedFields = new Set(["filename", "path", "language", "content"]);

    const suppliedFields = Object.keys(body);

    const unknownField = suppliedFields.find(
      (field) => !allowedFields.has(field),
    );

    if (unknownField) {
      return errorResponse(`Unknown field: ${unknownField}`, 400, requestId);
    }

    if (!suppliedFields.length) {
      return errorResponse(
        "No fields were provided for update.",
        400,
        requestId,
      );
    }

    let filename = existingFile.filename;

    if (body.filename !== undefined) {
      if (typeof body.filename !== "string") {
        return errorResponse("Filename must be a string.", 400, requestId);
      }

      filename = cleanString(body.filename);

      if (!filename) {
        return errorResponse("Filename is required.", 400, requestId);
      }

      if (!isValidFilename(filename)) {
        return errorResponse("Invalid filename.", 400, requestId);
      }

      if (!isAllowedFilename(filename)) {
        return errorResponse("Unsupported project file type.", 400, requestId);
      }
    }

    let path = existingFile.path;

    if (body.path !== undefined) {
      if (typeof body.path !== "string") {
        return errorResponse("File path must be a string.", 400, requestId);
      }

      path = normalizePath(body.path);

      if (!isValidPath(path)) {
        return errorResponse("Invalid project file path.", 400, requestId);
      }
    }

    const pathParts = path.split("/");

    const pathFilename = pathParts[pathParts.length - 1];

    if (pathFilename !== filename) {
      return errorResponse(
        "Filename must match the final component of the file path.",
        400,
        requestId,
      );
    }

    let content = existingFile.content;

    if (body.content !== undefined) {
      if (typeof body.content !== "string") {
        return errorResponse("File content must be a string.", 400, requestId);
      }

      content = body.content;
    }

    const size = Buffer.byteLength(content, "utf8");

    if (size > MAX_FILE_SIZE) {
      return errorResponse(
        "File content exceeds the 1 MB limit.",
        413,
        requestId,
      );
    }

    const language = detectLanguage(filename);

    if (path !== existingFile.path) {
      const conflictingFile = await prisma.projectFile.findFirst({
        where: {
          projectId,
          path,
          NOT: {
            id: existingFile.id,
          },
        },
        select: {
          id: true,
        },
      });

      if (conflictingFile) {
        return errorResponse(
          "Another project file already uses this path.",
          409,
          requestId,
        );
      }
    }

    let updatedFile;

    try {
      updatedFile = await prisma.projectFile.update({
        where: {
          id: existingFile.id,
        },
        data: {
          filename,
          path,
          language,
          content,
          size,
          updatedAt: new Date(),
        },
      });
    } catch (error) {
      if (error?.code === "P2002") {
        return errorResponse(
          "Another project file already uses this path.",
          409,
          requestId,
        );
      }

      if (error?.code === "P2025") {
        return errorResponse("Project file no longer exists.", 404, requestId);
      }

      throw error;
    }

    return jsonResponse(
      {
        success: true,
        file: serializeFile(updatedFile),
      },
      200,
      requestId,
    );
  } catch (error) {
    const failure = getDatabaseFailure(
      error,
      "Unable to update the project file.",
    );
    console.error(
      `[Project File API][${requestId}] PATCH error:`,
      failure.diagnostic,
    );

    return errorResponse(failure.message, failure.status, requestId);
  }
}

export async function DELETE(request, { params }) {
  const requestId = getRequestId();

  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return errorResponse("Authentication required.", 401, requestId);
    }

    const routeParams = await params;

    const projectId = cleanString(routeParams?.id);

    const projectFileId = cleanString(routeParams?.fileId);

    if (!isValidId(projectId) || !isValidId(projectFileId)) {
      return errorResponse("Invalid project or file ID.", 400, requestId);
    }

    const existingFile = await getOwnedProjectFile(
      userId,
      projectId,
      projectFileId,
    );

    if (!existingFile) {
      return errorResponse("Project file not found.", 404, requestId);
    }

    try {
      await prisma.projectFile.delete({
        where: {
          id: existingFile.id,
        },
      });
    } catch (error) {
      if (error?.code === "P2025") {
        return errorResponse("Project file no longer exists.", 404, requestId);
      }

      throw error;
    }

    return jsonResponse(
      {
        success: true,
        message: "Project file deleted.",
        fileId: existingFile.id,
      },
      200,
      requestId,
    );
  } catch (error) {
    const failure = getDatabaseFailure(
      error,
      "Unable to delete the project file.",
    );
    console.error(
      `[Project File API][${requestId}] DELETE error:`,
      failure.diagnostic,
    );

    return errorResponse(failure.message, failure.status, requestId);
  }
}
