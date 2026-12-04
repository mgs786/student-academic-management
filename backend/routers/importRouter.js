import express from "express";
import multer from "multer";
import { scrapeCourseCatalog } from "../routeHandlers/import/scrapeCourseCatalog.js";
import { importUsers } from "../routeHandlers/import/importUsers.js";
import { importDegreeRequirements } from "../routeHandlers/import/importDegreeRequirements.js";
import { importClassSchedule } from "../routeHandlers/import/importClassSchedule.js";
import { importAcademicCalendar } from "../routeHandlers/import/importAcademicCalendar.js";
import { authorize } from "../middleware/authorize.js";
import { validateYamlUpload } from "../routeHandlers/import/middleware/validateYamlUpload.js";
import { getUserImportLogs } from "../routeHandlers/import/getUserImportLogs.js";
import { getDegreeAdmissionReqImportLogs } from "../routeHandlers/import/getDegreeAdmissionReqImportLogs.js";
import { getAcademicCalendarImportLogs } from "../routeHandlers/import/getAcademicCalendarImportLogs.js";

const importRouter = express.Router();

const storage = multer.memoryStorage();
const upload = multer({ storage });

importRouter.use(authorize(["registrar"]));

importRouter.get("/logs/user-data", getUserImportLogs);
importRouter.get("/logs/degree-admission-requirements", getDegreeAdmissionReqImportLogs);
importRouter.get("/logs/academic-calendar", getAcademicCalendarImportLogs);

importRouter.post("/user-data", upload.single("file"), validateYamlUpload, importUsers);
importRouter.post("/course-catalog", scrapeCourseCatalog);
importRouter.post("/class-schedule", upload.single("file"), importClassSchedule);
importRouter.post(
  "/degree-requirements",
  upload.single("file"),
  validateYamlUpload,
  importDegreeRequirements
);
importRouter.post("/academic-calendar", upload.single("file"), importAcademicCalendar);

export default importRouter;
