import UserDao from "../../dao/userDao.js";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import Joi from "joi";
import { StatusCodes } from "http-status-codes";

export async function getStudentPrograms(req, res) {
  const [valid, error] = validArgs(req);
  if (!valid) 
    return Result.failure(res, StatusCodes.BAD_REQUEST, error);

  const { _id } = req.authUser;
  const user = await UserDao.getStudentById(_id);
  if (!user) 
    return Result.failure(res, StatusCodes.NOT_FOUND, "User not found");

  if (req.query.type === "major") 
    return Result.success(res, StatusCodes.OK, ShareMessages.SUCCESS, { programs: user.data.majors || [] });
  return Result.success(res, StatusCodes.OK, ShareMessages.SUCCESS, { programs: user.data.minors || [] });
}

function validArgs(req) {
  const { authUser } = req;
  const { type } = req.query;
  const data = { ...authUser, type };
  const programQuerySchema = Joi.object({
    _id: Joi.string().required(),
    type: Joi.string().valid("major", "minor").required(),
  });
  const { error } = programQuerySchema.validate(data, {
    stripUnknown: true,
    convert: true,
  });
  if (error) {
    return [false, error.details[0].message];
  }
  return [true, null];
}
