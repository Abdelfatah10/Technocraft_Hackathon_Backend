import { AppError } from "../../utils/AppError.js";

export const AuthErrors = {
    INVALID_TOKEN: () => new AppError('Invalid token', 401, 'INVALID_TOKEN'),
    INVALID_AUTH_METHOD: () => new AppError('Invalid authentication method', 401, 'INVALID_AUTH_METHOD'),
    INVALID_CREDENTIALS: () => new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS'),

    USER_BANNED: () => new AppError('User is banned', 403, 'USER_BANNED'),
    USER_ALREADY_EXISTS: () => new AppError('User already exists', 409, 'USER_ALREADY_EXISTS'),
    USER_NOT_FOUND: () => new AppError('User not found', 404, 'USER_NOT_FOUND'),
};