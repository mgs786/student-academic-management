import express from "express";
import { getStudentPrograms } from "../routeHandlers/programChangeRequest/getStudentPrograms.js";
import { authorize } from "../middleware/authorize.js";

const studentHandlerRouter = express.Router();

studentHandlerRouter.get("/program", authorize(["student"]), getStudentPrograms);

export default studentHandlerRouter;
