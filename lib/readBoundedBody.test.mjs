import assert from "node:assert/strict";
import test from "node:test";

import {
  readBoundedBody,
  readBoundedJson,
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
} from "./readBoundedBody.mjs";

function requestWithStream(chunks) {
  return new Request("http://localhost/api/analyze", {
    method: "POST",
    body: new ReadableStream({
      start(controller) {
        for (const chunk of chunks)
          controller.enqueue(new TextEncoder().encode(chunk));
        controller.close();
      },
    }),
    duplex: "half",
  });
}

test("reads a request body within its byte limit", async () => {
  const request = requestWithStream(['{"source":', '"small"}']);
  const body = await readBoundedBody(request, 32);
  assert.deepEqual(JSON.parse(body), { source: "small" });
});

test("accepts a body exactly at the byte limit and counts UTF-8 bytes", async () => {
  const request = requestWithStream(["é"]);
  assert.equal(request.headers.has("content-length"), false);
  assert.equal(await readBoundedBody(request, 2), "é");
});

test("rejects a multibyte body one byte over the limit", async () => {
  const request = requestWithStream(["é"]);
  await assert.rejects(readBoundedBody(request, 1), RequestBodyTooLargeError);
});

test("rejects malformed JSON after reading a bounded body", async () => {
  const request = requestWithStream(["{bad json"]);
  await assert.rejects(readBoundedJson(request, 32), InvalidJsonBodyError);
});

test("rejects a streamed body over the byte limit before completing the read", async () => {
  let canceled = false;
  const request = new Request("http://localhost/api/analyze", {
    method: "POST",
    body: new ReadableStream({
      pull(controller) {
        controller.enqueue(new TextEncoder().encode("12345"));
      },
      cancel() {
        canceled = true;
      },
    }),
    duplex: "half",
  });

  await assert.rejects(readBoundedBody(request, 4), RequestBodyTooLargeError);
  assert.equal(canceled, true);
});
