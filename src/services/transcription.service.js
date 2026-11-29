import { readFile, stat } from "node:fs/promises";
import path from "node:path";

import { AppError } from "../utils/AppError.js";

const TRANSCRIPTION_URL = "http://172.20.10.2:8000/api/transcribe/my_model";
const REQUEST_TIMEOUT_MS = 120_000;

export const transcribeAudioChunk = async ({ index, filePath }) => {
    if (!Number.isInteger(index) || index < 1) {
        throw new Error("A valid audio chunk index is required");
    }

    if (typeof filePath !== "string" || filePath.trim() === "") {
        throw new Error("An audio chunk file path is required");
    }

    const chunkFile = await stat(filePath);
    if (!chunkFile.isFile() || chunkFile.size === 0) {
        throw new Error("Audio chunk file is empty or invalid");
    }

    const formData = new FormData();
    formData.append(
        "file",
        new Blob([await readFile(filePath)], { type: "audio/wav" }),
        path.basename(filePath),
    );

    let response;
    try {
        response = await fetch(TRANSCRIPTION_URL, {
            method: "POST",
            body: formData,
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
    } catch (error) {
        const timedOut = error.name === "TimeoutError" || error.name === "AbortError";
        throw new AppError(
            timedOut ? "Transcription service request timed out" : "Unable to reach transcription service",
            timedOut ? 504 : 502,
            timedOut ? "TRANSCRIPTION_SERVICE_TIMEOUT" : "TRANSCRIPTION_SERVICE_UNAVAILABLE",
        );
    }

    if (!response.ok) {
        throw new AppError(
            `Transcription service returned HTTP ${response.status}`,
            502,
            "TRANSCRIPTION_SERVICE_ERROR",
        );
    }

    const contentType = response.headers.get("content-type") ?? "";
    let text;
    if (contentType.includes("application/json")) {
        let payload;
        try {
            payload = await response.json();
        } catch {
            throw new AppError(
                "Transcription service returned invalid JSON",
                502,
                "INVALID_TRANSCRIPTION_RESPONSE",
            );
        }
        text = typeof payload === "string" ? payload : payload?.text;
    } else {
        text = await response.text();
    }

    if (typeof text !== "string" || text.trim() === "") {
        throw new AppError(
            "Transcription service returned no transcription text",
            502,
            "INVALID_TRANSCRIPTION_RESPONSE",
        );
    }

    return text.trim();
};
