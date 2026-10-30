import assert from "node:assert/strict";
import test from "node:test";

import { buildReportData } from "./reportData.mjs";

test("report totals include each canonical duplicate group once", () => {
  const findings = [
    {
      id: "canonical-1",
      projectId: "project-a",
      title: "SQL injection via buildUserQuery",
      description: "User input is interpolated into SQL.",
      category: "INJECTION",
      severity: "MEDIUM",
      status: "RESOLVED",
      evidence: "Line 10: db.query(userInput)",
      filename: "src/users.js",
    },
    {
      id: "duplicate-1",
      duplicateOfId: "canonical-1",
      projectId: "project-a",
      title: "Potential SQL injection in buildUserQuery",
      description: "The same interpolation allows query manipulation.",
      category: "INJECTION",
      severity: "HIGH",
      status: "OPEN",
      evidence: "Line 10: db.query(userInput)",
      filename: "src/users.js",
    },
    {
      id: "other-project",
      duplicateOfId: "canonical-1",
      projectId: "project-b",
      title: "Distinct project finding",
      description: "A separate project record.",
      category: "INJECTION",
      severity: "LOW",
      status: "OPEN",
      evidence: "Line 11: db.query(other)",
      filename: "src/users.js",
    },
  ];

  const report = buildReportData(findings);
  assert.equal(report.findings.length, 2);
  assert.equal(report.summary.total, 2);
  assert.equal(report.summary.high, 1);
  assert.equal(report.summary.low, 1);
  assert.equal(report.summary.open, 2);
  assert.equal(report.summary.resolved, 0);
});
