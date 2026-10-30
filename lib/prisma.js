import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis;

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL environment variable is not configured.");
}

const adapter = new PrismaPg({
  connectionString: databaseUrl,

  connectionTimeoutMillis: 30000,
  idleTimeoutMillis: 30000,

  /*
   * Keep the pool intentionally small.
   * Neon/serverless environments can create many
   * application instances, so uncontrolled pools can
   * exhaust database connections.
   */
  max: 5,
});

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
