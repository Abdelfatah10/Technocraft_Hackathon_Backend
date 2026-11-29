
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

const getIpKey = (req) => ipKeyGenerator(req.ip);

const getAccountKey = (req) => {
    const email = String(req.body?.email || '')
        .trim()
        .toLowerCase();

    return email || 'unknown';
};

const createLimiter = ({
    windowMs,
    max,
    message,
    code = 'TOO_MANY_REQUESTS',
    keyGenerator,
}) =>
    rateLimit({
        windowMs,
        max,
        keyGenerator,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        handler: (req, res) => {
            console.warn('Rate limit exceeded:', {
                ip: req.ip,
                path: req.originalUrl,
            });

            res.status(429).json({
                success: false,
                data: null,
                code,
                message,
                errors: [
                    {
                        field: 'global',
                        message,
                    },
                ],
            });
        },
    });

// General API protection
export const GlobalLimiter = createLimiter({
    windowMs: 60 * 1000,
    max: 300,
    message: 'Too many requests. Please try again in a minute.',
    keyGenerator: getIpKey,
});

// Login: IP protection
export const LoginIpLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: 'Too many login attempts. Please try again later.',
    keyGenerator: getIpKey,
});

// Login: Account protection
export const LoginAccountLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: 'Too many login attempts for this account.',
    keyGenerator: getAccountKey,
});

// Password reset
export const ForgetPasswordLimiter = createLimiter({
    windowMs: 60 * 60 * 1000,
    max: 5,
    message: 'Too many password reset requests. Please try again later.',
    keyGenerator: getIpKey,
});
