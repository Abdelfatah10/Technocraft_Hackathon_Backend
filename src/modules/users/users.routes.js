import { Router } from "express";
import * as usersController from "./users.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import validate from "../../middleware/validate.middleware.js";
import { 
    registerSchema 
} from "../auth/auth.validator.js";
import { 
    listUsersSchema 
} from "./users.validator.js";

const usersRoutes = Router();

usersRoutes.use(authenticate);

usersRoutes.post("/", validate(registerSchema), usersController.createUser);
usersRoutes.get("/", validate(listUsersSchema, "query"), usersController.listUsers);
usersRoutes.get("/:userId", usersController.getUser);
usersRoutes.delete("/:userId", usersController.deleteUser);


export default usersRoutes;
