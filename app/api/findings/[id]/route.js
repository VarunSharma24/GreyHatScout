import { randomUUID } from "crypto";
import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getDatabaseFailure } from "@/lib/databaseErrorDetails.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = ["OPEN", "RESOLVED", "IGNORED"];

const MAX_BODY_SIZE = 2048;
const MAX_FINDING_ID_LENGTH = 100;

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
  return NextResponse.json(payload, {
    status,
    headers: isError ? errorHeaders(requestId) : responseHeaders(requestId),
  });
}

export async function PATCH(request, { params }) {
  const requestId = getRequestId(request);
  const startedAt = Date.now();

  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return jsonResponse(
        {
          success: false,
          error: "Authentication required.",
          requestId,
        },
        401,
        requestId,
        true,
      );
    }

    const resolvedParams = await params;
    const findingId =
      typeof resolvedParams?.id === "string" ? resolvedParams.id.trim() : "";

    if (!findingId || findingId.length > MAX_FINDING_ID_LENGTH) {
      return jsonResponse(
        {
          success: false,
          error: "Invalid finding ID.",
          requestId,
        },
        400,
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
          error: "Invalid JSON body.",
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

    const requestedStatus =
      typeof body.status === "string" ? body.status.trim().toUpperCase() : "";

    if (!ALLOWED_STATUSES.includes(requestedStatus)) {
      return jsonResponse(
        {
          success: false,
          error:
            "Invalid status. Allowed values are OPEN, RESOLVED, or IGNORED.",
          requestId,
        },
        400,
        requestId,
        true,
      );
    }

    /*
     * ========================================================
     * OWNERSHIP CHECK
     * ========================================================
     *
     * Ownership is enforced directly in the query:
     *
     * finding -> project -> ownerId
     *
     * This prevents a user from modifying another user's
     * finding even if they know its ID.
     */

    const finding = await prisma.finding.findFirst({
      where: {
        id: findingId,

        project: {
          ownerId: userId,
        },
      },

      select: {
        id: true,
        status: true,
        fixStatus: true,
        verifiedAt: true,
        projectId: true,
      },
    });

    if (!finding) {
      return jsonResponse(
        {
          success: false,
          error: "Finding not found.",
          requestId,
        },
        404,
        requestId,
        true,
      );
    }

    let fixStatus = finding.fixStatus;
    let verifiedAt = finding.verifiedAt;

    if (requestedStatus === "RESOLVED") {
      fixStatus = "VERIFIED";

      if (finding.status !== "RESOLVED" || !finding.verifiedAt) {
        verifiedAt = new Date();
      }
    } else {
      fixStatus = "NOT_STARTED";
      verifiedAt = null;
    }

    const updatedFinding = await prisma.finding.update({
      where: {
        id: finding.id,
      },

      data: {
        status: requestedStatus,
        fixStatus,
        verifiedAt,
      },

      select: {
        id: true,

        title: true,
        description: true,

        category: true,
        severity: true,
        status: true,

        confidence: true,

        evidence: true,
        recommendation: true,

        filename: true,
        language: true,

        fixExplanation: true,
        originalCode: true,
        patchedCode: true,

        fixStatus: true,
        verifiedAt: true,

        createdAt: true,
        updatedAt: true,

        projectId: true,

        project: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const messages = {
      RESOLVED: "Finding resolved successfully.",

      OPEN: "Finding reopened successfully.",

      IGNORED: "Finding ignored successfully.",
    };

    const message = messages[requestedStatus];

    console.log("GreyHatZ finding status updated", {
      requestId,
      userId,
      findingId,
      projectId: finding.projectId,
      previousStatus: finding.status,
      newStatus: requestedStatus,
      elapsedMs: Date.now() - startedAt,
    });

    return jsonResponse(
      {
        success: true,
        message,
        finding: updatedFinding,
        requestId,
      },
      200,
      requestId,
    );
  } catch (error) {
    const failure = getDatabaseFailure(
      error,
      "Unable to update finding status.",
    );
    console.error("GreyHatZ Finding PATCH error", {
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

export async function DELETE(request, { params }) {
  const requestId = getRequestId(request);
  const startedAt = Date.now();

  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return jsonResponse(
        {
          success: false,
          error: "Authentication required.",
          requestId,
        },
        401,
        requestId,
        true,
      );
    }

    const resolvedParams = await params;
    const findingId =
      typeof resolvedParams?.id === "string" ? resolvedParams.id.trim() : "";

    if (!findingId || findingId.length > MAX_FINDING_ID_LENGTH) {
      return jsonResponse(
        {
          success: false,
          error: "Invalid finding ID.",
          requestId,
        },
        400,
        requestId,
        true,
      );
    }

    /*
     * ========================================================
     * OWNERSHIP CHECK
     * ========================================================
     *
     * Ownership is enforced directly in the query:
     *
     * finding -> project -> ownerId
     *
     * This prevents a user from deleting another user's
     * finding even if they know its ID.
     */

    const finding = await prisma.finding.findFirst({
      where: {
        id: findingId,

        project: {
          ownerId: userId,
        },
      },

      select: {
        id: true,
        projectId: true,
        title: true,
      },
    });

    if (!finding) {
      return jsonResponse(
        {
          success: false,
          error: "Finding not found.",
          requestId,
        },
        404,
        requestId,
        true,
      );
    }

    await prisma.finding.delete({
      where: {
        id: finding.id,
      },
    });

    console.log("GreyHatZ finding deleted", {
      requestId,
      userId,
      findingId,
      projectId: finding.projectId,
      elapsedMs: Date.now() - startedAt,
    });

    return jsonResponse(
      {
        success: true,
        message: "Finding deleted successfully.",
        requestId,
      },
      200,
      requestId,
    );
  } catch (error) {
    const failure = getDatabaseFailure(error, "Unable to delete finding.");
    console.error("GreyHatZ Finding DELETE error", {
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
