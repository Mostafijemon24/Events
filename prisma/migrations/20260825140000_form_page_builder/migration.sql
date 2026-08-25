-- AlterTable
ALTER TABLE "Event" ADD COLUMN "pageSchema" JSONB,
ADD COLUMN "pagePublished" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Form" ADD COLUMN "slug" TEXT,
ADD COLUMN "steps" JSONB,
ADD COLUMN "publishedVersion" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "publishedAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "Form_workspaceId_slug_key" ON "Form"("workspaceId", "slug");
