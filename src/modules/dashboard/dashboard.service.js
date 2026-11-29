import * as dashboardRepository from "./dashboard.repository.js";
import { AppError } from "../../utils/AppError.js";

const WEEK_IN_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;
const HOUR_IN_MILLISECONDS = 60 * 60 * 1000;
const DEFAULT_CHART_HOURS = 7;
const MAX_CHART_HOURS = 168;

const percentageChange = (current, previous) => {
    if (previous === 0) {
        return current === 0 ? 0 : null;
    }

    return Number((((current - previous) / previous) * 100).toFixed(1));
};

const percentageOf = (part, total) => (
    total === 0 ? 0 : Number(((part / total) * 100).toFixed(1))
);

const roundSeconds = (seconds) => (
    seconds == null ? null : Math.round(seconds)
);

export const getOverview = async () => {
    const now = new Date();
    const currentWeekStart = new Date(now.getTime() - WEEK_IN_MILLISECONDS);
    const previousWeekStart = new Date(now.getTime() - 2 * WEEK_IN_MILLISECONDS);
    const metrics = await dashboardRepository.getOverviewCounts(
        now,
        currentWeekStart,
        previousWeekStart,
    );

    const totalAudios = Number(metrics.totalAudios);
    const processedAudios = Number(metrics.processedAudios);
    const transcriptions = Number(metrics.transcriptions);
    const classifiedAudios = Number(metrics.classifiedAudios);
    const failedJobs = Number(metrics.failedJobs);
    const averageProcessingSecondsThisWeek = metrics.averageProcessingSecondsThisWeek == null
        ? null
        : Number(metrics.averageProcessingSecondsThisWeek);
    const averageProcessingSecondsPreviousWeek = metrics.averageProcessingSecondsPreviousWeek == null
        ? null
        : Number(metrics.averageProcessingSecondsPreviousWeek);

    return {
        generatedAt: now.toISOString(),
        comparisonPeriod: {
            days: 7,
            currentPeriodStartedAt: currentWeekStart.toISOString(),
            previousPeriodStartedAt: previousWeekStart.toISOString(),
        },
        totalAudios: {
            value: totalAudios,
            changePercent: percentageChange(
                Number(metrics.audiosThisWeek),
                Number(metrics.audiosPreviousWeek),
            ),
            currentPeriod: Number(metrics.audiosThisWeek),
            previousPeriod: Number(metrics.audiosPreviousWeek),
        },
        processed: {
            value: processedAudios,
            successRatePercent: percentageOf(processedAudios, totalAudios),
            changePercent: percentageChange(
                Number(metrics.processedThisWeek),
                Number(metrics.processedPreviousWeek),
            ),
            currentPeriod: Number(metrics.processedThisWeek),
            previousPeriod: Number(metrics.processedPreviousWeek),
        },
        transcriptions: {
            value: transcriptions,
            changePercent: percentageChange(
                Number(metrics.transcriptionsThisWeek),
                Number(metrics.transcriptionsPreviousWeek),
            ),
            currentPeriod: Number(metrics.transcriptionsThisWeek),
            previousPeriod: Number(metrics.transcriptionsPreviousWeek),
        },
        classified: {
            value: classifiedAudios,
            percentOfAudios: percentageOf(classifiedAudios, totalAudios),
            changePercent: percentageChange(
                Number(metrics.classifiedThisWeek),
                Number(metrics.classifiedPreviousWeek),
            ),
            currentPeriod: Number(metrics.classifiedThisWeek),
            previousPeriod: Number(metrics.classifiedPreviousWeek),
        },
        averageProcessingTime: {
            seconds: roundSeconds(averageProcessingSecondsThisWeek),
            changePercent: averageProcessingSecondsThisWeek == null
                || averageProcessingSecondsPreviousWeek == null
                ? null
                : percentageChange(
                    averageProcessingSecondsThisWeek,
                    averageProcessingSecondsPreviousWeek,
                ),
            previousPeriodSeconds: roundSeconds(averageProcessingSecondsPreviousWeek),
        },
        failedJobs: {
            value: failedJobs,
            changePercent: percentageChange(
                Number(metrics.failedJobsThisWeek),
                Number(metrics.failedJobsPreviousWeek),
            ),
            currentPeriod: Number(metrics.failedJobsThisWeek),
            previousPeriod: Number(metrics.failedJobsPreviousWeek),
        },
    };
};

const getChartHours = (value) => {
    if (value === undefined) {
        return DEFAULT_CHART_HOURS;
    }

    const hours = Number(value);
    if (!Number.isInteger(hours) || hours < 1 || hours > MAX_CHART_HOURS) {
        throw new AppError(
            `hours must be an integer between 1 and ${MAX_CHART_HOURS}`,
            400,
            "INVALID_QUERY_PARAMETER",
        );
    }

    return hours;
};

export const getAudiosOverTime = async (hoursValue) => {
    const hours = getChartHours(hoursValue);
    const now = new Date();
    const startAt = new Date(now.getTime() - hours * HOUR_IN_MILLISECONDS);
    const rows = await dashboardRepository.getAudiosOverTime(startAt, now, hours);

    return {
        generatedAt: now.toISOString(),
        period: {
            hours,
            startAt: startAt.toISOString(),
            endAt: now.toISOString(),
        },
        data: rows.map((row) => ({
            hour: new Date(row.bucketStart).toISOString(),
            Uploaded: Number(row.Uploaded),
            Processed: Number(row.Processed),
            Failed: Number(row.Failed),
        })),
    };
};

export const getLanguageDistribution = async () => {
    const rows = await dashboardRepository.getLanguageDistribution();
    const total = rows.length === 0 ? 0 : Number(rows[0].total);

    return {
        generatedAt: new Date().toISOString(),
        total,
        languages: rows.map((row) => {
            const count = Number(row.count);
            return {
                name: row.language,
                count,
                percent: percentageOf(count, total),
            };
        }),
    };
};

export const getClassificationDistribution = async () => {
    const rows = await dashboardRepository.getClassificationDistribution();
    const total = rows.length === 0 ? 0 : Number(rows[0].total);

    return {
        generatedAt: new Date().toISOString(),
        total,
        classifications: rows.map((row) => {
            const count = Number(row.count);
            return {
                name: row.category,
                count,
                percent: percentageOf(count, total),
            };
        }),
    };
};

export const getWilayaDistribution = async () => {
    const rows = await dashboardRepository.getWilayaDistribution();

    return {
        generatedAt: new Date().toISOString(),
        wilayasWithData: rows.length,
        wilayas: rows.map((row) => ({
            wilayaNumber: Number(row.wilayaNumber),
            totalAudios: Number(row.totalAudios),
            processedAudios: Number(row.processedAudios),
            failedAudios: Number(row.failedAudios),
            classifiedAudios: Number(row.classifiedAudios),
            gasLeaks: Number(row.gasLeaks),
            powerOutages: Number(row.powerOutages),
            averageConfidence: row.averageConfidence == null
                ? null
                : Number(row.averageConfidence),
            dominantLanguage: row.dominantLanguage,
        })),
    };
};
