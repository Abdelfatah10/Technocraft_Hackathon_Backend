import { rm } from "node:fs/promises";
import path from "node:path";

import { Prisma } from "../generated/prisma/index.js";
import prisma from "../config/prisma.js";
import { AUDIO_UPLOAD_DIR } from "../middleware/upload.middleware.js";
import {
    chunkAudioFile,
    CHUNK_DURATION_SECONDS,
} from "../services/audio-chunking.service.js";
import { analyzeTranscription } from "../services/gemini-analysis.service.js";
import { transcribeAudioChunk } from "../services/transcription.service.js";

const POLL_INTERVAL_MS = 10_000;
let workerStarted = false;

const getAudioFilePath = (storageKey) => {
    if (typeof storageKey !== "string" || path.basename(storageKey) !== storageKey) {
        throw new Error("Audio file storage key is invalid");
    }

    const filePath = path.resolve(AUDIO_UPLOAD_DIR, storageKey);
    if (!filePath.startsWith(`${AUDIO_UPLOAD_DIR}${path.sep}`)) {
        throw new Error("Audio file storage key is invalid");
    }
    return filePath;
};

const getChunkFilePath = (storageKey) => {
    if (typeof storageKey !== "string" || path.isAbsolute(storageKey)) {
        throw new Error("Audio chunk storage key is invalid");
    }

    const filePath = path.resolve(AUDIO_UPLOAD_DIR, storageKey);
    if (!filePath.startsWith(`${AUDIO_UPLOAD_DIR}${path.sep}`)) {
        throw new Error("Audio chunk storage key is invalid");
    }
    return filePath;
};

const getStorageKey = (filePath) => path
    .relative(AUDIO_UPLOAD_DIR, filePath)
    .split(path.sep)
    .join("/");

const persistChunks = async (audio, generatedChunks) => {
    const chunkWrites = generatedChunks.map((chunk) => {
        const startTime = (chunk.index - 1) * CHUNK_DURATION_SECONDS;
        const duration = Number.isFinite(audio.duration)
            ? audio.duration
            : chunk.index * CHUNK_DURATION_SECONDS;
        const endTime = Math.max(
            startTime,
            Math.min(chunk.index * CHUNK_DURATION_SECONDS, duration),
        );
        const data = {
            startTime,
            endTime,
            storageKey: getStorageKey(chunk.filePath),
        };

        return prisma.audioChunk.upsert({
            where: {
                audioId_index: { audioId: audio.id, index: chunk.index },
            },
            create: {
                audioId: audio.id,
                index: chunk.index,
                ...data,
            },
            update: data,
        });
    });

    const [, ...savedChunks] = await prisma.$transaction([
        prisma.audioChunk.deleteMany({
            where: { audioId: audio.id, index: { gt: generatedChunks.length } },
        }),
        ...chunkWrites,
    ]);
    return savedChunks;
};

const createAudioChunks = async (audio) => {
    const generated = await chunkAudioFile(
        getAudioFilePath(audio.storageKey),
        path.join(AUDIO_UPLOAD_DIR, "chunks"),
    );
    try {
        return await persistChunks(audio, generated.chunks);
    } catch (error) {
        await rm(generated.outputDirectory, { recursive: true, force: true });
        throw error;
    }
};

const getTranscriptionChunks = async (audio) => {
    const chunks = await prisma.audioChunk.findMany({
        where: { audioId: audio.id },
        orderBy: { index: "asc" },
    });

    if (chunks.length > 0) {
        return chunks;
    }

    return createAudioChunks(audio);
};

const updateProgress = (jobId, progress) => prisma.job.update({
    where: { id: jobId },
    data: { progress },
});

const transcribeChunks = async (job, audio, chunks) => {
    const texts = [];

    for (let index = 0; index < chunks.length; index += 1) {
        const chunk = chunks[index];
        const text = await transcribeAudioChunk({
            ...chunk,
            filePath: getChunkFilePath(chunk.storageKey),
        });

        await prisma.transcriptionChunk.upsert({
            where: { audioChunkId: chunk.id },
            create: { audioChunkId: chunk.id, text },
            update: { text },
        });
        texts.push(text);

        const progress = 20 + Math.floor(((index + 1) / chunks.length) * 70);
        await updateProgress(job.id, progress);
    }

    const text = texts.join(" ").trim();
    await prisma.transcription.upsert({
        where: { audioId: audio.id },
        create: { audioId: audio.id, text },
        update: { text },
    });
    return text;
};

const classifyAndSummarize = async (job, audio, text, progressStart) => {
    await updateProgress(job.id, progressStart);
    const analysis = await analyzeTranscription(text);
    await updateProgress(job.id, progressStart + 3);
    const geminiAnalysis = analysis.geminiAnalysis;

    await prisma.$transaction([
        prisma.classification.upsert({
            where: { audioId: audio.id },
            create: {
                audioId: audio.id,
                category: geminiAnalysis.category,
                confidence: geminiAnalysis.confidence,
                summary: geminiAnalysis.summary,
            },
            update: {
                category: geminiAnalysis.category,
                confidence: geminiAnalysis.confidence,
                summary: geminiAnalysis.summary,
            },
        }),
        prisma.audio.update({
            where: { id: audio.id },
            data: {
                language: geminiAnalysis.language,
                wilayaNumber: geminiAnalysis.wilayaNumber,
                location: geminiAnalysis.location,
            },
        }),
        prisma.transcription.update({
            where: { audioId: audio.id },
            data: {
                conversation: geminiAnalysis.conversation,
                geminiAnalysis: analysis.geminiAnalysis,
                localAnalysis: analysis.localAnalysis ?? Prisma.DbNull,
            },
        }),
    ]);
    await updateProgress(job.id, 98);
};

const completeJob = async (jobId, audioId) => prisma.$transaction([
    prisma.job.update({
        where: { id: jobId },
        data: {
            status: "COMPLETED",
            progress: 100,
            error: null,
            finishedAt: new Date(),
        },
    }),
    prisma.audio.update({
        where: { id: audioId },
        data: { status: "PROCESSED" },
    }),
]);

const failJob = async (job, error) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Job ${job.id} failed:`, error);
    await prisma.$transaction([
        prisma.job.update({
            where: { id: job.id },
            data: {
                status: "FAILED",
                error: message.slice(0, 8_000),
                finishedAt: new Date(),
            },
        }),
        prisma.audio.update({
            where: { id: job.audio.id },
            data: { status: "FAILED" },
        }),
    ]);
};

const runJob = async (job) => {
    try {
        await prisma.audio.update({
            where: { id: job.audio.id },
            data: { status: "PROCESSING" },
        });
        await updateProgress(job.id, 5);

        let chunks = [];
        if (job.type === "FULL_PIPELINE" || job.type === "CHUNKING") {
            chunks = await createAudioChunks(job.audio);
        } else if (job.type === "TRANSCRIPTION") {
            chunks = await getTranscriptionChunks(job.audio);
        } else if (job.type !== "CLASSIFICATION") {
            throw new Error(`No worker is configured for job type "${job.type}"`);
        }

        if (job.type !== "CLASSIFICATION" && chunks.length === 0) {
            throw new Error("Audio chunking produced no chunks");
        }

        if (job.type === "FULL_PIPELINE") {
            const text = await transcribeChunks(job, job.audio, chunks);
            await classifyAndSummarize(job, job.audio, text, 92);
        } else if (job.type === "TRANSCRIPTION") {
            await transcribeChunks(job, job.audio, chunks);
        } else if (job.type === "CLASSIFICATION") {
            const transcription = await prisma.transcription.findUnique({
                where: { audioId: job.audio.id },
                select: { text: true },
            });
            if (!transcription) {
                throw new Error("A transcription is required before classification");
            }
            await classifyAndSummarize(job, job.audio, transcription.text, 40);
        } else {
            await updateProgress(job.id, 95);
        }

        await completeJob(job.id, job.audio.id);
    } catch (error) {
        await failJob(job, error);
    }
};

const processNextQueuedJob = async () => {
    const job = await prisma.job.findFirst({
        where: { status: "QUEUED" },
        orderBy: { createdAt: "asc" },
        include: {
            audio: {
                select: { id: true, storageKey: true, duration: true },
            },
        },
    });

    if (!job) {
        return;
    }

    const claimed = await prisma.job.updateMany({
        where: { id: job.id, status: "QUEUED" },
        data: {
            status: "PROCESSING",
            progress: 0,
            attempts: { increment: 1 },
            startedAt: new Date(),
            finishedAt: null,
            error: null,
        },
    });

    if (claimed.count > 0) {
        await runJob(job);
    }
};

const pollJobs = async () => {
    if (!workerStarted) {
        return;
    }

    try {
        await processNextQueuedJob();
    } catch (error) {
        console.error("Job worker failed to poll queued jobs:", error);
    }

    if (workerStarted) {
        setTimeout(pollJobs, POLL_INTERVAL_MS);
    }
};

export const startJobWorker = () => {
    if (workerStarted) {
        return;
    }

    workerStarted = true;
    void pollJobs();
};
