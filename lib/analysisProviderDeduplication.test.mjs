import assert from "node:assert/strict";
import test from "node:test";

import {
  buildDuplicateClassificationRequest,
  parseDuplicateClassificationResponse,
} from "./analysisProvider.mjs";

test("builds strict bounded duplicate-classification output schema", () => {
  const request = buildDuplicateClassificationRequest({
    model: "openai/gpt-oss-20b",
    pairs: [{ pairId: "pair-0" }],
  });
  assert.equal(request.response_format.json_schema.strict, true);
  assert.equal(request.max_completion_tokens, 1200);
  assert.match(request.messages[0].content, /untrusted data/i);
});

test("accepts only complete classifications for requested candidate pairs", () => {
  const result = parseDuplicateClassificationResponse(
    JSON.stringify({
      pairs: [
        { pairId: "pair-0", classification: "RELATED_BUT_DISTINCT" },
        { pairId: "pair-1", classification: "SAME_ROOT_CAUSE" },
      ],
    }),
    ["pair-0", "pair-1"],
  );
  assert.equal(result.get("pair-0"), "RELATED_BUT_DISTINCT");
  assert.equal(result.get("pair-1"), "SAME_ROOT_CAUSE");
});

test("rejects malformed, unknown, duplicate, and incomplete provider output", () => {
  for (const content of [
    "not json",
    JSON.stringify({
      pairs: [{ pairId: "other", classification: "SAME_ROOT_CAUSE" }],
    }),
    JSON.stringify({
      pairs: [
        { pairId: "pair-0", classification: "SAME_ROOT_CAUSE" },
        { pairId: "pair-0", classification: "DISTINCT" },
      ],
    }),
    JSON.stringify({ pairs: [] }),
    JSON.stringify({
      pairs: [{ pairId: "pair-0", classification: "CONFIDENT" }],
    }),
  ]) {
    assert.throws(() =>
      parseDuplicateClassificationResponse(content, ["pair-0"]),
    );
  }
});
