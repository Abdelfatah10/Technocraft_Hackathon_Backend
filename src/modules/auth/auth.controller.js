import { asyncHandler } from "../../utils/asyncHandler.js";
import * as authService from "./auth.service.js";
import { setAuthCookies, clearAuthCookies } from "../../services/jwt.service.js";

export const register = asyncHandler(async (req, res) => {
    await authService.register(req.body);
    res.status(201).json({
        success: true,
        data: null,
        code: 'AUTH_REGISTER_SUCCESS',
        message: 'User registered successfully.',
    });
});

export const login = asyncHandler(async (req, res) => {
    const { accessToken, user } = await authService.login(req.body);
    setAuthCookies(res, accessToken);
    res.status(200).json({
        success: true,
        data: user,
        code: 'AUTH_LOGIN_SUCCESS',
        message: 'User logged in successfully.',
    });
});

export const logout = asyncHandler(async (req, res) => {
    clearAuthCookies(res);
    res.status(200).json({
        success: true,
        data: null,
        code: 'AUTH_LOGOUT_SUCCESS',
        message: 'User logged out successfully.',
    });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
    const user = await authService.getCurrentUser(req.user.id);
    res.status(200).json({
        success: true,
        data: user,
        code: 'AUTH_GET_CURRENT_USER_SUCCESS',
        message: 'User fetched successfully.',
    });
});