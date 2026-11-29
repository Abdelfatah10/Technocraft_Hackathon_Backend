import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import * as dashboardController from "./dashboard.controller.js";

const dashboardRoutes = Router();

dashboardRoutes.use(authenticate);
dashboardRoutes.get("/overview", dashboardController.getOverview);
dashboardRoutes.get("/audios-over-time", dashboardController.getAudiosOverTime);
dashboardRoutes.get("/language-distribution", dashboardController.getLanguageDistribution);
dashboardRoutes.get(
    "/classification-distribution",
    dashboardController.getClassificationDistribution,
);
dashboardRoutes.get("/wilaya-distribution", dashboardController.getWilayaDistribution);

export default dashboardRoutes;
