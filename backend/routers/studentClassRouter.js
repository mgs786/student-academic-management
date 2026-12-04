import express from "express";
import { getStudentClassSchedule } from "../routeHandlers/studentClass/getStudentClassSchedule.js";
import { authorize } from "../middleware/authorize.js";

const studentClassScheduleRouter = express.Router();

studentClassScheduleRouter.get("/classes", authorize(["student"]), getStudentClassSchedule);

export default studentClassScheduleRouter;
