import { asyncHandler } from "../../utils/asyncHandler.js";
import * as jobsService from "./jobs.service.js";

export const listJobs = asyncHandler(async (req, res) => {
    const result = await jobsService.listJobs(
        req.user.id,
        req.validatedQuery.page,
        req.validatedQuery.pageSize,
    );
    res.status(200).json({
        success: true,
        data: result,
        code: "JOBS_FETCHED",
        message: "Jobs fetched successfully.",
    });
});

export const getJob = asyncHandler(async (req, res) => {
    const job = await jobsService.getJob(req.params.jobId, req.user.id);
    res.status(200).json({
        success: true,
        data: job,
        code: "JOB_FETCHED",
        message: "Job fetched successfully.",
    });
});
