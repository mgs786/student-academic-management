import { DegreeRequirementWaiver } from "../../models/degreeRequirementWaiverModel.js";
import Joi from "joi";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import { StatusCodes } from "http-status-codes";
import { Student } from "../../models/userModel.js";
import { logger } from "../../config/logger.js";
import { getCurrentTerm } from "../../services/termUtils.js";

const bodySchema = Joi.object({
  studentId: Joi.string().required(),
  course: Joi.object({
    subject: Joi.string().required(),
    courseNum: Joi.number().required(),
  }),
});

export async function waiveDegreeRequirements(req, res) {
  try {
    // Validate shape of request body
    const { error, value } = bodySchema.validate(req.body);
    if (error) {
      logger.error(error);
      return Result.failure(res, StatusCodes.BAD_REQUEST, error.details[0].message);
    }

    const { studentId, course } = value;

    // Verify the student exists on SAM
    const student = await Student.findById(studentId);
    if (!student) {
      return Result.failure(res, StatusCodes.NOT_FOUND, "Student not found.");
    }

    const currentTerm = await getCurrentTerm();

    try {
      await DegreeRequirementWaiver.create({
        student: studentId,
        registrar: {
          ref: req.authUser._id,
          name: req.authUser.name,
        },
        waivedCourse: course,
        term: currentTerm,
      });
    } catch (error) {
      logger.error(error);

      // Check if the error is due to a duplicate DegreeRequirementWaiver
      if (error.code === 11000) {
        return Result.failure(
          res,
          StatusCodes.CONFLICT,
          `${course.subject} ${course.courseNum} has already been waived.`
        );
      } else {
        throw error;
      }
    }

    // Add audit log entry for student
    student.auditLogEntries.unshift({
      placedBy: "Registrar",
      actionType: "WAIVE DEGREE REQUIREMENTS",
      actionDescription: `Waived: ${course.subject} ${course.courseNum}`,
    });
    await student.save();

    Result.success(res, StatusCodes.NO_CONTENT, ShareMessages.SUCCESS);
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Failed to create degree requirement waiver for student."
    );
  }
}
