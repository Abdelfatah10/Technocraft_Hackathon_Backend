import { asyncHandler } from "../../utils/asyncHandler.js";
import { Errors } from "../../errors/errors.js";
import * as audioService from "./audio.service.js";


export const uploadAudio = asyncHandler(async (req, res) => {
    if (!req.file) {
        throw Errors.BAD_REQUEST("Audio file is required in the 'audio' field");
    }

    const audio = await audioService.uploadAudio(req.user.id, req.file);
    res.status(201).json({
        success: true,
        data: audioService.formatAudio(audio),
        code: "AUDIO_UPLOADED",
        message: "Audio uploaded successfully.",
    });
});

export const listAudios = asyncHandler(async (req, res) => {
    const result = await audioService.listAudios(req.validatedQuery);
    res.status(200).json({
        success: true,
        data: result,
        code: "AUDIOS_FETCHED",
        message: "Audios fetched successfully.",
    });
});

export const getAudioStats = asyncHandler(async (req, res) => {
    const stats = await audioService.getAudioStats();
    res.status(200).json({
        success: true,
        data: stats,
        code: "AUDIO_STATS_FETCHED",
        message: "Audio statistics fetched successfully.",
    });
});

export const getAudio = asyncHandler(async (req, res) => {
    const audio = await audioService.getAudio(req.params.audioId);
    res.status(200).json({
        success: true,
        data: audioService.formatAudio(audio),
        code: "AUDIO_FETCHED",
        message: "Audio fetched successfully.",
    });
});

export const downloadAudio = asyncHandler(async (req, res) => {
    const { audio, filePath } = await audioService.getAudioFile(req.params.audioId);
    res.download(filePath, audio.filename);
});

export const deleteAudio = asyncHandler(async (req, res) => {
    await audioService.deleteAudio(req.params.audioId, req.user.id);
    res.status(200).json({
        success: true,
        data: null,
        code: "AUDIO_DELETED",
        message: "Audio deleted successfully.",
    });
});

export const listChunks = asyncHandler(async (req, res) => {
    const chunks = await audioService.getChunks(req.params.audioId);
    res.status(200).json({
        success: true,
        data: chunks,
        code: "AUDIO_CHUNKS_FETCHED",
        message: "Audio chunks fetched successfully.",
    });
});

