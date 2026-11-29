import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';
import { Errors } from '../errors/errors.js';


const JWT_ACCESS_SECRET = ENV.JWT_ACCESS_SECRET;
const JWT_EXPIRES_IN_ACCESS = ENV.JWT_EXPIRES_IN_ACCESS;

export const generateAccessToken = (payload) => {
    return jwt.sign(payload, JWT_ACCESS_SECRET, {
        expiresIn: JWT_EXPIRES_IN_ACCESS || '3h',
        issuer: 'Technocraft2',
        audience: 'Technocraft2',
    });
};

export const verifyAccessToken = (token) => {
    if (!token) {
        throw Errors.MISSING_ACCESS_TOKEN();
    }
    try {
        return jwt.verify(token, JWT_ACCESS_SECRET, {
            algorithms: ['HS256'],
            issuer: 'Technocraft2',
            audience: 'Technocraft2',
        });
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            throw Errors.EXPIRED_ACCESS_TOKEN();
        }
        throw Errors.INVALID_ACCESS_TOKEN();
    }
};



export const setAuthCookies = (res, accessToken) => {
    const cookieOptions = {
        httpOnly: true,
        path: '/',
        sameSite: ENV.NODE_ENV === 'production' ? 'none' : 'lax',
        secure: ENV.NODE_ENV === 'production',
    };
    res.cookie('accessToken', accessToken, { ...cookieOptions, maxAge: 3 * 60 * 60 * 1000 });
};

export const clearAuthCookies = (res) => {
    const cookieOptions = {
        httpOnly: true,
        path: '/',
        sameSite: ENV.NODE_ENV === 'production' ? 'none' : 'lax',
        secure: ENV.NODE_ENV === 'production',
        maxAge: 0,
    };
    res.clearCookie('accessToken', cookieOptions);
};
