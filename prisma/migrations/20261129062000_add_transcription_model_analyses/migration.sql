-- AlterTable
ALTER TABLE "Transcription"
    ADD COLUMN "geminiAnalysis" JSONB,
    ADD COLUMN "localAnalysis" JSONB;
