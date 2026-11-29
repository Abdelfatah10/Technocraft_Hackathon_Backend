import path from "node:path";
import { execFile } from "node:child_process";
import { stat, unlink } from "node:fs/promises";
import { promisify } from "node:util";

import ffmpeg from "ffmpeg-static";
import { AppError } from "../utils/AppError.js";

const execFileAsync = promisify(execFile);
const SAMPLE_RATE = 16_000;
const MAX_OUTPUT_BUFFER = 1024 * 1024;
const PROCESSING_TIMEOUT_MS = 120_000;

const removeFileIfExists = async (filePath) => {
    try {
        await unlink(filePath);
    } catch (error) {
        if (error.code !== "ENOENT") throw error;
    }
};

const runFfmpeg = async (inputPath, outputPath) => {
    if (!ffmpeg) {
        throw new AppError(
            "Audio processing tools are unavailable",
            500,
            "AUDIO_PROCESSING_UNAVAILABLE",
        );
    }

    try {
        await execFileAsync(ffmpeg, [
            "-nostdin",
            "-y",
            "-v", "error",
            "-xerror",
            "-i", inputPath,
            "-map", "0:a:0",
            "-af", "afftdn=nr=12:tn=1",
            "-ac", "1",
            "-ar", String(SAMPLE_RATE),
            "-c:a", "pcm_s16le",
            "-f", "wav",
            outputPath,
        ], {
            windowsHide: true,
            timeout: PROCESSING_TIMEOUT_MS,
            maxBuffer: MAX_OUTPUT_BUFFER,
        });
    } catch (error) {
        if (error.code === "ENOENT") {
            throw new AppError(
                "Audio processing tools are unavailable",
                500,
                "AUDIO_PROCESSING_UNAVAILABLE",
            );
        }
        if (error.killed || error.code === "ETIMEDOUT") {
            throw new AppError(
                "Audio processing timed out",
                408,
                "AUDIO_PROCESSING_TIMEOUT",
            );
        }
        if (typeof error.code === "number") {
            throw new AppError(
                "Noise reduction and resampling failed",
                422,
                "AUDIO_PROCESSING_FAILED",
            );
        }
        throw error;
    }
};

export const processAudioFile = async (inputPath) => {
    const outputPath = path.join(
        path.dirname(inputPath),
        `${path.parse(inputPath).name}.processed.wav`,
    );

    try {
        await runFfmpeg(inputPath, outputPath);
        const output = await stat(outputPath);
        if (!output.isFile() || output.size <= 0) {
            throw new AppError(
                "Audio processing produced an empty file",
                500,
                "AUDIO_PROCESSING_FAILED",
            );
        }

        return {
            filePath: outputPath,
            size: output.size,
            sampleRate: SAMPLE_RATE,
            channels: 1,
        };
    } catch (error) {
        await removeFileIfExists(outputPath);
        throw error;
    }
};
