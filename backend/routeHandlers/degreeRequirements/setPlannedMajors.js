import { MajorDegreeRequirements } from "../../models/degreeRequirementsModel.js";
import { logger } from "../../config/logger.js";
import Result from "../../models/result.js";
import { StatusCodes } from "http-status-codes";
import ShareMessages from "../../models/shareMessages.js";
import { getCurrentTerm } from "../../services/termUtils.js";
import Joi from "joi";
import { Student } from "../../models/userModel.js";

const majorSchema = Joi.object({
  code: Joi.string().required(),
  degree: Joi.string().required(),
});

const majorsArraySchema = Joi.array().items(majorSchema).required();

export async function setPlannedMajors(req, res) {
  try {
    // Validate shape of plannedMajors
    const { error, value } = majorsArraySchema.validate(req.body.plannedMajors);
    if (error) {
      logger.error(error);
      return Result.failure(res, StatusCodes.BAD_REQUEST, error.details[0].message);
    }

    const plannedMajors = value;
    const majorToVersionMap = {};
    const currentTerm = await getCurrentTerm();

    /**
     * Populate `majorToVersionMap` with the latest degree requirement version of each major. If
     * there is no degree requirement data for the major, use the current term as a fallback.
     */
    for (const major of plannedMajors) {
      const key = `${major.code} ${major.degree}`;

      // Verify there are no duplicate planned majors
      if (key in majorToVersionMap) {
        return Result.failure(res, StatusCodes.BAD_REQUEST, "Error. Duplicate planned majors.");
      } else {
        const degreeReq = await MajorDegreeRequirements.findOne({
          "major.majorName": major.code,
          "major.degree": major.degree,
        })
          .select("version")
          .sort({ "version.year": -1, "version.semesterOrder": -1 })
          .lean();

        majorToVersionMap[key] = degreeReq?.version ?? currentTerm;
      }
    }

    await Student.updateOne(
      {
        _id: req.authUser._id,
      },
      {
        $set: {
          plannedMajors: plannedMajors.map((major) => ({
            majorName: major.code,
            degree: major.degree,
            degreeRequirementsVersion: majorToVersionMap[`${major.code} ${major.degree}`],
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
      "Internal server error. Failed to set student's planned majors."
    );
  }
}
