import express from "express";
import { authorize } from "../middleware/authorize.js";
import getStudentSchedulePlan from "../routeHandlers/schedulePlanning/getStudentSchedulePlan.js";
import saveSchedulePlan from "../routeHandlers/schedulePlanning/saveSchedulePlan.js";

const schedulePlanningRouter = express.Router();

schedulePlanningRouter.get(
  "/find", 
  authorize(["student"]), 
  getStudentSchedulePlan
);

schedulePlanningRouter.post(
  "/save", 
  authorize(["student"]), 
  saveSchedulePlan
);

export default schedulePlanningRouter;
