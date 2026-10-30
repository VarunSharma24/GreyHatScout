import { auth } from "../../../../auth";
import { prisma } from "../../../../lib/prisma";
import { getDatabaseFailure } from "../../../../lib/databaseErrorDetails.js";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PROJECT_ID_LENGTH = 100;
const MAX_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_BODY_LENGTH = 4096;

const projectSelect = {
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

  findings: {
    where: { duplicateOfId: null },
    take: 20,

    orderBy: {
      createdAt: "desc",
    },

    select: {
      id: true,
      title: true,
      description: true,
      severity: true,
      status: true,
      category: true,
      filename: true,
      createdAt: true,
    },
  },

  files: {
    take: 100,

    orderBy: {
      path: "asc",
    },

    select: {
      id: true,
      filename: true,
      path: true,
      language: true,
      size: true,
    },
  },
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

function getUserId(session) {
  return session?.user?.id || null;
}

async function getOwnedProject(userId, projectId) {
  if (!userId || !projectId) {
    return null;
  }

  return prisma.project.findFirst({
    where: {
      id: projectId,
      ownerId: userId,
    },
    select: projectSelect,
  });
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

  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_LENGTH) {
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

  if (rawBody.length > MAX_BODY_LENGTH) {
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
        error: "Invalid JSON body.",
      };
    }

    return {
      ok: true,
      body,
    };
  } catch {
    return {
      ok: false,
      error: "Invalid JSON body.",
    };
  }
}

export async function GET(request, { params }) {
  const requestId = getRequestId();

  try {
    const session = await auth();
    const userId = getUserId(session);

    if (!userId) {
      return Response.json(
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
      return Response.json(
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
      return Response.json(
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

    return Response.json(
      {
        success: true,
        project,
        findings: project.findings || [],
        files: project.files || [],
      },
      {
        status: 200,
        headers: responseHeaders(requestId),
      },
    );
  } catch (error) {
    const failure = getDatabaseFailure(error, "Unable to load project.");
    console.error(`[Project API][${requestId}] GET error:`, failure.diagnostic);

    return Response.json(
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

export async function PATCH(request, { params }) {
  const requestId = getRequestId();

  try {
    const session = await auth();
    const userId = getUserId(session);

    if (!userId) {
      return Response.json(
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
      return Response.json(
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

    const existingProject = await prisma.project.findFirst({
      where: {
        id: projectId,
        ownerId: userId,
      },

      select: {
        id: true,
        name: true,
        description: true,
        archivedAt: true,
      },
    });

    if (!existingProject) {
      return Response.json(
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

    const parsed = await parseJsonBody(request);

    if (!parsed.ok) {
      return Response.json(
        {
          success: false,
          error: parsed.error,
        },
        {
          status: 400,
          headers: responseHeaders(requestId),
        },
      );
    }

    const body = parsed.body;
    const action =
      typeof body.action === "string" ? body.action.trim().toLowerCase() : "";

    if (action === "archive") {
      const updatedProject = await prisma.project.update({
        where: {
          id: projectId,
        },

        data: {
          archivedAt: existingProject.archivedAt || new Date(),
        },

        select: projectSelect,
      });

      return Response.json(
        {
          success: true,
          project: updatedProject,
        },
        {
          status: 200,
          headers: responseHeaders(requestId),
        },
      );
    }

    if (action === "unarchive") {
      const updatedProject = await prisma.project.update({
        where: {
          id: projectId,
        },

        data: {
          archivedAt: null,
        },

        select: projectSelect,
      });

      return Response.json(
        {
          success: true,
          project: updatedProject,
        },
        {
          status: 200,
          headers: responseHeaders(requestId),
        },
      );
    }

    if (action === "update") {
      const name = typeof body.name === "string" ? body.name.trim() : "";

      const description =
        typeof body.description === "string" ? body.description.trim() : "";

      if (!name) {
        return Response.json(
          {
            success: false,
            error: "Project name is required.",
          },
          {
            status: 400,
            headers: responseHeaders(requestId),
          },
        );
      }

      if (name.length > MAX_NAME_LENGTH) {
        return Response.json(
          {
            success: false,
            error: `Project name must be ${MAX_NAME_LENGTH} characters or less.`,
          },
          {
            status: 400,
            headers: responseHeaders(requestId),
          },
        );
      }

      if (description.length > MAX_DESCRIPTION_LENGTH) {
        return Response.json(
          {
            success: false,
            error: `Project description must be ${MAX_DESCRIPTION_LENGTH} characters or less.`,
          },
          {
            status: 400,
            headers: responseHeaders(requestId),
          },
        );
      }

      const duplicateProject = await prisma.project.findFirst({
        where: {
          ownerId: userId,

          name: {
            equals: name,
            mode: "insensitive",
          },

          archivedAt: null,

          NOT: {
            id: projectId,
          },
        },

        select: {
          id: true,
        },
      });

      if (duplicateProject) {
        return Response.json(
          {
            success: false,
            error: "You already have an active project with this name.",
          },
          {
            status: 409,
            headers: responseHeaders(requestId),
          },
        );
      }

      const updatedProject = await prisma.project.update({
        where: {
          id: projectId,
        },

        data: {
          name,
          description: description || null,
        },

        select: projectSelect,
      });

      return Response.json(
        {
          success: true,
          project: updatedProject,
        },
        {
          status: 200,
          headers: responseHeaders(requestId),
        },
      );
    }

    return Response.json(
      {
        success: false,
        error: "Invalid project action.",
      },
      {
        status: 400,
        headers: responseHeaders(requestId),
      },
    );
  } catch (error) {
    const failure = getDatabaseFailure(error, "Unable to update project.");
    console.error(
      `[Project API][${requestId}] PATCH error:`,
      failure.diagnostic,
    );

    return Response.json(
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

export async function DELETE(request, { params }) {
  const requestId = getRequestId();

  try {
    const session = await auth();
    const userId = getUserId(session);

    if (!userId) {
      return Response.json(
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
      return Response.json(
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

    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        ownerId: userId,
      },

      select: {
        id: true,
      },
    });

    if (!project) {
      return Response.json(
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

    await prisma.project.delete({
      where: {
        id: projectId,
      },
    });

    return Response.json(
      {
        success: true,
      },
      {
        status: 200,
        headers: responseHeaders(requestId),
      },
    );
  } catch (error) {
    const failure = getDatabaseFailure(error, "Unable to delete project.");
    console.error(
      `[Project API][${requestId}] DELETE error:`,
      failure.diagnostic,
    );

    return Response.json(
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
