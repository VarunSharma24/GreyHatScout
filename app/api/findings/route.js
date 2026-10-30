import { randomUUID } from "crypto";
import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getDatabaseFailure } from "@/lib/databaseErrorDetails.js";
import { normalizeStoredFindings } from "@/lib/findingCategory.mjs";
import { aggregateCanonicalFindings } from "@/lib/findingDeduplication.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL", "INFO"];

const ALLOWED_STATUSES = ["OPEN", "RESOLVED", "IGNORED"];

const MAX_SEARCH_LENGTH = 100;
const MAX_PROJECT_ID_LENGTH = 100;
const MAX_RESULTS = 2000;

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

function normalizeQueryValue(value) {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

function buildSummary(findings) {
  const summary = {
    total: findings.length,

    open: 0,
    resolved: 0,
    ignored: 0,

    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    info: 0,

    verified: 0,
  };

  for (const finding of findings) {
    const status = String(finding.status || "").toUpperCase();

    const severity = String(finding.severity || "").toUpperCase();

    if (status === "OPEN") {
      summary.open += 1;
    } else if (status === "RESOLVED") {
      summary.resolved += 1;
    } else if (status === "IGNORED") {
      summary.ignored += 1;
    }

    if (severity === "CRITICAL") {
      summary.critical += 1;
    } else if (severity === "HIGH") {
      summary.high += 1;
    } else if (severity === "MEDIUM") {
      summary.medium += 1;
    } else if (severity === "LOW") {
      summary.low += 1;
    } else if (severity === "INFO") {
      summary.info += 1;
    }

    if (finding.fixStatus === "VERIFIED") {
      summary.verified += 1;
    }
  }

  return summary;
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
          error: "Authentication required.",
          requestId,
        },
        401,
        requestId,
        true,
      );
    }

    const { searchParams } = new URL(request.url);

    const severityParam = normalizeQueryValue(
      searchParams.get("severity"),
    ).toUpperCase();

    const statusParam = normalizeQueryValue(
      searchParams.get("status"),
    ).toUpperCase();

    const searchParam = normalizeQueryValue(searchParams.get("search"));

    const projectIdParam = normalizeQueryValue(searchParams.get("projectId"));

    if (severityParam && !ALLOWED_SEVERITIES.includes(severityParam)) {
      return jsonResponse(
        {
          success: false,
          error: "Invalid severity filter.",
          requestId,
        },
        400,
        requestId,
        true,
      );
    }

    if (statusParam && !ALLOWED_STATUSES.includes(statusParam)) {
      return jsonResponse(
        {
          success: false,
          error: "Invalid status filter.",
          requestId,
        },
        400,
        requestId,
        true,
      );
    }

    if (searchParam.length > MAX_SEARCH_LENGTH) {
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

    if (projectIdParam.length > MAX_PROJECT_ID_LENGTH) {
      return jsonResponse(
        {
          success: false,
          error: "Invalid project filter.",
          requestId,
        },
        400,
        requestId,
        true,
      );
    }

    let filteredProject = null;

    if (projectIdParam) {
      filteredProject = await prisma.project.findFirst({
        where: {
          id: projectIdParam,
          ownerId: userId,
        },
        select: {
          id: true,
          name: true,
        },
      });

      if (!filteredProject) {
        return jsonResponse(
          {
            success: false,
            error: "Project not found.",
            requestId,
          },
          404,
          requestId,
          true,
        );
      }
    }

    /*
     * ========================================================
     * OWNER-SCOPED QUERY
     * ========================================================
     *
     * Findings belong to projects.
     *
     * The project owner is therefore included directly
     * in the database query so another user cannot retrieve
     * findings from a project they do not own.
     */

    const where = {
      project: {
        ownerId: userId,
      },

      ...(projectIdParam
        ? {
            projectId: projectIdParam,
          }
        : {}),

      ...(severityParam
        ? {
            severity: severityParam,
          }
        : {}),

      ...(statusParam
        ? {
            status: statusParam,
          }
        : {}),

      ...(searchParam
        ? {
            OR: [
              {
                title: {
                  contains: searchParam,
                  mode: "insensitive",
                },
              },
              {
                description: {
                  contains: searchParam,
                  mode: "insensitive",
                },
              },
              {
                filename: {
                  contains: searchParam,
                  mode: "insensitive",
                },
              },
              {
                category: {
                  contains: searchParam,
                  mode: "insensitive",
                },
              },
              {
                language: {
                  contains: searchParam,
                  mode: "insensitive",
                },
              },
            ],
          }
        : {}),
    };

    const findings = await prisma.finding.findMany({
      where,

      orderBy: {
        createdAt: "desc",
      },

      take: MAX_RESULTS,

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
        impact: true,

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
        duplicateOfId: true,

        project: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const normalizedFindings = normalizeStoredFindings(findings);
    const summary = buildSummary(
      aggregateCanonicalFindings(normalizedFindings),
    );

    console.log("GreyHatZ findings loaded", {
      requestId,
      userId,
      count: findings.length,
      severity: severityParam || "ALL",
      status: statusParam || "ALL",
      search: searchParam ? "provided" : "none",
      projectId: projectIdParam || "ALL",
      elapsedMs: Date.now() - startedAt,
    });

    return jsonResponse(
      {
        success: true,
        findings: normalizedFindings,
        summary,
        project: filteredProject,
        requestId,
      },
      200,
      requestId,
    );
  } catch (error) {
    const failure = getDatabaseFailure(
      error,
      "Unable to load security findings.",
    );
    console.error("GreyHatZ Findings GET error", {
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
