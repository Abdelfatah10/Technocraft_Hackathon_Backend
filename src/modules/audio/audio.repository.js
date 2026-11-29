import prisma from "../../config/prisma.js";
import { recordAuditLog } from "../../services/audit-log.service.js";

export const createAudio = (data) => prisma.$transaction(async (tx) => {
    const audio = await tx.audio.create({ data });
    const job = await tx.job.create({
        data: { audioId: audio.id, type: "FULL_PIPELINE" },
    });
    await recordAuditLog({
        userId: data.uploadedById,
        action: "audio.upload",
        message: "Audio uploaded",
        metadata: { audioId: audio.id, filename: audio.filename, size: audio.size },
    }, tx);
    await recordAuditLog({
        userId: data.uploadedById,
        action: "job.create",
        message: "Audio processing job created",
        metadata: { jobId: job.id, audioId: audio.id, type: job.type },
    }, tx);
    return audio;
});

export const findAudioById = (id) => prisma.audio.findUnique({
    where: { id },
    include: {
        uploadedBy: { select: { id: true, name: true } },
        transcription: {
            select: {
                id: true,
                text: true,
                conversation: true,
                geminiAnalysis: true,
                createdAt: true,
            },
        },
        classification: {
            select: { id: true, category: true, confidence: true, summary: true, createdAt: true },
        },
        jobs: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { id: true, status: true, progress: true, createdAt: true, finishedAt: true },
        },
    },
});

export const findOwnedAudio = (id, uploadedById) => prisma.audio.findFirst({
    where: { id, uploadedById },
});

const getAudioWhere = ({ search, status, language, classification }) => ({
    ...(search && {
        filename: { contains: search, mode: "insensitive" },
    }),
    ...(status && { status }),
    ...(language && { language }),
    ...(classification && {
        classification: { is: { category: classification } },
    }),
});

export const listAudios = ({ page, limit, search, status, language, classification }) => {
    const where = getAudioWhere({ search, status, language, classification });
    return prisma.$transaction([
        prisma.audio.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * limit,
            take: limit,
            include: {
                uploadedBy: { select: { id: true, name: true } },
                transcription: { select: { id: true, createdAt: true } },
                classification: {
                    select: {
                        id: true,
                        category: true,
                        confidence: true,
                        summary: true,
                        createdAt: true,
                    },
                },
            },
        }),
        prisma.audio.count({ where }),
    ]);
};

export const getAudioStats = () => prisma.$transaction([
    prisma.audio.count(),
    prisma.audio.count({
        where: {
            transcription: { isNot: null },
            classification: { isNot: null },
        },
    }),
    prisma.audio.aggregate({ _sum: { duration: true } }),
]);

export const deleteAudio = (id, userId) => prisma.$transaction(async (tx) => {
    const audio = await tx.audio.findUnique({
        where: { id },
        include: { chunks: { select: { storageKey: true } } },
    });
    if (!audio) {
        return null;
    }

    await tx.audio.delete({ where: { id } });
    await recordAuditLog({
        userId,
        action: "audio.delete",
        message: "Audio deleted",
        metadata: { audioId: audio.id, filename: audio.filename },
    }, tx);
    return audio;
});

export const listChunks = (audioId) => prisma.audioChunk.findMany({
    where: { audioId },
    orderBy: { index: "asc" },
    include: {
        transcription: { select: { id: true, text: true, createdAt: true } },
    },
});
