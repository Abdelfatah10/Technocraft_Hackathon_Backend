import { ENV } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

const LLM_API_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-2.5-flash";
const REQUEST_TIMEOUT_MS = 60_000;

export const generateLlmContent = async (
    prompt,
    { model = ENV.LLM_MODEL || DEFAULT_MODEL, generationConfig } = {},
) => {
    if (typeof prompt !== "string" || prompt.trim() === "") {
        throw new AppError("A prompt is required", 400, "LLM_PROMPT_REQUIRED");
    }

    if (typeof model !== "string" || model.trim() === "") {
        throw new AppError("An LLM model is required", 400, "LLM_MODEL_REQUIRED");
    }

    const apiKey = ENV.LLM_API_KEY?.trim();
    if (!apiKey) {
        throw new AppError(
            "LLM_API_KEY is not configured",
            500,
            "LLM_API_KEY_MISSING",
        );
    }

    let response;
    try {
        response = await fetch(
            `${LLM_API_BASE_URL}/${encodeURIComponent(model.trim())}:generateContent`,
            {
                method: "POST",
                headers: {
                    "content-type": "application/json",
                    "x-goog-api-key": apiKey,
                },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt.trim() }] }],
                    ...(generationConfig ? { generationConfig } : {}),
                }),
                signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
            },
        );
    } catch (error) {
        const timedOut = error.name === "TimeoutError" || error.name === "AbortError";
        throw new AppError(
            timedOut ? "LLM API request timed out" : "Unable to reach LLM API",
            timedOut ? 504 : 502,
            timedOut ? "LLM_API_TIMEOUT" : "LLM_API_UNAVAILABLE",
        );
    }

    let payload;
    try {
        payload = await response.json();
    } catch {
        throw new AppError(
            "LLM API returned invalid JSON",
            502,
            "INVALID_LLM_RESPONSE",
        );
    }

    if (!response.ok) {
        throw new AppError(
            payload?.error?.message || `LLM API returned HTTP ${response.status}`,
            502,
            "LLM_API_ERROR",
        );
    }

    const text = payload?.candidates?.[0]?.content?.parts
        ?.map((part) => part.text)
        .filter((part) => typeof part === "string")
        .join("")
        .trim();

    if (!text) {
        throw new AppError(
            "LLM API returned no generated text",
            502,
            "EMPTY_LLM_RESPONSE",
        );
    }

    return text;
};
