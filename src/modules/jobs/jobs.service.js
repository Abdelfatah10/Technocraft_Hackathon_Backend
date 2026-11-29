import * as jobsRepository from "./jobs.repository.js";
import { Errors } from "../../errors/errors.js";

export const listJobs = async (userId, page, pageSize) => {
    const [items, total] = await Promise.all([
        jobsRepository.listJobs(userId, page, pageSize),
        jobsRepository.countJobs(userId),
    ]);
    return {
        items,
        pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) },
    };
};

export const getJob = async (id, userId) => {
    const job = await jobsRepository.findOwnedJob(id, userId);
    if (!job) {
        throw Errors.JOB_NOT_FOUND();
    }
    return job;
};
