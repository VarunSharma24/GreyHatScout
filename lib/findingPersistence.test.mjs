import assert from "node:assert/strict";
import test from "node:test";

import { saveAnalysisFindings } from "./findingPersistence.mjs";

function makeStore(initial = []) {
  const records = initial.map((record) => ({ ...record }));
  let id = 0;
  let tail = Promise.resolve();
  let lockCalls = 0;
  const tx = {
    $executeRaw: async () => {
      lockCalls += 1;
    },
    finding: {
      findMany: async ({ where }) =>
        records.filter(
          (record) =>
            record.projectId === where.projectId &&
            record.filename === where.filename &&
            where.category.in.includes(record.category),
        ),
      findFirst: async ({ where }) =>
        records.find(
          (record) =>
            record.id === where.id && record.projectId === where.projectId,
        ) || null,
      create: async ({ data }) => {
        const record = {
          id: `new-${++id}`,
          ...data,
          createdAt: new Date(),
        };
        records.push(record);
        return record;
      },
    },
  };
  const prisma = {
    $transaction: async (callback) => {
      const previous = tail;
      let release;
      tail = new Promise((resolve) => {
        release = resolve;
      });
      await previous;
      try {
        return await callback(tx);
      } finally {
        release();
      }
    },
  };
  return {
    prisma,
    records,
    get lockCalls() {
      return lockCalls;
    },
  };
}

const incoming = {
  category: "INJECTION",
  title: "Potential SQL injection in buildUserQuery",
  description: "The user ID is interpolated into SQL.",
  severity: "HIGH",
  status: "OPEN",
  evidence: "Line 10: const sql = `SELECT * FROM users WHERE id=${userId}`;",
  lineNumber: 10,
  recommendation: "Bind the user ID as a query parameter.",
  impact: "An attacker may alter the query.",
  confidence: 90,
};

function save(store, findings, duplicateDecisions = new Map()) {
  return saveAnalysisFindings({
    prisma: store.prisma,
    projectId: "project-a",
    filename: "src/users.js",
    language: "JavaScript",
    findings,
    classifyDuplicates: async () => duplicateDecisions,
  });
}

test("repeated scans reuse deterministic findings without resetting status", async () => {
  for (const status of ["RESOLVED", "IGNORED"]) {
    const existing = {
      id: `existing-${status.toLowerCase()}`,
      projectId: "project-a",
      filename: "src/users.js",
      category: "INJECTION",
      title: incoming.title,
      description: incoming.description,
      severity: "HIGH",
      status,
      evidence: incoming.evidence,
      recommendation: incoming.recommendation,
      duplicateOfId: null,
    };
    const store = makeStore([existing]);
    const result = await save(store, [incoming]);
    assert.equal(store.records.length, 1);
    assert.equal(result[0].id, existing.id);
    assert.equal(result[0].status, status);
  }
});

test("persists an AI-confirmed match as a reversible duplicate relation", async () => {
  const existing = {
    id: "canonical-1",
    projectId: "project-a",
    filename: "src/users.js",
    category: "INJECTION",
    title: "SQL injection via buildUserQuery",
    description: "User input is interpolated into the SQL query.",
    severity: "HIGH",
    status: "OPEN",
    evidence: incoming.evidence,
    recommendation: "Use parameterized queries.",
    duplicateOfId: null,
  };
  const store = makeStore([existing]);
  const decision = {
    pairId: "pair-0",
    incomingIndex: 0,
    candidateSource: "existing",
    candidateId: existing.id,
    classification: "SAME_ROOT_CAUSE",
  };
  const result = await save(store, [incoming], new Map([["pair-0", decision]]));
  assert.equal(store.records.length, 2);
  assert.equal(result[0].duplicateOfId, existing.id);
  assert.equal(store.records[0].status, "OPEN");
});

test("concurrent repeated scans serialize and create only one canonical finding", async () => {
  const store = makeStore();
  const [first, second] = await Promise.all([
    save(store, [incoming]),
    save(store, [incoming]),
  ]);
  assert.equal(store.lockCalls, 2);
  assert.equal(store.records.length, 1);
  assert.equal(first[0].id, second[0].id);
});

test("provider classification failures fall back to preserving a separate finding", async () => {
  const store = makeStore();
  const result = await saveAnalysisFindings({
    prisma: store.prisma,
    projectId: "project-a",
    filename: "src/users.js",
    language: "JavaScript",
    findings: [incoming],
    classifyDuplicates: async () => {
      throw new Error("provider timeout");
    },
  });
  assert.equal(store.records.length, 1);
  assert.equal(result[0].duplicateOfId, null);
});
