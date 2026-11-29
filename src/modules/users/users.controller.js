import { asyncHandler } from "../../utils/asyncHandler.js";
import * as usersService from "./users.service.js";


export const createUser = asyncHandler(async (req, res) => {
    const user = await usersService.createUser(req.body);
    res.status(201).json({
        success: true,
        data: user,
        code: "USER_CREATED",
        message: "User created successfully.",
    });
});

export const listUsers = asyncHandler(async (req, res) => {
    const result = await usersService.listUsers(req.validatedQuery);
    res.status(200).json({
        success: true,
        data: result,
        code: "USERS_FETCHED",
        message: "Users fetched successfully.",
    });
});

export const getUser = asyncHandler(async (req, res) => {
    const user = await usersService.getUser(req.params.userId);
    res.status(200).json({
        success: true,
        data: user,
        code: "USER_FETCHED",
        message: "User fetched successfully.",
    });
});

export const deleteUser = asyncHandler(async (req, res) => {
    await usersService.deleteUser(req.user.id, req.params.userId);
    res.status(200).json({
        success: true,
        data: null,
        code: "USER_DELETED",
        message: "User deleted successfully.",
    });
});
