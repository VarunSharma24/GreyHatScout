import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { auth } from "../../../../../auth";
import { prisma } from "../../../../../lib/prisma";
import { getDatabaseFailure } from "../../../../../lib/databaseErrorDetails.js";

const MAX_PASSWORD_LENGTH = 128;

function getRequestId(request) {
  const incoming = request.headers.get("x-request-id");

  if (incoming && /^[a-zA-Z0-9._:-]{1,100}$/.test(incoming)) {
    return incoming;
  }

  return randomUUID();
}

function headers(requestId) {
  return {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Request-ID": requestId,
  };
}

export async function DELETE(request) {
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

    const allowedFields = new Set(["currentPassword", "confirmation"]);

    const unknownFields = Object.keys(body).filter(
      (key) => !allowedFields.has(key),
    );

    if (unknownFields.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Unsupported account deletion field",
          requestId,
        },
        {
          status: 400,
          headers: headers(requestId),
        },
      );
    }

    const { currentPassword, confirmation } = body;

    if (typeof currentPassword !== "string" || !currentPassword) {
      return NextResponse.json(
        {
          success: false,
          error: "Current password is required",
          requestId,
        },
        {
          status: 400,
          headers: headers(requestId),
        },
      );
    }

    if (currentPassword.length > MAX_PASSWORD_LENGTH) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid password",
          requestId,
        },
        {
          status: 400,
          headers: headers(requestId),
        },
      );
    }

    if (confirmation !== "DELETE") {
      return NextResponse.json(
        {
          success: false,
          error: 'Type "DELETE" to confirm account deletion',
          requestId,
        },
        {
          status: 400,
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
        passwordHash: true,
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

    if (!user.passwordHash) {
      return NextResponse.json(
        {
          success: false,
          error: "Password authentication is unavailable for this account",
          requestId,
        },
        {
          status: 400,
          headers: headers(requestId),
        },
      );
    }

    const passwordValid = await bcrypt.compare(
      currentPassword,
      user.passwordHash,
    );

    if (!passwordValid) {
      return NextResponse.json(
        {
          success: false,
          error: "Incorrect password",
          requestId,
        },
        {
          status: 401,
          headers: headers(requestId),
        },
      );
    }

    await prisma.user.delete({
      where: {
        id: userId,
      },
    });

    console.log("GreyHatZ account deleted", {
      requestId,
      userId,
      elapsedMs: Date.now() - startedAt,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Account deleted successfully",
        requestId,
      },
      {
        status: 200,
        headers: headers(requestId),
      },
    );
  } catch (error) {
    const failure = getDatabaseFailure(error, "Failed to delete account.");
    console.error("GreyHatZ account deletion error", {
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
