import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdir, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

import ffmpeg from "ffmpeg-static";
import { AppError } from "../utils/AppError.js";

const execFileAsync = promisify(execFile);
export const CHUNK_DURATION_SECONDS = 30;
const MAX_OUTPUT_BUFFER = 1024 * 1024;
const CHUNKING_TIMEOUT_MS = 10 * 60 * 1000;

const runFfmpeg = async (inputPath, outputPattern) => {
    if (!ffmpeg) {
        throw new AppError(
            "Audio processing tools are unavailable",
            500,
            "AUDIO_CHUNKING_UNAVAILABLE",
        );
    }

    try {
        await execFileAsync(ffmpeg, [
            "-nostdin",
            "-v", "error",
            "-xerror",
            "-i", inputPath,
            "-map", "0:a:0",
            "-vn",
            "-c:a", "pcm_s16le",
            "-f", "segment",
            "-segment_time", String(CHUNK_DURATION_SECONDS),
            "-segment_start_number", "1",
            "-reset_timestamps", "1",
            "-segment_format", "wav",
            outputPattern,
        ], {
            windowsHide: true,
            timeout: CHUNKING_TIMEOUT_MS,
            maxBuffer: MAX_OUTPUT_BUFFER,
        });
    } catch (error) {
        if (error.code === "ENOENT") {
            throw new AppError(
                "Audio processing tools are unavailable",
                500,
                "AUDIO_CHUNKING_UNAVAILABLE",
            );
        }
        if (error.killed || error.code === "ETIMEDOUT") {
            throw new AppError(
                "Audio chunking timed out",
                408,
                "AUDIO_CHUNKING_TIMEOUT",
            );
        }
        if (typeof error.code === "number") {
            throw new AppError(
                "Audio chunking failed",
                422,
                "AUDIO_CHUNKING_FAILED",
            );
        }
        throw error;
    }
};

export const chunkAudioFile = async (inputPath, outputRoot) => {
    if (typeof inputPath !== "string" || inputPath.trim() === "") {
        throw new AppError("An audio file path is required", 400, "INVALID_AUDIO_PATH");
    }
    if (outputRoot !== undefined &&
        (typeof outputRoot !== "string" || outputRoot.trim() === "")) {
        throw new AppError("A chunk output folder is required", 400, "INVALID_OUTPUT_PATH");
    }

    const resolvedInputPath = path.resolve(inputPath);
    let input;
    try {
        input = await stat(resolvedInputPath);
    } catch (error) {
        if (error.code === "ENOENT") {
            throw new AppError("Audio file does not exist", 404, "AUDIO_FILE_NOT_FOUND");
        }
        throw error;
    }

    if (!input.isFile() || input.size === 0) {
        throw new AppError("Audio file is empty or invalid", 400, "INVALID_AUDIO_FILE");
    }

    const resolvedOutputRoot = outputRoot === undefined
        ? path.join(path.dirname(resolvedInputPath), "chunks")
        : path.resolve(outputRoot);
    const outputDirectory = path.join(
        resolvedOutputRoot,
        `${path.parse(resolvedInputPath).name}-${randomUUID()}`,
    );
    const outputPattern = path.join(outputDirectory, "chunk-%04d.wav");

    await mkdir(outputDirectory, { recursive: true });

    try {
        await runFfmpeg(resolvedInputPath, outputPattern);
        const filenames = (await readdir(outputDirectory))
            .filter((filename) => /^chunk-\d{4}\.wav$/.test(filename))
            .sort();

        if (filenames.length === 0) {
            throw new AppError(
                "Audio chunking produced no output files",
                500,
                "AUDIO_CHUNKING_FAILED",
            );
        }

        const chunks = await Promise.all(filenames.map(async (filename, index) => {
            const filePath = path.join(outputDirectory, filename);
            const chunk = await stat(filePath);
            if (!chunk.isFile() || chunk.size === 0) {
                throw new AppError(
                    "Audio chunking produced an empty file",
                    500,
                    "AUDIO_CHUNKING_FAILED",
                );
            }

            return { index: index + 1, filePath, size: chunk.size };
        }));

        return {
            outputDirectory,
            chunkDurationSeconds: CHUNK_DURATION_SECONDS,
            chunks,
        };
    } catch (error) {
        await rm(outputDirectory, { recursive: true, force: true });
        throw error;
    }
};
