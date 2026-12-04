import { StatusCodes } from "http-status-codes";
import Result from "../../models/result.js";
import { logger } from "../../config/logger.js";
import RegistrationSchedule from "../../models/registrationScheduleModel.js";

export async function updateRegistrationSchedule(req, res) {
  try {
    const { scheduleId } = req.params;

    const {
      thresholdU4,
      thresholdU3,
      thresholdU2,
      thresholdU1,
      upperU4EnrollmentDate,
      lowerU4EnrollmentDate,
      upperU3EnrollmentDate,
      lowerU3EnrollmentDate,
      upperU2EnrollmentDate,
      lowerU2EnrollmentDate,
      upperU1EnrollmentDate,
      lowerU1EnrollmentDate,
    } = req.body;

    const updatedSchedule = await RegistrationSchedule.findByIdAndUpdate(
      scheduleId,
      {
        thresholdU4,
        thresholdU3,
        thresholdU2,
        thresholdU1,
        upperU4EnrollmentDate,
        lowerU4EnrollmentDate,
        upperU3EnrollmentDate,
        lowerU3EnrollmentDate,
        upperU2EnrollmentDate,
        lowerU2EnrollmentDate,
        upperU1EnrollmentDate,
        lowerU1EnrollmentDate,
      },
      { new: true }
    );

    Result.success(res, StatusCodes.OK, "Success", {
      updatedSchedule,
    });
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Could not fetch student dashboard info."
    );
  }
}
