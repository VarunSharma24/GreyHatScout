import { randomUUID } from "crypto";
import { NextResponse } from "next/server";

import { auth } from "../../../../auth";
import { prisma } from "../../../../lib/prisma";
import { getDatabaseFailure } from "../../../../lib/databaseErrorDetails.js";

const MAX_NAME_LENGTH = 100;

function getRequestId(request) {
  const incoming = request.headers.get("x-request-id");

  if (incoming && /^[a-zA-Z0-9._:-]{1,100}$/.test(incoming)) {
    return incoming;
  }

  return randomUUID();
}

function headers(requestId, privateResponse = false) {
  return {
    "Cache-Control": privateResponse
      ? "private, no-store, max-age=0"
      : "no-store",

    "X-Content-Type-Options": "nosniff",
    "X-Request-ID": requestId,
  };
}

export async function GET(request) {
  const requestId = getRequestId(request);
  const startedAt = Date.now();

  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized",
          requestId,
        },
        {
          status: 401,
          headers: headers(requestId),
        },
      );
    }

    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },

      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "User not found",
          requestId,
        },
        {
          status: 404,
          headers: headers(requestId),
        },
      );
    }

    return NextResponse.json(
      {
        success: true,
        user,
        requestId,
      },
      {
        status: 200,
        headers: headers(requestId, true),
      },
    );
  } catch (error) {
    const failure = getDatabaseFailure(
      error,
      "Failed to load account settings.",
    );
    console.error("GreyHatZ account GET error", {
      requestId,
      kind: failure.kind,
      ...failure.diagnostic,
      elapsedMs: Date.now() - startedAt,
    });

    return NextResponse.json(
      {
        success: false,
        error: failure.message,
        requestId,
      },
      {
        status: failure.status,
        headers: headers(requestId),
      },
    );
  }
}

export async function PATCH(request) {
  const requestId = getRequestId(request);
  const startedAt = Date.now();

  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized",
          requestId,
        },
        {
          status: 401,
          headers: headers(requestId),
        },
      );
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid JSON request body",
          requestId,
        },
        {
          status: 400,
          headers: headers(requestId),
        },
      );
    }

    if (body === null || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request body",
          requestId,
        },
        {
          status: 400,
          headers: headers(requestId),
        },
      );
    }

    const allowedFields = new Set(["name"]);

    const unknownFields = Object.keys(body).filter(
      (key) => !allowedFields.has(key),
    );

    if (unknownFields.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Unsupported account setting",
          requestId,
        },
        {
          status: 400,
          headers: headers(requestId),
        },
      );
    }

    if (!Object.prototype.hasOwnProperty.call(body, "name")) {
      return NextResponse.json(
        {
          success: false,
          error: "No changes provided",
          requestId,
        },
        {
          status: 400,
          headers: headers(requestId),
        },
      );
    }

    if (typeof body.name !== "string") {
      return NextResponse.json(
        {
          success: false,
          error: "Name must be a string",
          requestId,
        },
        {
          status: 400,
          headers: headers(requestId),
        },
      );
    }

    const name = body.name.trim();

    if (!name) {
      return NextResponse.json(
        {
          success: false,
          error: "Name cannot be empty",
          requestId,
        },
        {
          status: 400,
          headers: headers(requestId),
        },
      );
    }

    if (name.length > MAX_NAME_LENGTH) {
      return NextResponse.json(
        {
          success: false,
          error: `Name must be ${MAX_NAME_LENGTH} characters or less`,
          requestId,
        },
        {
          status: 400,
          headers: headers(requestId),
        },
      );
    }

    const updatedUser = await prisma.user.update({
      where: {
        id: userId,
      },

      data: {
        name,
      },

      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    console.log("GreyHatZ account updated", {
      requestId,
      userId,
      elapsedMs: Date.now() - startedAt,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Account updated successfully",
        user: updatedUser,
        requestId,
      },
      {
        status: 200,
        headers: headers(requestId, true),
      },
    );
  } catch (error) {
    const failure = getDatabaseFailure(
      error,
      "Failed to update account settings.",
    );
    console.error("GreyHatZ account PATCH error", {
      requestId,
      kind: failure.kind,
      ...failure.diagnostic,
      elapsedMs: Date.now() - startedAt,
    });

    return NextResponse.json(
      {
        success: false,
        error: failure.message,
        requestId,
      },
      {
        status: failure.status,
        headers: headers(requestId),
      },
    );
  }
}
