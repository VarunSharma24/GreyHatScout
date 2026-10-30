import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export const RATE_LIMIT_POLICIES = Object.freeze({
  ai: Object.freeze({ requests: 10, window: "60 s" }),
  analyze: Object.freeze({ requests: 3, window: "300 s" }),
});

export function createRateLimitService({
  env = process.env,
  createLimiter = (policy, endpoint) => {
    const redis = Redis.fromEnv();
    return new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(policy.requests, policy.window),
      prefix: `grey-hat-scout:${endpoint}`,
    });
  },
  logger = console,
} = {}) {
  const limiters = new Map();

  return {
    async limit(userId, endpoint) {
      if (!userId || !RATE_LIMIT_POLICIES[endpoint]) {
        return { status: "unavailable" };
      }

      if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
        return { status: "unavailable" };
      }

      try {
        let limiter = limiters.get(endpoint);
        if (!limiter) {
          limiter = createLimiter(RATE_LIMIT_POLICIES[endpoint], endpoint);
          limiters.set(endpoint, limiter);
        }

        const result = await limiter.limit(userId);
        return result.success
          ? { status: "allowed" }
          : { status: "limited", reset: result.reset };
      } catch (error) {
        logger.error("Rate limit service unavailable", {
          endpoint,
          name: error?.name || "Error",
          code: error?.code || null,
        });
        return { status: "unavailable" };
      }
    },
  };
}

const rateLimitService = createRateLimitService();

export async function checkRateLimit(userId, endpoint) {
  return rateLimitService.limit(userId, endpoint);
}

export function rateLimitResponse(result) {
  if (result.status === "limited") {
    const headers = { "Cache-Control": "private, no-store, max-age=0" };
    if (Number.isFinite(result.reset)) {
      headers["Retry-After"] = String(
        Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
      );
    }
    return Response.json(
      { success: false, error: "Too many requests. Please try again later." },
      { status: 429, headers },
    );
  }

  if (result.status === "unavailable") {
    return Response.json(
      {
        success: false,
        error:
          "The rate limit service is temporarily unavailable. Please try again.",
      },
      {
        status: 503,
        headers: { "Cache-Control": "private, no-store, max-age=0" },
      },
    );
  }

  return null;
}
