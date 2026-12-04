import { StatusCodes } from "http-status-codes";
import { UserImportLog } from "../../models/importLogModel.js";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import { logger } from "../../config/logger.js";

export async function getUserImportLogs(req, res) {
  try {
    const logs = await UserImportLog.find({ registrar: req.authUser._id })
      .select(
        "_id status fileName userImportErrors classScheduleErrors transferCourseErrors createdAt"
      )
      .sort({ createdAt: -1 });

    Result.success(res, StatusCodes.OK, ShareMessages.SUCCESS, {
      logs,
    });
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Failed to fetch user import logs."
    );
  }
}
