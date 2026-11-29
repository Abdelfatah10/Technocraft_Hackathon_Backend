import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import validate from "../../middleware/validate.middleware.js";
import * as jobsController from "./jobs.controller.js";
import { listJobsSchema } from "./jobs.validator.js";

const jobsRoutes = Router();

jobsRoutes.use(authenticate);
jobsRoutes.get("/", validate(listJobsSchema, "query"), jobsController.listJobs);
jobsRoutes.get("/:jobId", jobsController.getJob);

export default jobsRoutes;
