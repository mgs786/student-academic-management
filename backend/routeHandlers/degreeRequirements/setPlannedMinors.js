import { logger } from "../../config/logger.js";
import Result from "../../models/result.js";
import { StatusCodes } from "http-status-codes";
import ShareMessages from "../../models/shareMessages.js";
import { getCurrentTerm } from "../../services/termUtils.js";
import Joi from "joi";
import { Student } from "../../models/userModel.js";
import { MinorDegreeRequirements } from "../../models/degreeRequirementsModel.js";

const minorSchema = Joi.object({
  code: Joi.string().required(),
});

const minorsArraySchema = Joi.array().items(minorSchema).required();

export async function setPlannedMinors(req, res) {
  try {
    // Validate shape of plannedMinors
    const { error, value } = minorsArraySchema.validate(req.body.plannedMinors);
    if (error) {
      logger.error(error);
      return Result.failure(res, StatusCodes.BAD_REQUEST, error.details[0].message);
    }

    const plannedMinors = value;
    const minorToVersionMap = {};
    const currentTerm = await getCurrentTerm();

    /**
     * Populate `minorToVersionMap` with the latest degree requirement version of each minor. If
     * there is no degree requirement data for the minor, use the current term as a fallback.
     */
    for (const minor of plannedMinors) {
      const key = minor.code;

      if (key in minorToVersionMap) {
        return Result.failure(res, StatusCodes.BAD_REQUEST, "Error. Duplicate planned minors.");
      } else {
        const degreeReq = await MinorDegreeRequirements.findOne({
          "minor.minorName": minor.code,
        })
          .select("version")
          .sort({ "version.year": -1, "version.semesterOrder": -1 })
          .lean();

        minorToVersionMap[key] = degreeReq?.version ?? currentTerm;
      }
    }

    await Student.updateOne(
      {
        _id: req.authUser._id,
      },
      {
        $set: {
          plannedMinors: plannedMinors.map((minor) => ({
            minorName: minor.code,
            degreeRequirementsVersion: minorToVersionMap[minor.code],
          })),
        },
      }
    );

    Result.success(res, StatusCodes.NO_CONTENT, ShareMessages.SUCCESS);
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Failed to set student's planned minors."
    );
  }
}
