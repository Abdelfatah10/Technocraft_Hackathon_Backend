import prisma from "../../config/prisma.js";

const userProfileSelect = {
    id: true,
    name: true,
    email: true,
    createdAt: true,
};

const getUserWhere = (search) => search ? ({
    OR: [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
    ],
}) : {};

export const listUsers = ({ page, limit, search }) => {
    const where = getUserWhere(search);
    return prisma.$transaction([
        prisma.user.findMany({
            where,
            select: userProfileSelect,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma.user.count({ where }),
    ]);
};

export const findUserById = (id) => prisma.user.findUnique({
    where: { id },
    select: userProfileSelect,
});

export const deleteUser = (id) => prisma.user.deleteMany({
    where: { id },
});
