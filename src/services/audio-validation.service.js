
import { execFile } from "node:child_process";
import { stat } from "node:fs/promises";
import { promisify } from "node:util";

import ffmpeg from "ffmpeg-static";
import ffprobe from "ffprobe-static";

import { AppError } from "../utils/AppError.js";

const execFileAsync = promisify(execFile);

const MAX_SIZE = 200 * 1024 * 1024; // 200 MB
const MAX_DURATION = 2 * 60 * 60; // 2 hours

const MAX_OUTPUT_BUFFER = 1024 * 1024;
const PROBE_TIMEOUT_MS = 60_000;
const DECODE_TIMEOUT_MS = 120_000;

const audioError = (message, code = "INVALID_AUDIO") => {
    return new AppError(message, 400, code);
};

const runAudioTool = async (binaryPath, args, timeout, stage) => {
    if (!binaryPath) {
        throw new AppError(
            "Audio validation tools are unavailable",
            500,
            "AUDIO_VALIDATION_UNAVAILABLE",
        );
    }

    try {
        return await execFileAsync(binaryPath, args, {
            windowsHide: true,
            timeout,
            maxBuffer: MAX_OUTPUT_BUFFER,
        });
    } catch (error) {
        // FFmpeg / FFprobe executable not found
        if (error.code === "ENOENT") {
            throw new AppError(
                "Audio validation tools are unavailable",
                500,
                "AUDIO_VALIDATION_UNAVAILABLE",
            );
        }

        // Process exceeded its timeout
        if (error.killed || error.code === "ETIMEDOUT") {
            throw new AppError(
                "Audio validation timed out",
                408,
                "AUDIO_VALIDATION_TIMEOUT",
            );
        }

        // Output exceeded maxBuffer
        if (error.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") {
            throw new AppError(
                "Audio validation output exceeded the limit",
                500,
                "AUDIO_VALIDATION_OUTPUT_LIMIT",
            );
        }

        // FFprobe or FFmpeg exited with an error
        if (typeof error.code === "number") {
            if (stage === "probe") {
                throw audioError(
                    "Invalid or unsupported audio metadata",
                    "INVALID_AUDIO_METADATA",
                );
            }

            throw audioError(
                "Audio file is corrupted or cannot be decoded",
                "INVALID_AUDIO_DATA",
            );
        }

        throw error;
    }
};

export const validateAudioFile = async (filePath) => {
    // 1. Check file exists
    let file;

    try {
        file = await stat(filePath);
    } catch (error) {
        if (error.code === "ENOENT") {
            throw audioError(
                "Audio file does not exist",
                "AUDIO_FILE_NOT_FOUND",
            );
        }

        throw error;
    }

    // 2. Check file type and size
    if (!file.isFile() || file.size <= 0) {
        throw audioError(
            "Audio file is empty or invalid",
            "INVALID_AUDIO_FILE",
        );
    }

    if (file.size > MAX_SIZE) {
        throw audioError(
            "Audio file exceeds the maximum size of 200 MB",
            "AUDIO_TOO_LARGE",
        );
    }

    // 3. Read audio metadata using FFprobe
    const { stdout } = await runAudioTool(
        ffprobe.path,
        [
            "-v", "error",
            "-show_entries",
            "format=duration:stream=codec_type,codec_name,sample_rate,channels",
            "-of", "json",
            filePath,
        ],
        PROBE_TIMEOUT_MS,
        "probe",
    );

    let probe;

    try {
        probe = JSON.parse(stdout);
    } catch {
        throw audioError(
            "Unable to read audio metadata",
            "INVALID_AUDIO_METADATA",
        );
    }

    // 4. Check audio stream
    const audioStream = probe.streams?.find(
        (stream) => stream.codec_type === "audio",
    );

    if (!audioStream) {
        throw audioError(
            "No audio stream found",
            "NO_AUDIO_STREAM",
        );
    }

    // 5. Validate duration
    const duration = Number(probe.format?.duration);

    if (!Number.isFinite(duration) || duration <= 0) {
        throw audioError(
            "Invalid audio duration",
            "INVALID_AUDIO_DURATION",
        );
    }

    if (duration > MAX_DURATION) {
        throw audioError(
            "Audio duration exceeds the maximum limit of 2 hours",
            "AUDIO_TOO_LONG",
        );
    }

    // 6. Decode audio using FFmpeg
    await runAudioTool(
        ffmpeg,
        [
            "-nostdin",
            "-v", "error",
            "-xerror",
            "-i", filePath,
            "-map", "0:a:0",
            "-f", "null",
            "-",
        ],
        DECODE_TIMEOUT_MS,
        "decode",
    );

    // 7. Return validated metadata
    return {
        valid: true,
        size: file.size,
        duration,
        codec: audioStream.codec_name,
        sampleRate: audioStream.sample_rate
            ? Number(audioStream.sample_rate)
            : null,
        channels: audioStream.channels ?? null,
    };
};
