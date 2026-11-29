import { Router } from "express";
import * as audioController from "./audio.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import validate from "../../middleware/validate.middleware.js";
import { audioUpload } from "../../middleware/upload.middleware.js";
import { listAudiosSchema } from "./audio.validator.js";

const audioRoutes = Router();

audioRoutes.use(authenticate);



audioRoutes.post(
    "/",
    audioUpload.single("audio"),
    audioController.uploadAudio,
);
audioRoutes.get("/", validate(listAudiosSchema, "query"), audioController.listAudios);
audioRoutes.get("/stats", audioController.getAudioStats);

audioRoutes.get("/:audioId/file", audioController.downloadAudio);
audioRoutes.get("/:audioId/chunks", audioController.listChunks);


audioRoutes.get("/:audioId", audioController.getAudio);

audioRoutes.delete("/:audioId", audioController.deleteAudio);



export default audioRoutes;
