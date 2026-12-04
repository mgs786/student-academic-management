import { StatusCodes } from "http-status-codes";
import { DegreeAdmissionRequirementsLog } from "../../models/importLogModel.js";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import { logger } from "../../config/logger.js";

export async function getDegreeAdmissionReqImportLogs(req, res) {
  try {
    const logs = await DegreeAdmissionRequirementsLog.find({ registrar: req.authUser._id }).sort({
      createdAt: -1,
    });

    Result.success(res, StatusCodes.OK, ShareMessages.SUCCESS, {
      logs,
    });
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Failed to fetch import logs for degree and admission requirements."
    );
  }
}
