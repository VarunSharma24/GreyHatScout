import assert from "node:assert/strict";
import test from "node:test";

import { createRateLimitService, rateLimitResponse } from "./rateLimit.mjs";

const configuredEnv = {
  UPSTASH_REDIS_REST_URL: "https://redis.example.test",
  UPSTASH_REDIS_REST_TOKEN: "test-token",
};

function makeService() {
  const counts = new Map();
  const createLimiter = (policy, endpoint) => ({
    async limit(userId) {
      const key = `${endpoint}:${userId}`;
      const count = (counts.get(key) || 0) + 1;
      counts.set(key, count);
      return {
        success: count <= policy.requests,
        reset: Date.now() + 60_000,
      };
    },
  });
  return {
    service: createRateLimitService({ env: configuredEnv, createLimiter }),
    counts,
  };
}

test("allows authenticated requests below each endpoint limit", async () => {
  const { service } = makeService();
  assert.deepEqual(await service.limit("user-a", "ai"), { status: "allowed" });
  assert.deepEqual(await service.limit("user-a", "analyze"), {
    status: "allowed",
  });
});

test("returns 429 once a user's endpoint quota is exhausted", async () => {
  const { service } = makeService();
  let providerCalls = 0;
  for (let i = 0; i < 10; i += 1) {
    assert.equal((await service.limit("user-a", "ai")).status, "allowed");
  }
  const denied = await service.limit("user-a", "ai");
  const response = rateLimitResponse(denied);
  if (!response) providerCalls += 1;
  assert.equal(response.status, 429);
  assert.equal(providerCalls, 0);
});

test("keeps quotas independent by authenticated user and endpoint", async () => {
  const { service } = makeService();
  for (let i = 0; i < 10; i += 1) await service.limit("user-a", "ai");
  assert.equal((await service.limit("user-a", "ai")).status, "limited");
  assert.equal((await service.limit("user-b", "ai")).status, "allowed");
  assert.equal((await service.limit("user-a", "analyze")).status, "allowed");
  for (let i = 1; i < 3; i += 1) {
    assert.equal((await service.limit("user-a", "analyze")).status, "allowed");
  }
  assert.equal((await service.limit("user-a", "analyze")).status, "limited");
});

test("does not consume a quota when no authenticated user ID is supplied", async () => {
  let calls = 0;
  const service = createRateLimitService({
    env: configuredEnv,
    createLimiter: () => ({
      limit: async () => {
        calls += 1;
        return { success: true };
      },
    }),
  });
  assert.equal((await service.limit(null, "ai")).status, "unavailable");
  assert.equal(calls, 0);
  assert.equal((await service.limit("user-a", "ai")).status, "allowed");
  assert.equal(calls, 1);
});

test("returns controlled 503 when Redis fails and does not retry as allowed", async () => {
  let logged;
  const service = createRateLimitService({
    env: configuredEnv,
    createLimiter: () => ({
      limit: async () => {
        throw new Error("private detail");
      },
    }),
    logger: { error: (...args) => (logged = args) },
  });
  assert.equal(
    rateLimitResponse(await service.limit("user-a", "analyze")).status,
    503,
  );
  assert.deepEqual(logged, [
    "Rate limit service unavailable",
    { endpoint: "analyze", name: "Error", code: null },
  ]);
});

test("each missing Redis variable returns 503 without initializing Redis", async () => {
  for (const env of [
    { UPSTASH_REDIS_REST_TOKEN: "test-token" },
    { UPSTASH_REDIS_REST_URL: "https://redis.example.test" },
  ]) {
    let initialized = false;
    const service = createRateLimitService({
      env,
      createLimiter: () => {
        initialized = true;
        throw new Error("should not initialize");
      },
    });
    assert.equal(
      rateLimitResponse(await service.limit("user-a", "ai")).status,
      503,
    );
    assert.equal(initialized, false);
  }
});

test("sets a positive Retry-After based on the provided reset time", () => {
  const response = rateLimitResponse({
    status: "limited",
    reset: Date.now() + 2500,
  });
  assert.equal(response.status, 429);
  assert.ok(Number(response.headers.get("Retry-After")) >= 1);
  assert.match(response.headers.get("Retry-After"), /^\d+$/);
});

test("omits Retry-After when the reset time is unavailable", () => {
  const response = rateLimitResponse({ status: "limited" });
  assert.equal(response.status, 429);
  assert.equal(response.headers.has("Retry-After"), false);
});
