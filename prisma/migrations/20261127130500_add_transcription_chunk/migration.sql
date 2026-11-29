-- CreateTable
CREATE TABLE "TranscriptionChunk" (
    "id" TEXT NOT NULL,
    "audioChunkId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TranscriptionChunk_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TranscriptionChunk_audioChunkId_key" ON "TranscriptionChunk"("audioChunkId");

-- AddForeignKey
ALTER TABLE "TranscriptionChunk" ADD CONSTRAINT "TranscriptionChunk_audioChunkId_fkey" FOREIGN KEY ("audioChunkId") REFERENCES "AudioChunk"("id") ON DELETE CASCADE ON UPDATE CASCADE;
