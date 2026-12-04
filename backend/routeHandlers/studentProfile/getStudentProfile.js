import { StatusCodes } from "http-status-codes";
import Result from "../../models/result.js";
import { Student } from "../../models/userModel.js";

export async function getStudentProfile(req, res) {
  try {
    const { studentId } = req.params;

    const student = await Student.findById(studentId).select("sbuId name  classStanding ");

    Result.success(res, StatusCodes.OK, "Success", student);
  } catch (error) {
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Could not fetch student dashboard info."
    );
  }
}
