import { StatusCodes } from "http-status-codes";
import { Instructor } from "../../models/userModel.js";
import { logger } from "../../config/logger.js";
import Result from "../../models/result.js";
import Joi from "joi";

const instructorQuerySchema = Joi.object({
  sbuId: Joi.string().trim().allow(""),
  firstName: Joi.string().trim().allow(""),
  lastName: Joi.string().trim().allow(""),
  page: Joi.number().integer().min(1),
});

export async function getInstructors(req, res) {
  try {
    // Validate query parameters in request; error if invalid
    const { error, value } = instructorQuerySchema.validate(req.query, {
      stripUnknown: true,
      convert: true, // Convert types
    });
    if (error) {
      logger.error(error);
      Result.failure(res, StatusCodes.BAD_REQUEST, error.details[0].message);
      return;
    }

    const { sbuId, firstName, lastName, page } = value;

    // Construct filter object
    const filters = {};
    if (sbuId) {
      const sbuIdNumber = Number(sbuId);
      filters.sbuId = isNaN(sbuIdNumber) ? null : sbuIdNumber;
    }
    if (firstName) filters["name.first"] = { $regex: `^${firstName}`, $options: "i" };
    if (lastName) filters["name.last"] = { $regex: `^${lastName}`, $options: "i" };

    const limit = 20; // Max instructor entries to send back in response
    const skip = (page - 1) * limit; // # of entries to skip in query result

    // Query for both instructors and their count for pagination
    const [instructors, totalEntries] = await Promise.all([
      Instructor.find(filters)
        .select("_id sbuId email name.first name.last")
        .skip(skip)
        .limit(limit)
        .lean(),
      Instructor.countDocuments(filters),
    ]);

    Result.success(res, StatusCodes.OK, "Success", {
      instructors,
      totalEntries,
      totalPages: Math.ceil(totalEntries / limit),
    });
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Could not fetch instructors."
    );
  }
}
