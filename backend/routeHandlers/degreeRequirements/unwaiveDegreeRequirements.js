import { DegreeRequirementWaiver } from "../../models/degreeRequirementWaiverModel.js";
import Joi from "joi";
import Result from "../../models/result.js";
import { StatusCodes } from "http-status-codes";
import ShareMessages from "../../models/shareMessages.js";
import { Student } from "../../models/userModel.js";
import { logger } from "../../config/logger.js";

const bodySchema = Joi.object({
  studentId: Joi.string().required(),
  course: Joi.object({
    subject: Joi.string().required(),
    courseNum: Joi.number().required(),
  }),
});

export async function unwaiveDegreeRequirements(req, res) {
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

    const result = await DegreeRequirementWaiver.deleteOne({
      student: studentId,
      waivedCourse: course,
    });

    // Verify a DegreeRequirementWaiver was deleted
    if (result.deletedCount !== 1) {
      return Result.failure(
        res,
        StatusCodes.NOT_FOUND,
        `A waiver for ${course.subject} ${course.courseNum} does not exist.`,
        { errorType: "WAIVER_NOT_FOUND" }
      );
    }

    // Add audit log entry for student
    student.auditLogEntries.unshift({
      placedBy: "Registrar",
      actionType: "UNWAIVE DEGREE REQUIREMENTS",
      actionDescription: `Unwaived: ${course.subject} ${course.courseNum}`,
    });
    await student.save();

    Result.success(res, StatusCodes.NO_CONTENT, ShareMessages.SUCCESS);
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Failed to unwaive degree requirement for student."
    );
  }
}
