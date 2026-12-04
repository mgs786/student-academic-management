import Program from "../../models/programModel.js";
import { getProgramName } from "../../memoryStore/subjectToProgramNameMap.js";
import { logger } from "../../config/logger.js";
import Result from "../../models/result.js";
import { StatusCodes } from "http-status-codes";
import ShareMessages from "../../models/shareMessages.js";

export async function getPrograms(req, res) {
  try {
    const programs = await Program.find().select("type name degree").lean();

    const majors = [];
    const minors = [];

    for (const program of programs) {
      if (program.type === "major") {
        majors.push({
          code: program.name,
          degree: program.degree,
          label: `${getProgramName(program.name) ?? program.name} (${program.degree})`,
        });
      } else {
        minors.push({
          code: program.name,
          label: getProgramName(program.name) ?? program.name,
        });
      }
    }

    // Sort by label
    majors.sort((a, b) => a.label.localeCompare(b.label));
    minors.sort((a, b) => a.label.localeCompare(b.label));

    Result.success(res, StatusCodes.OK, ShareMessages.SUCCESS, {
      majors,
      minors,
    });
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Failed to retrieve info on offered programs."
    );
  }
}
