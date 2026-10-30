import { randomUUID } from "crypto";

import { auth } from "../../../auth";
import { prisma } from "../../../lib/prisma";
import { getDatabaseFailure } from "../../../lib/databaseErrorDetails.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_SEARCH_LENGTH = 100;
const MAX_BODY_SIZE = 4096;

function getRequestId(request) {
  const incoming = request.headers.get("x-request-id");

  if (incoming && /^[a-zA-Z0-9._:-]{1,100}$/.test(incoming)) {
    return incoming;
  }

  return randomUUID();
}

function responseHeaders(requestId) {
  return {
    "Cache-Control": "private, no-store, max-age=0",

    "X-Content-Type-Options": "nosniff",

    "X-Request-ID": requestId,
  };
}

function errorHeaders(requestId) {
  return {
    "Cache-Control": "no-store, max-age=0",

    "X-Content-Type-Options": "nosniff",

    "X-Request-ID": requestId,
  };
}

function jsonResponse(payload, status, requestId, isError = false) {
  return Response.json(payload, {
    status,
    headers: isError ? errorHeaders(requestId) : responseHeaders(requestId),
  });
}

function normalizeText(value) {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim().replace(/\s+/g, " ");
}

export async function GET(request) {
  const requestId = getRequestId(request);

  const startedAt = Date.now();

  try {
    const session = await auth();

    const userId = session?.user?.id;

    if (!userId) {
      return jsonResponse(
        {
          success: false,
          error: "Unauthorized.",
          requestId,
        },
        401,
        requestId,
        true,
      );
    }

    const { searchParams } = new URL(request.url);

    const search = normalizeText(searchParams.get("search"));

    if (search.length > MAX_SEARCH_LENGTH) {
      return jsonResponse(
        {
          success: false,
          error: `Search query must be ${MAX_SEARCH_LENGTH} characters or less.`,
          requestId,
        },
        400,
        requestId,
        true,
      );
    }

    const archivedParam = searchParams.get("archived");

    const archived = archivedParam === "true";

    /*
     * ========================================================
     * DATABASE
     * ========================================================
     *
     * ownerId is part of the query itself.
     * This prevents cross-user project access.
     */

    const projects = await prisma.project.findMany({
      where: {
        ownerId: userId,

        archivedAt: archived
          ? {
              not: null,
            }
          : null,

        ...(search
          ? {
              OR: [
                {
                  name: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
                {
                  description: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
              ],
            }
          : {}),
      },

      orderBy: {
        updatedAt: "desc",
      },

      select: {
        id: true,
        name: true,
        description: true,
        archivedAt: true,
        createdAt: true,
        updatedAt: true,

        _count: {
          select: {
            findings: { where: { duplicateOfId: null } },
            files: true,
          },
        },
      },
    });

    console.log("GreyHatZ projects loaded", {
      requestId,
      userId,
      count: projects.length,
      archived,
      search: search ? "provided" : "none",
      elapsedMs: Date.now() - startedAt,
    });

    return jsonResponse(
      {
        success: true,
        projects,
        requestId,
      },
      200,
      requestId,
    );
  } catch (error) {
    const failure = getDatabaseFailure(error, "Failed to load projects.");
    console.error("GreyHatZ Projects GET error", {
      requestId,
      kind: failure.kind,
      ...failure.diagnostic,
      elapsedMs: Date.now() - startedAt,
    });

    return jsonResponse(
      {
        success: false,
        error: failure.message,
        requestId,
      },
      failure.status,
      requestId,
      true,
    );
  }
}

export async function POST(request) {
  const requestId = getRequestId(request);

  const startedAt = Date.now();

  try {
    const session = await auth();

    const userId = session?.user?.id;

    if (!userId) {
      return jsonResponse(
        {
          success: false,
          error: "Unauthorized.",
          requestId,
        },
        401,
        requestId,
        true,
      );
    }

    const contentLength = request.headers.get("content-length");

    if (
      contentLength &&
      Number.isFinite(Number(contentLength)) &&
      Number(contentLength) > MAX_BODY_SIZE
    ) {
      return jsonResponse(
        {
          success: false,
          error: "Request body is too large.",
          requestId,
        },
        413,
        requestId,
        true,
      );
    }

    const contentType = request.headers.get("content-type") || "";

    if (!contentType.toLowerCase().includes("application/json")) {
      return jsonResponse(
        {
          success: false,
          error: "Request must use JSON.",
          requestId,
        },
        415,
        requestId,
        true,
      );
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return jsonResponse(
        {
          success: false,
          error: "Invalid request body.",
          requestId,
        },
        400,
        requestId,
        true,
      );
    }

    if (body === null || typeof body !== "object" || Array.isArray(body)) {
      return jsonResponse(
        {
          success: false,
          error: "Invalid request body.",
          requestId,
        },
        400,
        requestId,
        true,
      );
    }

    const name = normalizeText(body.name);

    const description = normalizeText(body.description);

    if (!name) {
      return jsonResponse(
        {
          success: false,
          error: "Project name is required.",
          requestId,
        },
        400,
        requestId,
        true,
      );
    }

    if (name.length > MAX_NAME_LENGTH) {
      return jsonResponse(
        {
          success: false,
          error: "Project name is too long.",
          requestId,
        },
        400,
        requestId,
        true,
      );
    }

    if (description.length > MAX_DESCRIPTION_LENGTH) {
      return jsonResponse(
        {
          success: false,
          error: "Project description is too long.",
          requestId,
        },
        400,
        requestId,
        true,
      );
    }

    const existingProject = await prisma.project.findFirst({
      where: {
        ownerId: userId,

        name: {
          equals: name,
          mode: "insensitive",
        },

        archivedAt: null,
      },

      select: {
        id: true,
      },
    });

    if (existingProject) {
      return jsonResponse(
        {
          success: false,
          error: "You already have an active project with this name.",
          requestId,
        },
        409,
        requestId,
        true,
      );
    }

    const project = await prisma.project.create({
      data: {
        name,
        description: description || null,
        ownerId: userId,
      },

      select: {
        id: true,
        name: true,
        description: true,
        archivedAt: true,
        createdAt: true,
        updatedAt: true,

        _count: {
          select: {
            findings: true,
            files: true,
          },
        },
      },
    });

    console.log("GreyHatZ project created", {
      requestId,
      userId,
      projectId: project.id,
      elapsedMs: Date.now() - startedAt,
    });

    return jsonResponse(
      {
        success: true,
        project,
        requestId,
      },
      201,
      requestId,
    );
  } catch (error) {
    const failure = getDatabaseFailure(error, "Failed to create project.");
    console.error("GreyHatZ Projects POST error", {
      requestId,
      kind: failure.kind,
      ...failure.diagnostic,
      elapsedMs: Date.now() - startedAt,
    });

    return jsonResponse(
      {
        success: false,
        error: failure.message,
        requestId,
      },
      failure.status,
      requestId,
      true,
    );
  }
}
