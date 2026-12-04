import express from "express";
import { getInstructorClasses } from "../routeHandlers/instructor/getInstructorClasses.js";
import { getClassRoster } from "../routeHandlers/instructor/getClassRoster.js";
import { editGrades } from "../routeHandlers/instructor/editGrades.js";
import { authorize } from "../middleware/authorize.js";

const instructorRouter = express.Router();

// fetch instructor's classes
instructorRouter.get("/classes", authorize(["instructor"]), getInstructorClasses);

// fetch class roster
instructorRouter.get("/class/:classId/roster", authorize(["instructor"]), getClassRoster);

// submit grades
instructorRouter.put("/class/:classId/grades", authorize(["instructor"]), editGrades);

export default instructorRouter;
