import { StatusCodes } from "http-status-codes";
import UserDao from "../../dao/userDao.js";
import { Student } from "../../models/userModel.js";
import ClassModel from "../../models/classModel.js";
import { calculateCumGpa } from "../../services/calculateCumGpa.js";
import { calculateCumCredits } from "../../services/calculateCumCredits.js";
import { logger } from "../../config/logger.js";
import Result from "../../models/result.js";
import { semesterToOrderMap } from "../../models/shared/termSchema.js";
import Course from "../../models/courseModel.js";
import { getTermValue } from "../../services/termUtils.js";

export async function getStudentAcademicHistory(req, res) {
  try {
    // authUser is the requesting student user
    const { authUser } = req;
    const { studentId } = req.params;

    let targetStudentId;
    if (authUser.role === "student") {
      targetStudentId = authUser._id;
    } else {
      targetStudentId = studentId;
    }

    const history = await UserDao.getStudentAcademicHistory(targetStudentId);
    Result.success(res, StatusCodes.OK, "Success", history);
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Could not fetch student academic history."
    );
  }
}
