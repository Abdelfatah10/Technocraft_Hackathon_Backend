import { AppError } from "../utils/AppError.js";


export const Errors = {


    CORS_ERROR: () => new AppError('CORS error', 403, 'CORS_ERROR'),
    BAD_REQUEST: (message) => new AppError(message, 400, 'BAD_REQUEST'),

    VALIDATION_ERROR: (message = 'Validation failed', errors = []) => new AppError(message, 400, 'VALIDATION_ERROR', { errors }),

    // Authentication Errors
    NO_TOKEN: () => new AppError('No token provided', 401, 'NO_TOKEN'),
    INVALID_TOKEN_FORMAT: () => new AppError('Invalid token format', 400, 'INVALID_TOKEN_FORMAT'),
    INVALID_TOKEN_PAYLOAD: () => new AppError('Invalid token payload', 401, 'INVALID_TOKEN_PAYLOAD'),
    TOKEN_EXPIRED: () => new AppError('Token has expired', 401, 'TOKEN_EXPIRED'),
    USER_NOT_FOUND: () => new AppError('User not found', 404, 'USER_NOT_FOUND'),
    ACCOUNT_BANNED: () => new AppError('Account is banned', 403, 'ACCOUNT_BANNED'),
    ACCOUNT_NOT_VERIFIED: () => new AppError('Account not verified', 403, 'ACCOUNT_NOT_VERIFIED'),
    ACCOUNT_NOT_ACCEPTED: () => new AppError('Account not accepted', 403, 'ACCOUNT_NOT_ACCEPTED'),
    PROFILE_NOT_COMPLETED: () => new AppError('Profile not completed', 403, 'PROFILE_NOT_COMPLETED'),
    ROLE_NOT_FOUND: () => new AppError('User role not found', 403, 'ROLE_NOT_FOUND'),
    INSUFFICIENT_PERMISSIONS: () => new AppError('Insufficient permissions', 403, 'INSUFFICIENT_PERMISSIONS'),

    // File Upload Errors
    INVALID_FILE_TYPE: () => new AppError('Invalid file type. Only JPEG and PNG images are allowed', 400, 'INVALID_FILE_TYPE'),
    INVALID_AUDIO_TYPE: () => new AppError('Unsupported audio file type', 400, 'INVALID_AUDIO_TYPE'),
    FILE_TOO_LARGE: (message) => new AppError(message, 400, 'FILE_TOO_LARGE'),
    AUDIO_NOT_FOUND: () => new AppError('Audio not found', 404, 'AUDIO_NOT_FOUND'),
    AUDIO_FILE_NOT_FOUND: () => new AppError('Audio file not found', 404, 'AUDIO_FILE_NOT_FOUND'),
    INVALID_AUDIO_METADATA: () => new AppError('Uploaded file has invalid or unreadable audio metadata', 400, 'INVALID_AUDIO_METADATA'),
    TRANSCRIPTION_NOT_FOUND: () => new AppError('Transcription not found', 404, 'TRANSCRIPTION_NOT_FOUND'),
    CLASSIFICATION_NOT_FOUND: () => new AppError('Classification not found', 404, 'CLASSIFICATION_NOT_FOUND'),
    LOG_NOT_FOUND: () => new AppError('Log not found', 404, 'LOG_NOT_FOUND'),
    JOB_NOT_FOUND: () => new AppError('Job not found', 404, 'JOB_NOT_FOUND'),
    JOB_NOT_CANCELLABLE: () => new AppError('Job can no longer be cancelled', 409, 'JOB_NOT_CANCELLABLE'),

    // Google Authentication Errors
    MISSING_GOOGLE_TOKEN: () => new AppError('Google token is required', 400, 'MISSING_GOOGLE_TOKEN'),
    INVALID_GOOGLE_TOKEN: () => new AppError('Invalid Google token', 401, 'INVALID_GOOGLE_TOKEN'),
    INVALID_GOOGLE_TOKEN_PAYLOAD: () => new AppError('Invalid Google token payload', 401, 'INVALID_GOOGLE_TOKEN_PAYLOAD'),

    // JWT Errors
    MISSING_ACCESS_TOKEN: () => new AppError('Access token is required', 401, 'MISSING_ACCESS_TOKEN'),
    INVALID_ACCESS_TOKEN: () => new AppError('Invalid access token', 401, 'INVALID_ACCESS_TOKEN'),
    EXPIRED_ACCESS_TOKEN: () => new AppError('Access token has expired', 401, 'EXPIRED_ACCESS_TOKEN'),
    MISSING_REFRESH_TOKEN: () => new AppError('Refresh token is required', 401, 'MISSING_REFRESH_TOKEN'),
    INVALID_REFRESH_TOKEN: () => new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN'),
    EXPIRED_REFRESH_TOKEN: () => new AppError('Refresh token has expired', 401, 'EXPIRED_REFRESH_TOKEN'),


    // Storage Errors
    FILE_UPLOAD_FAILED: (message) => new AppError(`Failed to upload file: ${message}`, 500, 'UPLOAD_FILE_ERROR'),
    FILE_DOWNLOAD_FAILED: (message) => new AppError(`Failed to download file: ${message}`, 500, 'DOWNLOAD_FILE_ERROR'),
    LIST_FILES_ERROR: (message) => new AppError(`Failed to list files: ${message}`, 500, 'LIST_FILES_ERROR'),
    DELETE_FILE_ERROR: (message) => new AppError(`Failed to delete file: ${message}`, 500, 'DELETE_FILE_ERROR'),

 


};