import express from "express";
import { authorize } from "../middleware/authorize.js";
import { getDegreeAdmissionRequirementsStatus } from "../routeHandlers/degreeRequirements/getDegreeAdmissionRequirementsStatus.js";
import { getPrograms } from "../routeHandlers/degreeRequirements/getPrograms.js";
import { setPlannedMajors } from "../routeHandlers/degreeRequirements/setPlannedMajors.js";
import { setPlannedMinors } from "../routeHandlers/degreeRequirements/setPlannedMinors.js";
import { waiveDegreeRequirements } from "../routeHandlers/degreeRequirements/waiveDegreeRequirements.js";
import { unwaiveDegreeRequirements } from "../routeHandlers/degreeRequirements/unwaiveDegreeRequirements.js";

/**
 * Router that involves endpoints relating to both degree and admission requirements.
 */
const degreeRequirementsRouter = express.Router();

// Fetches student's degree requirements statuses for their declared and planned majors and minors
degreeRequirementsRouter.get(
  "/status/:studentId",
  authorize(["student", "registrar", "academic_advisor"]),
  getDegreeAdmissionRequirementsStatus
);

// Fetches available programs offered by SBU
degreeRequirementsRouter.get("/programs", authorize(["student"]), getPrograms);

// Edits a student's planned majors/minors
degreeRequirementsRouter.put("/planned-majors", authorize(["student"]), setPlannedMajors);
degreeRequirementsRouter.put("/planned-minors", authorize(["student"]), setPlannedMinors);

// Waives student's degree requirements
degreeRequirementsRouter.post("/waive/degree", authorize(["registrar"]), waiveDegreeRequirements);

// Unwaives student's degree requirements
degreeRequirementsRouter.post(
  "/unwaive/degree",
  authorize(["registrar"]),
  unwaiveDegreeRequirements
);

export default degreeRequirementsRouter;
