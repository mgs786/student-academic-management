import express from "express";
import { authorize } from "../middleware/authorize.js";
import { getRegistrationSchedule } from "../routeHandlers/registrationSchedule/getRegistrationSchedule.js";
import { updateRegistrationSchedule } from "../routeHandlers/registrationSchedule/updateRegistrationSchedule.js";

const registrationScheduleRouter = express.Router();

registrationScheduleRouter.get("/", authorize(["registrar"]), getRegistrationSchedule);

// update new registration schedule
registrationScheduleRouter.put(
  "/:scheduleId",
  authorize(["registrar"]),
  updateRegistrationSchedule
);

export default registrationScheduleRouter;
