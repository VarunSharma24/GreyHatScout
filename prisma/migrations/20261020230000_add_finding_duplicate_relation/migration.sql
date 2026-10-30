ALTER TABLE "Finding"
ADD COLUMN "duplicateOfId" TEXT;

CREATE INDEX "Finding_projectId_duplicateOfId_idx"
ON "Finding"("projectId", "duplicateOfId");

ALTER TABLE "Finding"
ADD CONSTRAINT "Finding_duplicateOfId_fkey"
FOREIGN KEY ("duplicateOfId") REFERENCES "Finding"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
