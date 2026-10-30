import { auth } from "../../../../auth";
import { prisma } from "../../../../lib/prisma";

const MAX_MESSAGES = 10;

function json(data, options = {}) {
  return Response.json(data, {
    ...options,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      ...(options.headers || {}),
    },
  });
}

function sortMessagesChronologically(messages) {
  return [...messages].sort((a, b) => {
    const timeA = a?.createdAt ? new Date(a.createdAt).getTime() : 0;

    const timeB = b?.createdAt ? new Date(b.createdAt).getTime() : 0;

    if (timeA !== timeB) {
      return timeA - timeB;
    }

    /*
     * Legacy compatibility:
     *
     * Older user/assistant pairs may have identical
     * createdAt values. SQL does not guarantee their
     * order, so explicitly keep the user question
     * before the assistant answer.
     */
    if (a?.role !== b?.role) {
      return a?.role === "user" ? -1 : 1;
    }

    return String(a?.id || "").localeCompare(String(b?.id || ""));
  });
}

export async function GET(request, context) {
  const requestId = request.headers.get("x-request-id") || crypto.randomUUID();

  try {
    const session = await auth();

    if (!session?.user?.id) {
      return json(
        {
          success: false,
          error: "Authentication required.",
          requestId,
        },
        { status: 401 },
      );
    }

    const params = await context.params;
    const conversationId =
      typeof params?.id === "string" ? params.id.trim() : "";

    if (!conversationId) {
      return json(
        {
          success: false,
          error: "Conversation ID is required.",
          requestId,
        },
        { status: 400 },
      );
    }

    /*
     * The conversation must belong to the authenticated user.
     *
     * This prevents users from requesting another user's
     * conversation simply by knowing its ID.
     */
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        userId: session.user.id,
      },
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!conversation) {
      return json(
        {
          success: false,
          error: "Conversation not found.",
          requestId,
        },
        { status: 404 },
      );
    }

    /*
     * IMPORTANT:
     *
     * We do NOT load the entire conversation.
     *
     * The database first gets the newest 10 messages.
     * Then we reverse/sort those 10 messages into
     * chronological order for the UI.
     *
     * Example:
     *
     * DB:
     *   A5
     *   Q5
     *   A4
     *   Q4
     *   ...
     *
     * API:
     *   Q1
     *   A1
     *   Q2
     *   A2
     *   ...
     *   Q5
     *   A5
     */
    const messages = await prisma.aIMessage.findMany({
      where: {
        conversationId: conversation.id,
        userId: session.user.id,
      },

      orderBy: {
        createdAt: "desc",
      },

      take: MAX_MESSAGES,

      select: {
        id: true,
        role: true,
        content: true,
        contextSnapshot: true,
        createdAt: true,
      },
    });

    const orderedMessages = sortMessagesChronologically(messages);

    return json({
      success: true,

      conversation: {
        id: conversation.id,
        title: conversation.title,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,

        messages: orderedMessages,
      },

      messageLimit: MAX_MESSAGES,

      messageCount: orderedMessages.length,

      requestId,
    });
  } catch (error) {
    console.error("Conversation GET error:", {
      requestId,
      name: error?.name,
      message: error?.message,
      code: error?.code,
    });

    return json(
      {
        success: false,
        error: "Unable to load the conversation.",
        requestId,
      },
      { status: 500 },
    );
  }
}
