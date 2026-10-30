import { randomUUID } from "crypto";

import { auth } from "../../../auth";
import { prisma } from "../../../lib/prisma";
import { getDatabaseFailure } from "../../../lib/databaseErrorDetails.js";
import { buildReportData } from "../../../lib/reports/reportData.mjs";
import { generatePdf } from "../../../lib/reports/generatePdf.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PROJECT_ID_LENGTH = 100;
const MAX_REPORT_FINDINGS = 2000;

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

export async function GET(request) {
  const requestId = getRequestId(request);
  const startedAt = Date.now();
  let outputFormat = "json";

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
    const formatValues = searchParams.getAll("format");
    outputFormat = formatValues[0] || "json";

    if (
      formatValues.length > 1 ||
      (outputFormat !== "json" && outputFormat !== "pdf")
    ) {
      return jsonResponse(
        { success: false, error: "Invalid report format.", requestId },
        400,
        requestId,
        true,
      );
    }

    const projectValues = searchParams.getAll("projectId");
    const projectId = projectValues[0]?.trim() || "";

    if (
      projectValues.length > 1 ||
      projectId.length > MAX_PROJECT_ID_LENGTH ||
      (projectId && !/^[a-zA-Z0-9_-]+$/.test(projectId))
    ) {
      return jsonResponse(
        {
          success: false,
          error: "Invalid project.",
          requestId,
        },
        400,
        requestId,
        true,
      );
    }

    let project = null;

    if (projectId) {
      project = await prisma.project.findFirst({
        where: {
          id: projectId,
          ownerId: userId,
        },

        select: {
          id: true,
          name: true,
          description: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!project) {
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

    const findings = await prisma.finding.findMany({
      where: {
        project: {
          ownerId: userId,
        },

        ...(projectId
          ? {
              projectId,
            }
          : {}),
      },

      select: {
        id: true,
        duplicateOfId: true,
        title: true,
        description: true,
        category: true,
        severity: true,
        confidence: true,
        evidence: true,
        recommendation: true,
        impact: true,
        filename: true,
        status: true,
        createdAt: true,
        updatedAt: true,

        project: {
          select: {
            id: true,
            name: true,
            description: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },

      orderBy: [{ createdAt: "desc" }, { id: "asc" }],

      take: MAX_REPORT_FINDINGS + 1,
    });

    if (findings.length > MAX_REPORT_FINDINGS) {
      return jsonResponse(
        {
          success: false,
          error: "This report contains too many findings to generate safely.",
          requestId,
        },
        413,
        requestId,
        true,
      );
    }

    const {
      findings: reportFindings,
      summary,
      risk,
    } = buildReportData(findings);

    const generatedAt = new Date().toISOString();

    const scope = projectId ? "PROJECT" : "ALL_PROJECTS";

    const report = {
      title: "Application Security Report",
      generatedAt,
      scope,
      project: project
        ? {
            id: project.id,
            name: project.name,
            description: project.description,
            createdAt: project.createdAt,
            updatedAt: project.updatedAt,
          }
        : null,
      summary,
      risk,
      findings: reportFindings,
    };

    if (outputFormat === "pdf") {
      const pdf = generatePdf(report);
      const projectSlug =
        (project?.name || "all-projects")
          .normalize("NFKD")
          .replace(/[^a-zA-Z0-9_-]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 60) || "report";
      const date = generatedAt.slice(0, 10);

      console.log("GreyHatZ PDF report generated", {
        requestId,
        userId,
        projectId: projectId || null,
        findingCount: reportFindings.length,
        byteLength: pdf.length,
        elapsedMs: Date.now() - startedAt,
      });

      return new Response(pdf, {
        status: 200,
        headers: {
          ...responseHeaders(requestId),
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="grey-hat-scout-${projectSlug}-${date}.pdf"`,
          "Content-Length": String(pdf.length),
        },
      });
    }

    console.log("GreyHatZ report generated", {
      requestId,
      userId,
      projectId: projectId || null,
      scope,
      findingCount: reportFindings.length,
      riskLevel: risk.level,
      elapsedMs: Date.now() - startedAt,
    });

    return jsonResponse(
      {
        success: true,

        report,

        summary,

        findings: reportFindings,

        scope,

        projectId: projectId || null,

        generatedAt,

        requestId,
      },
      200,
      requestId,
    );
  } catch (error) {
    const failure = getDatabaseFailure(
      error,
      outputFormat === "pdf"
        ? "Unable to generate PDF report."
        : "Unable to generate report data.",
    );
    console.error("GreyHatZ Reports API error", {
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
