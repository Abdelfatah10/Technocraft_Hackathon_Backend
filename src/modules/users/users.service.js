import * as authService from "../auth/auth.service.js";
import * as usersRepository from "./users.repository.js";
import { Errors } from "../../errors/errors.js";

export const createUser = (data) => authService.register(data);

export const listUsers = async (validatedQuery) => {
    const { page, limit, search } = validatedQuery;
    const [items, total] = await usersRepository.listUsers({ page, limit, search });

    return {
        items,
        pagination: { 
            page, 
            limit, 
            total, 
            pages: Math.ceil(total / limit) 
        },
    };
};

export const getUser = async (id) => {
    const user = await usersRepository.findUserById(id);
    if (!user) {
        throw Errors.USER_NOT_FOUND();
    }
    return user;
};

export const deleteUser = async (authenticatedUserId, id) => {
    if (authenticatedUserId === id) {
        throw Errors.CANNOT_DELETE_SELF();
    }
    const result = await usersRepository.deleteUser(id);
    if (result.count === 0) {
        throw Errors.USER_NOT_FOUND();
    }
};
