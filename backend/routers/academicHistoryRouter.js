import express from "express";
import { getStudentAcademicHistory } from "../routeHandlers/academicHistory/getStudentAcademicHistory.js";
import { authorize } from "../middleware/authorize.js";

const academicHistoryRouter = express.Router();

academicHistoryRouter.get(
  "/:studentId",
  authorize(["student", "registrar", "academic_advisor"]),
  getStudentAcademicHistory
);

export default academicHistoryRouter;
