import { access, rmdir, unlink } from "node:fs/promises";
import path from "node:path";
import * as audioRepository from "./audio.repository.js";
import { AUDIO_UPLOAD_DIR } from "../../middleware/upload.middleware.js";
import { Errors } from "../../errors/errors.js";
import { validateAudioFile } from "../../services/audio-validation.service.js";
import { processAudioFile } from "../../services/audio-processing.service.js";

const getAudioFilePath = (storageKey) => {
    if (typeof storageKey !== "string" || path.basename(storageKey) !== storageKey) {
        throw Errors.AUDIO_FILE_NOT_FOUND();
    }

    const filePath = path.resolve(AUDIO_UPLOAD_DIR, storageKey);
    if (!filePath.startsWith(`${AUDIO_UPLOAD_DIR}${path.sep}`)) {
        throw Errors.AUDIO_FILE_NOT_FOUND();
    }
    return filePath;
};

const getChunkFilePath = (storageKey) => {
    if (typeof storageKey !== "string" || path.isAbsolute(storageKey)) {
        throw Errors.AUDIO_FILE_NOT_FOUND();
    }

    const chunkDirectory = path.resolve(AUDIO_UPLOAD_DIR, "chunks");
    const filePath = path.resolve(AUDIO_UPLOAD_DIR, storageKey);
    if (!filePath.startsWith(`${chunkDirectory}${path.sep}`)) {
        throw Errors.AUDIO_FILE_NOT_FOUND();
    }
    return filePath;
};

export const formatAudio = ({ storageKey, ...audio }) => audio;

const removeUploadedFile = async (filePath) => {
    try {
        await unlink(filePath);
    } catch (error) {
        if (error.code !== "ENOENT") {
            throw error;
        }
    }
};

export const uploadAudio = async (userId, file) => {
    let processedFilePath;
    try {
        const metadata = await validateAudioFile(file.path);
        const processedAudio = await processAudioFile(file.path);
        processedFilePath = processedAudio.filePath;
        await removeUploadedFile(file.path);
        return await audioRepository.createAudio({
            filename: `${path.parse(file.originalname).name}.wav`,
            storageKey: path.basename(processedFilePath),
            uploadedById: userId,
            duration: metadata.duration,
            size: processedAudio.size,
        });
    } catch (error) {
        await removeUploadedFile(file.path);
        if (processedFilePath) await removeUploadedFile(processedFilePath);
        throw error;
    }
};

export const listAudios = async ({ page, limit, ...filters }) => {
    const [items, total] = await audioRepository.listAudios({
        page,
        limit,
        ...filters,
    });

    return {
        items: items.map(formatAudio),
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
};

export const getAudioStats = async () => {
    const [totalAudioFiles, processedAndClassified, durationAggregate] =
        await audioRepository.getAudioStats();

    return {
        totalAudioFiles,
        processedAndClassified,
        totalAudioHours: (durationAggregate._sum.duration ?? 0) / 3600,
    };
};

export const getAudio = async (id) => {
    const audio = await audioRepository.findAudioById(id);
    if (!audio) {
        throw Errors.AUDIO_NOT_FOUND();
    }
    return audio;
};

export const getOwnedAudio = async (id, userId) => {
    const audio = await audioRepository.findOwnedAudio(id, userId);
    if (!audio) {
        throw Errors.AUDIO_NOT_FOUND();
    }
    return audio;
};

export const getAudioFile = async (id) => {
    const audio = await getAudio(id);
    const filePath = getAudioFilePath(audio.storageKey);
    try {
        await access(filePath);
    } catch (error) {
        if (error.code === "ENOENT") {
            throw Errors.AUDIO_FILE_NOT_FOUND();
        }
        throw error;
    }
    return { audio, filePath };
};

export const deleteAudio = async (id, userId) => {
    const audio = await audioRepository.deleteAudio(id, userId);
    if (!audio) {
        throw Errors.AUDIO_NOT_FOUND();
    }

    await removeUploadedFile(getAudioFilePath(audio.storageKey));

    const chunkFilePaths = audio.chunks.map(
        ({ storageKey }) => getChunkFilePath(storageKey),
    );
    await Promise.all(chunkFilePaths.map(removeUploadedFile));

    const chunkDirectories = new Set(chunkFilePaths.map((filePath) => path.dirname(filePath)));
    await Promise.all([...chunkDirectories].map(async (directory) => {
        try {
            await rmdir(directory);
        } catch (error) {
            if (error.code !== "ENOENT" && error.code !== "ENOTEMPTY") {
                throw error;
            }
        }
    }));
};

export const getChunks = async (audioId) => {
    const audio = await getAudio(audioId);
    return audioRepository.listChunks(audio.id);
};
