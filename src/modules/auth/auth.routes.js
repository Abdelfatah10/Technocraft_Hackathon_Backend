import { Router } from "express";
import * as authController from "./auth.controller.js";
import * as authMiddleware from "../../middleware/auth.middleware.js";
import validate from "../../middleware/validate.middleware.js";
import { 
    registerSchema, 
    loginSchema 
} from "./auth.validator.js";
import { 
    LoginAccountLimiter, 
    LoginIpLimiter 
} from "../../middleware/limiter.middleware.js";


const authRoutes = Router();

authRoutes.post('/register', validate(registerSchema), authController.register);
authRoutes.post(
    '/login',
    validate(loginSchema),
    LoginIpLimiter,
    LoginAccountLimiter,
    authController.login
);
authRoutes.post('/logout', authController.logout);
authRoutes.get('/me', authMiddleware.authenticate, authController.getCurrentUser);


export default authRoutes;