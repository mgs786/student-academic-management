import { StatusCodes } from "http-status-codes";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import { logger } from "../../config/logger.js";
import { getCurrentTerm } from "../../services/termUtils.js";

export async function fetchCurrentTerm(req, res) {
  try {
    const currentTerm = await getCurrentTerm();

    Result.success(res, StatusCodes.OK, ShareMessages.SUCCESS, {
      currentTerm,
    });
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Failed to fetch current term."
    );
  }
}
