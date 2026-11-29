import prisma from "../../config/prisma.js";

export const getOverviewCounts = async (now, currentWeekStart, previousWeekStart) => {
    const [metrics] = await prisma.$queryRaw`
        SELECT
            (SELECT COUNT(*)::INTEGER FROM "Audio") AS "totalAudios",
            (
                SELECT COUNT(*)::INTEGER
                FROM "Audio"
                WHERE "status" = 'PROCESSED'
            ) AS "processedAudios",
            (
                SELECT COUNT(*)::INTEGER
                FROM "Transcription"
            ) AS "transcriptions",
            (
                SELECT COUNT(*)::INTEGER
                FROM "Classification"
            ) AS "classifiedAudios",
            (
                SELECT COUNT(*)::INTEGER
                FROM "Job"
                WHERE "status" = 'FAILED'
            ) AS "failedJobs",
            (
                SELECT COUNT(*)::INTEGER
                FROM "Audio"
                WHERE "createdAt" >= ${currentWeekStart}
                    AND "createdAt" < ${now}
            ) AS "audiosThisWeek",
            (
                SELECT COUNT(*)::INTEGER
                FROM "Audio"
                WHERE "createdAt" >= ${previousWeekStart}
                    AND "createdAt" < ${currentWeekStart}
            ) AS "audiosPreviousWeek",
            (
                SELECT COUNT(DISTINCT "audioId")::INTEGER
                FROM "Job"
                WHERE "status" = 'COMPLETED'
                    AND "finishedAt" >= ${currentWeekStart}
                    AND "finishedAt" < ${now}
            ) AS "processedThisWeek",
            (
                SELECT COUNT(DISTINCT "audioId")::INTEGER
                FROM "Job"
                WHERE "status" = 'COMPLETED'
                    AND "finishedAt" >= ${previousWeekStart}
                    AND "finishedAt" < ${currentWeekStart}
            ) AS "processedPreviousWeek",
            (
                SELECT COUNT(*)::INTEGER
                FROM "Transcription"
                WHERE "createdAt" >= ${currentWeekStart}
                    AND "createdAt" < ${now}
            ) AS "transcriptionsThisWeek",
            (
                SELECT COUNT(*)::INTEGER
                FROM "Transcription"
                WHERE "createdAt" >= ${previousWeekStart}
                    AND "createdAt" < ${currentWeekStart}
            ) AS "transcriptionsPreviousWeek",
            (
                SELECT COUNT(*)::INTEGER
                FROM "Classification"
                WHERE "createdAt" >= ${currentWeekStart}
                    AND "createdAt" < ${now}
            ) AS "classifiedThisWeek",
            (
                SELECT COUNT(*)::INTEGER
                FROM "Classification"
                WHERE "createdAt" >= ${previousWeekStart}
                    AND "createdAt" < ${currentWeekStart}
            ) AS "classifiedPreviousWeek",
            (
                SELECT AVG(EXTRACT(EPOCH FROM ("finishedAt" - "startedAt")))::DOUBLE PRECISION
                FROM "Job"
                WHERE "type" = 'FULL_PIPELINE'
                    AND "status" = 'COMPLETED'
                    AND "startedAt" IS NOT NULL
                    AND "finishedAt" >= ${currentWeekStart}
                    AND "finishedAt" < ${now}
            ) AS "averageProcessingSecondsThisWeek",
            (
                SELECT AVG(EXTRACT(EPOCH FROM ("finishedAt" - "startedAt")))::DOUBLE PRECISION
                FROM "Job"
                WHERE "type" = 'FULL_PIPELINE'
                    AND "status" = 'COMPLETED'
                    AND "startedAt" IS NOT NULL
                    AND "finishedAt" >= ${previousWeekStart}
                    AND "finishedAt" < ${currentWeekStart}
            ) AS "averageProcessingSecondsPreviousWeek",
            (
                SELECT COUNT(*)::INTEGER
                FROM "Job"
                WHERE "status" = 'FAILED'
                    AND "finishedAt" >= ${currentWeekStart}
                    AND "finishedAt" < ${now}
            ) AS "failedJobsThisWeek",
            (
                SELECT COUNT(*)::INTEGER
                FROM "Job"
                WHERE "status" = 'FAILED'
                    AND "finishedAt" >= ${previousWeekStart}
                    AND "finishedAt" < ${currentWeekStart}
            ) AS "failedJobsPreviousWeek"
    `;

    return metrics;
};

export const getAudiosOverTime = async (startAt, endAt, hours) => {
    const rows = await prisma.$queryRaw`
        WITH bounds AS (
            SELECT ${startAt}::timestamptz AS "startAt",
                ${endAt}::timestamptz AS "endAt"
        ),
        buckets AS (
            SELECT series."bucketIndex",
                bounds."startAt" + series."bucketIndex" * interval '1 hour' AS "bucketStart"
            FROM bounds
            CROSS JOIN generate_series(0, ${hours - 1}) AS series("bucketIndex")
        ),
        uploaded AS (
            SELECT FLOOR(EXTRACT(EPOCH FROM ("createdAt" - bounds."startAt")) / 3600)::INTEGER AS "bucketIndex",
                COUNT(*)::INTEGER AS "count"
            FROM "Audio"
            CROSS JOIN bounds
            WHERE "createdAt" >= bounds."startAt"
                AND "createdAt" < bounds."endAt"
            GROUP BY 1
        ),
        processed AS (
            SELECT FLOOR(EXTRACT(EPOCH FROM ("finishedAt" - bounds."startAt")) / 3600)::INTEGER AS "bucketIndex",
                COUNT(DISTINCT "audioId")::INTEGER AS "count"
            FROM "Job"
            CROSS JOIN bounds
            WHERE "status" = 'COMPLETED'
                AND "finishedAt" >= bounds."startAt"
                AND "finishedAt" < bounds."endAt"
            GROUP BY 1
        ),
        failed AS (
            SELECT FLOOR(EXTRACT(EPOCH FROM ("finishedAt" - bounds."startAt")) / 3600)::INTEGER AS "bucketIndex",
                COUNT(DISTINCT "audioId")::INTEGER AS "count"
            FROM "Job"
            CROSS JOIN bounds
            WHERE "status" = 'FAILED'
                AND "finishedAt" >= bounds."startAt"
                AND "finishedAt" < bounds."endAt"
            GROUP BY 1
        )
        SELECT buckets."bucketStart",
            COALESCE(uploaded."count", 0)::INTEGER AS "Uploaded",
            COALESCE(processed."count", 0)::INTEGER AS "Processed",
            COALESCE(failed."count", 0)::INTEGER AS "Failed"
        FROM buckets
        LEFT JOIN uploaded USING ("bucketIndex")
        LEFT JOIN processed USING ("bucketIndex")
        LEFT JOIN failed USING ("bucketIndex")
        ORDER BY buckets."bucketIndex"
    `;

    return rows;
};

export const getLanguageDistribution = async () => {
    const rows = await prisma.$queryRaw`
        WITH languages AS (
            SELECT *
            FROM (VALUES
                ('DARIJA'::"AudioLanguage", 1),
                ('ARABIC'::"AudioLanguage", 2),
                ('FRENCH'::"AudioLanguage", 3),
                ('MIXED'::"AudioLanguage", 4),
                ('UNKNOWN'::"AudioLanguage", 5)
            ) AS language_options("language", "sortOrder")
        ),
        audio_counts AS (
            SELECT "language", COUNT(*)::INTEGER AS "count"
            FROM "Audio"
            GROUP BY "language"
        )
        SELECT languages."language"::text AS "language",
            COALESCE(audio_counts."count", 0)::INTEGER AS "count",
            SUM(COALESCE(audio_counts."count", 0)) OVER ()::INTEGER AS "total"
        FROM languages
        LEFT JOIN audio_counts USING ("language")
        ORDER BY languages."sortOrder"
    `;

    return rows;
};

export const getClassificationDistribution = async () => {
    const rows = await prisma.$queryRaw`
        WITH categories AS (
            SELECT *
            FROM (VALUES
                ('BILLING'::"AudioClassification", 1),
                ('POWER_OUTAGE'::"AudioClassification", 2),
                ('COMPLAINT'::"AudioClassification", 3),
                ('METER_ISSUE'::"AudioClassification", 4),
                ('GAS_LEAK'::"AudioClassification", 5),
                ('TECHNICAL'::"AudioClassification", 6),
                ('OTHER'::"AudioClassification", 7)
            ) AS category_options("category", "sortOrder")
        ),
        classification_counts AS (
            SELECT "category", COUNT(*)::INTEGER AS "count"
            FROM "Classification"
            GROUP BY "category"
        )
        SELECT categories."category"::text AS "category",
            COALESCE(classification_counts."count", 0)::INTEGER AS "count",
            SUM(COALESCE(classification_counts."count", 0)) OVER ()::INTEGER AS "total"
        FROM categories
        LEFT JOIN classification_counts USING ("category")
        ORDER BY COALESCE(classification_counts."count", 0) DESC,
            categories."sortOrder"
    `;

    return rows;
};

export const getWilayaDistribution = async () => {
    const rows = await prisma.$queryRaw`
        SELECT
            audio."wilayaNumber" AS "wilayaNumber",
            COUNT(audio."id")::INTEGER AS "totalAudios",
            COUNT(*) FILTER (WHERE audio."status" = 'PROCESSED')::INTEGER AS "processedAudios",
            COUNT(*) FILTER (WHERE audio."status" = 'FAILED')::INTEGER AS "failedAudios",
            COUNT(classification."id")::INTEGER AS "classifiedAudios",
            COUNT(classification."id") FILTER (
                WHERE classification."category" = 'GAS_LEAK'
            )::INTEGER AS "gasLeaks",
            COUNT(classification."id") FILTER (
                WHERE classification."category" = 'POWER_OUTAGE'
            )::INTEGER AS "powerOutages",
            AVG(classification."confidence")::DOUBLE PRECISION AS "averageConfidence",
            (
                SELECT audio_by_language."language"::text
                FROM "Audio" AS audio_by_language
                WHERE audio_by_language."wilayaNumber" = audio."wilayaNumber"
                GROUP BY audio_by_language."language"
                ORDER BY COUNT(*) DESC, audio_by_language."language"
                LIMIT 1
            ) AS "dominantLanguage"
        FROM "Audio" AS audio
        LEFT JOIN "Classification" AS classification
            ON classification."audioId" = audio."id"
        WHERE audio."wilayaNumber" IS NOT NULL
        GROUP BY audio."wilayaNumber"
        ORDER BY audio."wilayaNumber"
    `;

    return rows;
};
