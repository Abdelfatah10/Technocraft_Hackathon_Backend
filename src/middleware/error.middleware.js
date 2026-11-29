import { ENV } from "../config/env.js";

export const errorHandler = (err, req, res, next) => {
    if (ENV.NODE_ENV === 'development') {
        console.error(err);
    }

    const isMulterError = err.name === 'MulterError';
    const statusCode = err.statusCode || (isMulterError
        ? err.code === 'LIMIT_FILE_SIZE' ? 413 : 400
        : 500);
    const message = err.message || 'Internal Server Error';
    const code = err.code || (isMulterError ? 'UPLOAD_ERROR' : 'INTERNAL_SERVER_ERROR');

    res.status(statusCode).json({
        success: false,
        data: null,
        code: code,
        message: message,
        errors: err.errors || [],
    });
};