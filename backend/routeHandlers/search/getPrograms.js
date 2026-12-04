import { StatusCodes } from "http-status-codes";
import Joi from "joi";
import { logger } from "../../config/logger.js";
import ProgramDao from "../../dao/programDao.js";
import Result from "../../models/result.js";

export async function getProgramsByType(req, res) {
  const [isValid, errMsg] = validArgs(req);
  if (!isValid) {
    logger.error(errMsg);
    return Result.failure(res, StatusCodes.BAD_REQUEST, errMsg);
  }

  const { requestType } = req.query;
  const searchResult = await ProgramDao.getAllProgramsByType(requestType);
  if (searchResult.success) {
    return Result.success(res, StatusCodes.OK, searchResult.message, {
      programs: searchResult.data,
    });
  }

  logger.error(`Failed to retrieve programs of type ${requestType}: ${searchResult.message}`);
  return Result.failure(res, searchResult.code, searchResult.message);
}

function validArgs(req) {
  const programQuerySchema = Joi.object({
    requestType: Joi.string().valid("major", "minor").required(),
  });
  const { error } = programQuerySchema.validate(req.query, {
    stripUnknown: true,
    convert: true,
  });
  if (error) 
    return [false, error.details[0].message];
  return [true, null];
}
