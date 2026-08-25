-- AlterTable
ALTER TABLE "Event" ADD COLUMN "pageDraft" JSONB,
ADD COLUMN "modules" JSONB;

-- AlterTable
ALTER TABLE "Form" ADD COLUMN "publishedSchema" JSONB;

-- AlterTable
ALTER TABLE "FormSubmission" ADD COLUMN "version" INTEGER;

-- Existing published pages keep a draft copy so the editor does not mutate live schema.
UPDATE "Event" SET "pageDraft" = "pageSchema" WHERE "pageSchema" IS NOT NULL AND "pageDraft" IS NULL;
