import { z } from "zod";

export const listAudiosSchema = z.strictObject({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().min(1).max(200).optional(),
    status: z.enum(["UPLOADED", "PROCESSING", "PROCESSED", "FAILED"]).optional(),
    language: z.enum(["DARIJA", "ARABIC", "FRENCH", "MIXED", "UNKNOWN"]).optional(),
    classification: z.enum([
        "BILLING",
        "POWER_OUTAGE",
        "GAS_LEAK",
        "METER_ISSUE",
        "COMPLAINT",
        "TECHNICAL",
        "OTHER",
    ]).optional(),
});
