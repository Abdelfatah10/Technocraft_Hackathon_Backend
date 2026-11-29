import bcrypt from "bcrypt";
import prisma from "../config/prisma.js";
import { ENV } from "../config/env.js";

const name = ENV.ADMIN_NAME || "Admin";
const email = ENV.ADMIN_EMAIL;
const password = ENV.ADMIN_PASSWORD;

export const seedDatabase = async () => {
    try {
        const userCount = await prisma.user.count();

        if (userCount === 0) {
            const hashedPassword = await bcrypt.hash(password, 10);
            await prisma.user.create({
                data: {
                    name,
                    email,
                    password: hashedPassword,
                },
            });
            console.log("Default admin user seeded successfully.");
        }
    } catch (error) {
        console.error("Error seeding the database:", error);
    }
};
