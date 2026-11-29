import { z } from 'zod';


const emailSchema = z
    .string({ message: 'EMAIL_REQUIRED' })
    .trim()
    .toLowerCase()
    .email({ message: 'EMAIL_INVALID' });

const passwordSchema = z
    .string({ message: 'PASSWORD_REQUIRED' })
    .min(8, { message: 'PASSWORD_MIN_LENGTH' });

export const registerSchema = z.strictObject({
    name: z.string().trim().min(1, { message: 'NAME_REQUIRED' }),
    email: emailSchema,
    password: passwordSchema
});

export const loginSchema = z.strictObject({
    email: emailSchema,
    password: passwordSchema
});

