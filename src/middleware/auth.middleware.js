import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../services/jwt.service.js';
import { Errors } from '../errors/errors.js';
import * as authRepository from '../modules/auth/auth.repository.js';


export const authenticate = asyncHandler ( async (req, res, next) => {
        const token = req.cookies.accessToken;

        if (!token) {
            throw Errors.NO_TOKEN();
        }
        if (typeof token !== 'string' || token.trim() === '' || token.length > 2048) {
            throw Errors.INVALID_TOKEN_FORMAT();
        }

        const decoded = verifyAccessToken(token);
        if (!decoded || !decoded.id || decoded.iss !== 'Technocraft2' || decoded.aud !== 'Technocraft2') {
            throw Errors.INVALID_TOKEN_PAYLOAD();
        }
        if (decoded.exp && Date.now() >= decoded.exp * 1000) {
            throw Errors.TOKEN_EXPIRED();
        }
        if (decoded.nbf && Date.now() < decoded.nbf * 1000) {
            throw Errors.INVALID_TOKEN_PAYLOAD();
        }

        const user = await authRepository.findUserById(decoded.id);
        if (!user) {
            throw Errors.USER_NOT_FOUND();
        }
    
        req.user = user;
        next();
});

