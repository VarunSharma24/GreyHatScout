import { randomUUID } from "crypto";
import { NextResponse } from "next/server";

import { auth } from "../../../../auth";
import { prisma } from "../../../../lib/prisma";
import { getDatabaseFailure } from "../../../../lib/databaseErrorDetails.js";

const ALLOWED_THEMES = ["dark"];

const ALLOWED_RESPONSE_STYLES = ["concise", "balanced", "detailed"];

const ALLOWED_FIELDS = new Set([
  "theme",
  "compactMode",
  "animations",
  "responseStyle",
  "securityMode",
  "codeExamples",
]);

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

async function getAuthenticatedUser() {
  const session = await auth();

  if (!session?.user?.id) {
    return null;
  }

  return session.user;
}

export async function GET(request) {
  const requestId = getRequestId(request);
  const startedAt = Date.now();

  try {
    const user = await getAuthenticatedUser();

    if (!user) {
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

    let settings = await prisma.userSettings.findUnique({
      where: {
        userId: user.id,
      },

      select: {
        theme: true,
        compactMode: true,
        animations: true,
        responseStyle: true,
        securityMode: true,
        codeExamples: true,
      },
    });

    if (!settings) {
      settings = await prisma.userSettings.create({
        data: {
          userId: user.id,
        },

        select: {
          theme: true,
          compactMode: true,
          animations: true,
          responseStyle: true,
          securityMode: true,
          codeExamples: true,
        },
      });
    }

    return NextResponse.json(
      {
        success: true,
        settings,
        requestId,
      },
      {
        status: 200,
        headers: headers(requestId, true),
      },
    );
  } catch (error) {
    const failure = getDatabaseFailure(error, "Failed to load preferences.");
    console.error("GreyHatZ preferences GET error", {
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
    const user = await getAuthenticatedUser();

    if (!user) {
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

    const unknownFields = Object.keys(body).filter(
      (key) => !ALLOWED_FIELDS.has(key),
    );

    if (unknownFields.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Unsupported preference setting",
          requestId,
        },
        {
          status: 400,
          headers: headers(requestId),
        },
      );
    }

    const data = {};

    if (body.theme !== undefined) {
      if (
        typeof body.theme !== "string" ||
        !ALLOWED_THEMES.includes(body.theme)
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid theme",
            requestId,
          },
          {
            status: 400,
            headers: headers(requestId),
          },
        );
      }

      data.theme = body.theme;
    }

    if (body.compactMode !== undefined) {
      if (typeof body.compactMode !== "boolean") {
        return NextResponse.json(
          {
            success: false,
            error: "compactMode must be a boolean",
            requestId,
          },
          {
            status: 400,
            headers: headers(requestId),
          },
        );
      }

      data.compactMode = body.compactMode;
    }

    if (body.animations !== undefined) {
      if (typeof body.animations !== "boolean") {
        return NextResponse.json(
          {
            success: false,
            error: "animations must be a boolean",
            requestId,
          },
          {
            status: 400,
            headers: headers(requestId),
          },
        );
      }

      data.animations = body.animations;
    }

    if (body.responseStyle !== undefined) {
      if (
        typeof body.responseStyle !== "string" ||
        !ALLOWED_RESPONSE_STYLES.includes(body.responseStyle)
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid response style",
            requestId,
          },
          {
            status: 400,
            headers: headers(requestId),
          },
        );
      }

      data.responseStyle = body.responseStyle;
    }

    if (body.securityMode !== undefined) {
      if (typeof body.securityMode !== "boolean") {
        return NextResponse.json(
          {
            success: false,
            error: "securityMode must be a boolean",
            requestId,
          },
          {
            status: 400,
            headers: headers(requestId),
          },
        );
      }

      data.securityMode = body.securityMode;
    }

    if (body.codeExamples !== undefined) {
      if (typeof body.codeExamples !== "boolean") {
        return NextResponse.json(
          {
            success: false,
            error: "codeExamples must be a boolean",
            requestId,
          },
          {
            status: 400,
            headers: headers(requestId),
          },
        );
      }

      data.codeExamples = body.codeExamples;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "No valid changes provided",
          requestId,
        },
        {
          status: 400,
          headers: headers(requestId),
        },
      );
    }

    const settings = await prisma.userSettings.upsert({
      where: {
        userId: user.id,
      },

      create: {
        userId: user.id,
        ...data,
      },

      update: data,

      select: {
        theme: true,
        compactMode: true,
        animations: true,
        responseStyle: true,
        securityMode: true,
        codeExamples: true,
      },
    });

    console.log("GreyHatZ preferences updated", {
      requestId,
      userId: user.id,
      fields: Object.keys(data),
      elapsedMs: Date.now() - startedAt,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Preferences updated successfully",
        settings,
        requestId,
      },
      {
        status: 200,
        headers: headers(requestId, true),
      },
    );
  } catch (error) {
    const failure = getDatabaseFailure(error, "Failed to update preferences.");
    console.error("GreyHatZ preferences PATCH error", {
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
