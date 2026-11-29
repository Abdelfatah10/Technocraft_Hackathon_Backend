import prisma from "../config/prisma.js";

export const recordAuditLog = (data, client = prisma) => client.log.create({
    data: {
        userId: data.userId,
        action: data.action,
        message: data.message,
        metadata: data.metadata,
    },
});
