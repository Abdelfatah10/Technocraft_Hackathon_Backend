import { PrismaClient } from '../generated/prisma/index.js';

const prisma = new PrismaClient();

export const connectToDatabase = async () => {
    await prisma.$connect();
    console.log('Connected to the database successfully.');
};


export default prisma;
