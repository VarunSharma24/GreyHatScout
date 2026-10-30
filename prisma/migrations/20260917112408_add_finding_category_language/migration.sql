-- AlterTable
ALTER TABLE "Finding" ADD COLUMN     "category" TEXT NOT NULL DEFAULT 'SECURITY',
ADD COLUMN     "language" TEXT;
