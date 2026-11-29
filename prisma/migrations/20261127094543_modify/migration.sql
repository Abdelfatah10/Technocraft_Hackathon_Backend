/*
  Warnings:

  - You are about to drop the column `model` on the `Transcription` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "AudioChunk" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "Transcription" DROP COLUMN "model";
