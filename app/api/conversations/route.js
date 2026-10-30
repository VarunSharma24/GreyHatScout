import { randomUUID } from "crypto";

import { auth } from "../../../auth";
import { prisma } from "../../../lib/prisma";

const MAX_CONVERSATIONS = 50;
const MAX_TITLE_LENGTH = 80;

const DEFAULT_TITLE = "New Conversation";

function getRequestId(request) {
  const incoming = request.headers.get("x-request-id");

  if (incoming && /^[a-zA-Z0-9._:-]{1,100}$/.test(incoming)) {
    return incoming;
  }

  return randomUUID();
}

function securityHeaders(requestId) {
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
    headers: isError ? errorHeaders(requestId) : securityHeaders(requestId),
  });
}

function safeErrorDetails(error) {
  return {
    name: error?.name || "UnknownError",
    message: error?.message || "Unknown error",
    code: error?.code || null,
    status: error?.status || null,
  };
}

function normalizeTitle(value) {
  if (typeof value !== "string") {
    return null;
  }

  const title = value.trim().replace(/\s+/g, " ");

  if (!title) {
    return DEFAULT_TITLE;
  }

  return title.slice(0, MAX_TITLE_LENGTH);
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

    const conversations = await prisma.conversation.findMany({
      where: {
        userId,
      },

      orderBy: {
        updatedAt: "desc",
      },

      take: MAX_CONVERSATIONS,

      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,

        _count: {
          select: {
            messages: true,
          },
        },
      },
    });

    console.log("GreyHatZ conversations loaded", {
      requestId,
      userId,
      count: conversations.length,
      elapsedMs: Date.now() - startedAt,
    });

    return jsonResponse(
      {
        success: true,
        conversations,
        requestId,
      },
      200,
      requestId,
    );
  } catch (error) {
    console.error("GreyHatZ Conversations GET error", {
      requestId,
      ...safeErrorDetails(error),
      elapsedMs: Date.now() - startedAt,
    });

    return jsonResponse(
      {
        success: false,
        error: "Unable to load conversations.",
        requestId,
      },
      500,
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

    let body;

    try {
      body = await request.json();
    } catch {
      return jsonResponse(
        {
          success: false,
          error: "Invalid JSON request.",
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

    let title = DEFAULT_TITLE;

    if (Object.prototype.hasOwnProperty.call(body, "title")) {
      const normalizedTitle = normalizeTitle(body.title);

      if (normalizedTitle === null) {
        return jsonResponse(
          {
            success: false,
            error: "Title must be a string.",
            requestId,
          },
          400,
          requestId,
          true,
        );
      }

      title = normalizedTitle;
    }

    const conversation = await prisma.conversation.create({
      data: {
        userId,
        title,
      },

      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    console.log("GreyHatZ conversation created", {
      requestId,
      userId,
      conversationId: conversation.id,
      elapsedMs: Date.now() - startedAt,
    });

    return jsonResponse(
      {
        success: true,
        conversation,
        requestId,
      },
      201,
      requestId,
    );
  } catch (error) {
    console.error("GreyHatZ Conversations POST error", {
      requestId,
      ...safeErrorDetails(error),
      elapsedMs: Date.now() - startedAt,
    });

    return jsonResponse(
      {
        success: false,
        error: "Unable to create conversation.",
        requestId,
      },
      500,
      requestId,
      true,
    );
  }
}
