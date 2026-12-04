import express from "express";
import { authorize } from "../middleware/authorize.js";
import { getStudentProfile } from "../routeHandlers/studentProfile/getStudentProfile.js";

const studentProfileRouter = express.Router();

// Fetch student information
studentProfileRouter.get(
  "/:studentId",
  authorize(["registrar", "academic_advisor"]),
  getStudentProfile
);

export default studentProfileRouter;
