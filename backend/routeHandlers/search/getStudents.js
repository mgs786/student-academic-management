import { StatusCodes } from "http-status-codes";
import { Student } from "../../models/userModel.js";
import { Types } from "mongoose";
import { logger } from "../../config/logger.js";
import Result from "../../models/result.js";
import Joi from "joi";
import RegistrationHold from "../../models/registrationHoldModel.js";

const studentQuerySchema = Joi.object({
  sbuId: Joi.string().trim().allow(""),
  firstName: Joi.string().trim().allow(""),
  lastName: Joi.string().trim().allow(""),
  college: Joi.string().trim().allow(""),
  aoi: Joi.string().trim().allow(""),
  major: Joi.string().trim().allow(""),
  minor: Joi.string().trim().allow(""),
  actualGraduationTerm: Joi.alternatives().try(
    // If provided
    Joi.object({
      semester: Joi.string().trim(),
      year: Joi.number(),
    }),
    // If not provided
    Joi.string().allow("")
  ),
  page: Joi.number().integer().min(1),
});

export async function getStudents(req, res) {
  try {
    // Validate query parameters in request; error if invalid
    const { error, value } = studentQuerySchema.validate(req.query, {
      stripUnknown: true,
      convert: true, // Convert types
    });
    if (error) {
      logger.error(error);
      Result.failure(res, StatusCodes.BAD_REQUEST, error.details[0].message);
      return;
    }

    const { sbuId, firstName, lastName, college, aoi, major, minor, actualGraduationTerm, page } =
      value;

    // Construct filter object
    const filters = {};
    if (sbuId) {
      const sbuIdNumber = Number(sbuId);
      filters.sbuId = isNaN(sbuIdNumber) ? null : sbuIdNumber;
    }
    if (firstName) filters["name.first"] = { $regex: `^${firstName}`, $options: "i" };
    if (lastName) filters["name.last"] = { $regex: `^${lastName}`, $options: "i" };
    if (college) filters.collegeAcronym = college;
    if (aoi) filters.aoi = aoi;
    if (major) filters["majors.majorName"] = major;
    if (minor) filters["minors.minorName"] = minor;
    if (actualGraduationTerm) {
      filters["actualGraduationTerm.semester"] = actualGraduationTerm.semester;
      filters["actualGraduationTerm.year"] = actualGraduationTerm.year;
    }

    const limit = 20; // Max students entries to send back in response
    const skip = (page - 1) * limit; // # of entries to skip in database

    // Query for both students and their count for pagination
    const [students, totalEntries] = await Promise.all([
      Student.find(filters)
        .select(
          `
            _id sbuId email name.first name.last collegeAcronym aoi majors.majorName majors.degree
            minors.minorName actualGraduationTerm classStanding
          `
        )
        .skip(skip)
        .limit(limit)
        .lean(),
      Student.countDocuments(filters),
    ]);

    // Query for student's registration holds
    const registrationHoldFilters = students.map((student) => ({
      blockedStudent: student._id,
    }));
    const registrationHolds = await RegistrationHold.find({
      $or: registrationHoldFilters,
    })
      .select("-_id blockedStudent type")
      .lean();

    if (req.authUser.role === "registrar") {
      // Determine whether or not each student has a financial hold
      for (const student of students) {
        student.hasHold = checkStudentHasHold(student, registrationHolds, "financial");
      }
    } else {
      const advisor = req.authUser;

      /**
       * Determine whether or not each student has an advising hold. If the academic advisor is not
       * allowed to know due to their advisor level and the colleges/departments they're in, the
       * `hasHold` field for the student is set to null.
       */
      if (advisor.advisorLevel === "university") {
        for (const student of students) {
          student.hasHold = checkStudentHasHold(student, registrationHolds, "advising");
        }
      } else if (advisor.advisorLevel === "college") {
        for (const student of students) {
          if (advisor.advisorCollegeAcronyms.includes(student.collegeAcronym)) {
            student.hasHold = checkStudentHasHold(student, registrationHolds, "advising");
          } else {
            student.hasHold = null;
          }
        }
      } else if (advisor.advisorLevel === "department") {
        for (const student of students) {
          if (
            advisor.advisorSubjects.some((subject) =>
              student.majors.some((major) => major.majorName === subject)
            )
          ) {
            student.hasHold = checkStudentHasHold(student, registrationHolds, "advising");
          } else {
            student.hasHold = null;
          }
        }
      } else {
        logger.warn(`Unknown academic advisor level: ${advisor.advisorLevel}`);
      }
    }

    Result.success(res, StatusCodes.OK, "Success", {
      students,
      totalEntries,
      totalPages: Math.ceil(totalEntries / limit),
    });
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Could not fetch students."
    );
  }
}

/**
 * Returns true if `student` has a registration hold of `holdType` based on `registrationHolds`.
 * Otherwise, returns false.
 *
 * @param {{
 *  _id: Types.ObjectId;
 * }} student
 * @param {[{
 *  blockedStudent: Types.ObjectId;
 *  type: "advising" | "financial";
 * }]} registrationHolds
 * @param {"advising" | "financial"} holdType
 * @returns {Boolean}
 */
function checkStudentHasHold(student, registrationHolds, holdType) {
  return registrationHolds.some(
    (hold) => hold.blockedStudent.equals(student._id) && hold.type === holdType
  );
}
