import assert from "node:assert/strict";
import test from "node:test";

import {
  aggregateCanonicalFindings,
  canConsolidateFindingPair,
  findingHasSameIdentity,
  generateDuplicateCandidates,
} from "./findingDeduplication.mjs";

function finding(overrides = {}) {
  return {
    id: "finding-1",
    projectId: "project-a",
    filename: "src/users.js",
    category: "INJECTION",
    severity: "HIGH",
    status: "OPEN",
    title: "SQL injection via buildUserQuery",
    description: "Untrusted input is included in the query.",
    evidence: "Line 10: const sql = `SELECT * FROM users WHERE id=${userId}`;",
    recommendation: "Use a parameterized query.",
    lineNumber: 10,
    ...overrides,
  };
}

test("preserves existing deterministic identity behavior", () => {
  assert.equal(findingHasSameIdentity(finding(), finding({ id: "new" })), true);
  assert.equal(
    findingHasSameIdentity(
      finding(),
      finding({ evidence: "Line 10: unrelated()" }),
    ),
    false,
  );
});

test("creates bounded candidates for matching issue evidence and wording", () => {
  const pairs = generateDuplicateCandidates(
    [
      finding({
        id: undefined,
        title: "Potential SQL injection in buildUserQuery",
      }),
    ],
    [finding()],
    { projectId: "project-a", maxPairs: 1 },
  );
  assert.equal(pairs.length, 1);
  assert.equal(pairs[0].candidateId, "finding-1");
});

test("does not generate candidates across projects, files, or categories", () => {
  const incoming = [finding()];
  assert.equal(
    generateDuplicateCandidates(
      incoming,
      [finding({ projectId: "project-b" })],
      {
        projectId: "project-a",
      },
    ).length,
    0,
  );
  assert.equal(
    generateDuplicateCandidates(
      incoming,
      [finding({ filename: "src/admin.js" })],
      {
        projectId: "project-a",
      },
    ).length,
    0,
  );
  assert.equal(
    generateDuplicateCandidates(
      incoming,
      [finding({ category: "DATA_EXPOSURE" })],
      {
        projectId: "project-a",
      },
    ).length,
    0,
  );
});

test("corroborates same-root matches but keeps independent issues separate", () => {
  const original = finding();
  const differentWording = finding({
    id: "new",
    title: "Potential SQL injection in buildUserQuery",
    description: "The user ID is interpolated into SQL.",
    recommendation: "Bind the user ID as a query parameter.",
    lineNumber: 12,
  });
  assert.equal(
    canConsolidateFindingPair(differentWording, original, "SAME_ROOT_CAUSE"),
    true,
  );
  assert.equal(
    canConsolidateFindingPair(
      differentWording,
      original,
      "RELATED_BUT_DISTINCT",
    ),
    false,
  );
  assert.equal(
    canConsolidateFindingPair(
      finding({
        title: "Insecure Authentication Logic",
        category: "AUTHENTICATION_AUTHORIZATION",
      }),
      finding({
        title: "Logging plaintext passwords",
        category: "DATA_EXPOSURE",
      }),
      "SAME_ROOT_CAUSE",
    ),
    false,
  );
});

test("XSS reports require the same function evidence before consolidation", () => {
  const existing = finding({
    category: "INPUT_VALIDATION",
    title: "Cross-Site Scripting via renderWelcome",
    description: "The username is returned as unsanitized HTML.",
    evidence:
      "Line 22: function renderWelcome(name) { return `<h1>${name}</h1>`; }",
  });
  const incoming = finding({
    category: "INPUT_VALIDATION",
    title: "Unsanitized username in HTML",
    description: "A username is directly inserted into an HTML string.",
    evidence: existing.evidence,
    recommendation: "Escape the username before HTML rendering.",
    lineNumber: 22,
  });
  assert.equal(
    canConsolidateFindingPair(incoming, existing, "SAME_ROOT_CAUSE"),
    true,
  );
  assert.equal(
    canConsolidateFindingPair(
      { ...incoming, evidence: "Line 22: unrelated output()" },
      existing,
      "SAME_ROOT_CAUSE",
    ),
    false,
  );
});

test("does not merge different vulnerabilities in the same function", () => {
  const injection = finding({
    title: "SQL injection via buildUserQuery",
    evidence: "Line 10: function buildUserQuery(id) { return db.query(id); }",
  });
  const unsafeErrorHandling = finding({
    title: "Sensitive error details exposed via buildUserQuery",
    description: "The function returns database errors to the caller.",
    evidence:
      "Line 10: function buildUserQuery(id) { catch (error) { return error.message; } }",
  });

  assert.equal(
    canConsolidateFindingPair(
      injection,
      unsafeErrorHandling,
      "SAME_ROOT_CAUSE",
    ),
    false,
  );
});

test("keeps distinct endpoint sets, severities, and resolved or ignored rows separate", () => {
  const base = finding({
    title: "Missing authorization for GET /api/users",
    description: "The endpoint permits access without authorization.",
    evidence: "Line 10: GET /api/users",
  });
  assert.equal(
    canConsolidateFindingPair(
      { ...base, title: "Missing authorization for GET /api/admin" },
      base,
      "SAME_ROOT_CAUSE",
    ),
    false,
  );
  assert.equal(
    canConsolidateFindingPair(
      {
        ...base,
        title: "Endpoints lack authentication and authorization",
        evidence: "Line 10: function checkAccess(request) { return true; }",
      },
      {
        ...base,
        title: "Missing Authentication and Authorization on API Endpoints",
        evidence: "Line 10: function checkAccess(request) { return true; }",
      },
      "SAME_ROOT_CAUSE",
    ),
    false,
  );
  assert.equal(
    canConsolidateFindingPair(
      { ...base, severity: "CRITICAL" },
      base,
      "SAME_ROOT_CAUSE",
    ),
    false,
  );
  for (const status of ["RESOLVED", "IGNORED"]) {
    assert.equal(
      canConsolidateFindingPair(base, { ...base, status }, "SAME_ROOT_CAUSE"),
      false,
    );
  }
  assert.equal(
    canConsolidateFindingPair(
      {
        ...base,
        title: "Insecure Authentication Logic",
        description: "The password verification logic is unsafe.",
      },
      {
        ...base,
        title: "Logging plaintext passwords",
        description: "The password is written to application logs.",
      },
      "SAME_ROOT_CAUSE",
    ),
    false,
  );
});

test("aggregates duplicate groups once while retaining active status and highest severity", () => {
  const canonical = finding({ severity: "MEDIUM", status: "RESOLVED" });
  const duplicate = finding({
    id: "finding-2",
    duplicateOfId: canonical.id,
    severity: "HIGH",
    status: "OPEN",
  });
  const result = aggregateCanonicalFindings([canonical, duplicate]);
  assert.equal(result.length, 1);
  assert.equal(result[0].id, canonical.id);
  assert.equal(result[0].severity, "HIGH");
  assert.equal(result[0].status, "OPEN");
  assert.equal(result[0].duplicateCount, 1);
});
