import multer from "multer";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { Errors } from "../errors/errors.js";

export const AUDIO_UPLOAD_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../uploads");
const AUDIO_EXTENSIONS = new Set([".mp3", ".wav", ".m4a", ".flac", ".ogg", ".aac"]);
const AUDIO_MIME_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/x-m4a",
  "audio/flac",
  "audio/x-flac",
  "audio/ogg",
  "audio/aac",
  "audio/aacp",
  "audio/vnd.dlna.adts", // AAC ADTS
  "application/ogg",
]);
const MAX_AUDIO_SIZE = 200 * 1024 * 1024;

mkdirSync(AUDIO_UPLOAD_DIR, { recursive: true });

export const audioUpload = multer({
    storage: multer.diskStorage({
        destination: AUDIO_UPLOAD_DIR,
        filename: (req, file, callback) => {
            callback(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
        },
    }),
    fileFilter: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();
        if (!AUDIO_EXTENSIONS.has(extension) || !AUDIO_MIME_TYPES.has(file.mimetype)) {
            return callback(Errors.INVALID_AUDIO_TYPE());
        }
        callback(null, true);
    },
    limits: { fileSize: MAX_AUDIO_SIZE },
});