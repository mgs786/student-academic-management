import express from "express";
import cors from "cors";
import qs from "qs";
import { env } from "./config/env.js";
import cookieParser from "cookie-parser";
import authRouter from "./routers/authRouter.js";
import importRouter from "./routers/importRouter.js";
import searchRouter from "./routers/searchRouter.js";
import editRouter from "./routers/editRouter.js";
import multer from "multer";
import Result from "./models/result.js";
import ShareMessages from "./models/shareMessages.js";
import courseCatalogRouter from "./routers/courseRouter.js";
import dashboardRouter from "./routers/dashboardRouter.js";
import academicHistoryRouter from "./routers/academicHistoryRouter.js";
import studentClassScheduleRouter from "./routers/studentClassRouter.js";
import { authenticate } from "./middleware/authenticate.js";
import currentDateRouter from "./routers/currentDateRouter.js";
import registrationRouter from "./routers/registrationRouter.js";
import instructorRouter from "./routers/instructorRouter.js";
import schedulePlanningRouter from "./routers/schedulePlanningRouter.js";
import programChangeRequestRouter from "./routers/programChangeRequest.js";
import registrationScheduleRouter from "./routers/registrationSchedule.js";
import degreeRequirementsRouter from "./routers/degreeRequirementsRouter.js";
import exportRouter from "./routers/exportRouter.js";
import studentHandlerRouter from "./routers/studentRouter.js";
import studentProfileRouter from "./routers/studentProfileRouter.js";

export const app = express();

// General middleware
app.use(
  cors({
    origin: [env.CLIENT_URL], // Allowed origins
    credentials: true, // Allow cookies in request
    methods: "GET,HEAD,PUT,PATCH,POST,DELETE", // Allowed HTTP methods
  })
);
app.use(express.json());
app.use(cookieParser());
// (TP: Claude) Parses nested objects in URL query parameters
app.set("query parser", (str) =>
  qs.parse(str, {
    allowDots: true, // Allows dot notation
    depth: 5, // Limits nesting depth for security
  })
);

// Public routes
app.use("/api/auth", authRouter);

// Require authentication for all the following routes
app.use(authenticate);

// Protected routes (requires authentication)
app.use("/api/import", importRouter);
app.use("/api/export", exportRouter);
app.use("/api/search", searchRouter);
app.use("/api/edit", editRouter);
app.use("/api/courses", courseCatalogRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/academic-history", academicHistoryRouter);
app.use("/api/current-date", currentDateRouter);
app.use("/api/registration", registrationRouter);
app.use("/api/instructor", instructorRouter);
app.use("/api/schedule", schedulePlanningRouter);
app.use("/api/program-change-request", programChangeRequestRouter);
app.use("/api/studentClass", studentClassScheduleRouter);
app.use("/api/registration-schedule", registrationScheduleRouter);
app.use("/api/degree-requirements", degreeRequirementsRouter);
app.use("/api/student", studentHandlerRouter);
app.use("/api/student-profile", studentProfileRouter);

// Global error handling
// Must be defined after all other app.use() and routes
app.use((err, req, res, next) => {
  console.error(err.stack);

  const code = err.status || 500;
  const message = err.message || ShareMessages.SERVER_ERROR;

  // Handle Multer-specific errors (e.g., file upload issues)
  if (err instanceof multer.MulterError) {
    return Result.failure(res, 400, err.message);
  }

  return Result.failure(res, code, message);
});
