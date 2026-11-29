import prisma from "../../config/prisma.js";

const jobInclude = {
    audio: { select: { id: true, filename: true, duration: true, language: true } },
};

const ownedJobWhere = (userId) => ({
    audio: { is: { uploadedById: userId } },
});

export const listJobs = (userId, page, pageSize) => prisma.job.findMany({
    where: ownedJobWhere(userId),
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: jobInclude,
});

export const countJobs = (userId) => prisma.job.count({
    where: ownedJobWhere(userId),
});

export const findOwnedJob = (id, userId) => prisma.job.findFirst({
    where: { id, ...ownedJobWhere(userId) },
    include: jobInclude,
});
