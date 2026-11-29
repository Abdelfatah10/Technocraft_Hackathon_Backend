import prisma from "../../config/prisma.js";


export const findUserById = async (id) => {
    return prisma.user.findUnique({
        where: { id },
    });
};

export const findUserByEmail = async (email) => {
    return prisma.user.findUnique({
        where: { email },
    });
};

export const createUser = async ({ name, email, password }) => {
    return prisma.user.create({
        data: { name, email, password },
    });
};
