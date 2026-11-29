import bcrypt from "bcrypt";
import * as authRepository from "./auth.repository.js";
import { generateAccessToken } from "../../services/jwt.service.js";
import { AuthErrors } from "./auth.errors.js";

const BCRYPT_ROUNDS = 10;
const DUMMY_BCRYPT_HASH = "$2b$10$15UQ29Lh9aFIiEMjxd4iTOzXYWw5Lpyce2uxgDv4pvjRlPRsS9z7q";

const formatAuthUser = (user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
});

const hashPassword = (password) => bcrypt.hash(password, BCRYPT_ROUNDS);

export const register = async ({ name, email, password }) => {
    const passwordHash = await hashPassword(password);

    try {
        const user = await authRepository.createUser({
            name,
            email,
            password: passwordHash,
        });
        return formatAuthUser(user);
    } catch (error) {
        if (error.code === "P2002") {
            throw AuthErrors.USER_ALREADY_EXISTS();
        }
        throw error;
    }
};

export const login = async ({ email, password }) => {
    const user = await authRepository.findUserByEmail(email);
    const passwordHash = user?.password ?? DUMMY_BCRYPT_HASH;
    const isPasswordValid = await bcrypt.compare(
        password,
        passwordHash
    );

    if (!user || !isPasswordValid) {
        throw AuthErrors.INVALID_CREDENTIALS();
    }

    return {
        accessToken: generateAccessToken({ id: user.id }),
        user: formatAuthUser(user),
    };
};

export const getCurrentUser = async (userId) => {
    const user = await authRepository.findUserById(userId);
    if (!user) {
        throw AuthErrors.USER_NOT_FOUND();
    }
    return formatAuthUser(user);
};
