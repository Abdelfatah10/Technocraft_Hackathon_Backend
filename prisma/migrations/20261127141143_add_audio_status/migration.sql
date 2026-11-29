-- CreateEnum
CREATE TYPE "AudioStatus" AS ENUM ('UPLOADED', 'PROCESSING', 'PROCESSED', 'FAILED');

-- AlterTable
ALTER TABLE "Audio" ADD COLUMN     "status" "AudioStatus" NOT NULL DEFAULT 'UPLOADED';
