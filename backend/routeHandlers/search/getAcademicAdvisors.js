import { StatusCodes } from "http-status-codes";
import { AcademicAdvisor } from "../../models/userModel.js";
import { logger } from "../../config/logger.js";
import Result from "../../models/result.js";
import Joi from "joi";

const advisorQuerySchema = Joi.object({
  sbuId: Joi.string().trim().allow(""),
  firstName: Joi.string().trim().allow(""),
  lastName: Joi.string().trim().allow(""),
  level: Joi.string().trim().allow(""), // Academic advisor level
  college: Joi.string().trim().allow(""), // College acronym
  dept: Joi.string().trim().allow(""), // Subject
  page: Joi.number().integer().min(1),
});

export async function getAcademicAdvisors(req, res) {
  try {
    // Validate query parameters in request; error if invalid
    const { error, value } = advisorQuerySchema.validate(req.query, {
      stripUnknown: true,
      convert: true, // Convert types
    });
    if (error) {
      logger.error(error);
      Result.failure(res, StatusCodes.BAD_REQUEST, error.details[0].message);
      return;
    }

    const { sbuId, firstName, lastName, level, college, dept, page } = value;

    // Construct filter object
    const filters = {};
    if (sbuId) {
      const sbuIdNumber = Number(sbuId);
      filters.sbuId = isNaN(sbuIdNumber) ? null : sbuIdNumber;
    }
    if (firstName) filters["name.first"] = { $regex: `^${firstName}`, $options: "i" };
    if (lastName) filters["name.last"] = { $regex: `^${lastName}`, $options: "i" };
    if (level) filters.level = level;
    if (college) filters.collegeAcronyms = college;
    if (dept) filters.subjects = dept;

    const limit = 20; // Max academic advisors entries to send back in response
    const skip = (page - 1) * limit; // # of entries to skip in query result

    // Query for both academic advisors and their count for pagination
    const [academicAdvisors, totalEntries] = await Promise.all([
      AcademicAdvisor.find(filters)
        .select("_id sbuId email name.first name.last level collegeAcronyms subjects")
        .skip(skip)
        .limit(limit)
        .lean(),
      AcademicAdvisor.countDocuments(filters),
    ]);

    Result.success(res, StatusCodes.OK, "Success", {
      academicAdvisors,
      totalEntries,
      totalPages: Math.ceil(totalEntries / limit),
    });
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Could not fetch academic advisors."
    );
  }
}
