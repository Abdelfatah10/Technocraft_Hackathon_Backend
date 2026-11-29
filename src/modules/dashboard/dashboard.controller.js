import { asyncHandler } from "../../utils/asyncHandler.js";
import * as dashboardService from "./dashboard.service.js";

export const getOverview = asyncHandler(async (req, res) => {
    const overview = await dashboardService.getOverview();
    res.status(200).json({
        success: true,
        data: overview,
        code: "DASHBOARD_OVERVIEW_FETCHED",
        message: "Dashboard overview fetched successfully.",
    });
});

export const getAudiosOverTime = asyncHandler(async (req, res) => {
    const audiosOverTime = await dashboardService.getAudiosOverTime(req.query.hours);
    res.status(200).json({
        success: true,
        data: audiosOverTime,
        code: "DASHBOARD_AUDIOS_OVER_TIME_FETCHED",
        message: "Dashboard audio timeline fetched successfully.",
    });
});

export const getLanguageDistribution = asyncHandler(async (req, res) => {
    const languageDistribution = await dashboardService.getLanguageDistribution();
    res.status(200).json({
        success: true,
        data: languageDistribution,
        code: "DASHBOARD_LANGUAGE_DISTRIBUTION_FETCHED",
        message: "Dashboard language distribution fetched successfully.",
    });
});

export const getClassificationDistribution = asyncHandler(async (req, res) => {
    const classificationDistribution =
        await dashboardService.getClassificationDistribution();
    res.status(200).json({
        success: true,
        data: classificationDistribution,
        code: "DASHBOARD_CLASSIFICATION_DISTRIBUTION_FETCHED",
        message: "Dashboard classification distribution fetched successfully.",
    });
});

export const getWilayaDistribution = asyncHandler(async (req, res) => {
    const wilayaDistribution = await dashboardService.getWilayaDistribution();
    res.status(200).json({
        success: true,
        data: wilayaDistribution,
        code: "DASHBOARD_WILAYA_DISTRIBUTION_FETCHED",
        message: "Dashboard wilaya distribution fetched successfully.",
    });
});
