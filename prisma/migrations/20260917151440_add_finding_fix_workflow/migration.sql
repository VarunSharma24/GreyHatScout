-- AlterTable
ALTER TABLE "Finding" ADD COLUMN     "fixExplanation" TEXT,
ADD COLUMN     "fixStatus" TEXT NOT NULL DEFAULT 'NOT_STARTED',
ADD COLUMN     "originalCode" TEXT,
ADD COLUMN     "patchedCode" TEXT,
ADD COLUMN     "verifiedAt" TIMESTAMP(3);
