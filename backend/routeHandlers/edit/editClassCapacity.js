import { ClassDao } from "../../dao/classDao.js";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";

function requestIsValid(req) {
  const classId = req.params.id;
  const newCapacity = req.body.newCapacity;
  let valid = true;
  if (!classId || !newCapacity) valid = false;
  if (typeof newCapacity !== "number" || newCapacity <= 0) valid = false;
  return [valid, classId, newCapacity];
}

export async function editClassCapacity(req, res) {
  const [isValid, classId, newCapacity] = requestIsValid(req);
  if (!isValid) return Result.failure(res, 400, ShareMessages.INVALID_REQUEST);
  const result = await ClassDao.editClassCapacity(classId, Number.parseInt(newCapacity));
  if (result.success) return Result.success(res, 200, ShareMessages.SUCCESS, result.data);
  return Result.failure(res, result.code, result.message);
}
