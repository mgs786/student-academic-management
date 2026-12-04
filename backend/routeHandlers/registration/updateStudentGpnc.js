import { StatusCodes } from "http-status-codes";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import ClassModel from "../../models/classModel.js";

export async function updateStudentGpnc(req, res) {
  try {
    const { authUser } = req;
    const updates = req.body.updates?.updates;

    for (const cls of updates) {
      const { classId, gpnc } = cls;
      const sbuClass = await ClassModel.findById(classId);

      const student = sbuClass.enrolledStudents.find(
        (student) => student.student.toString() === authUser._id.toString()
      );

      student.gpnc = gpnc;

      await sbuClass.save();
    }

    return Result.success(res, StatusCodes.OK, ShareMessages.SUCCESS, "Updated successfully");
  } catch (error) {
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Unexpected failure in fetch student's registration holds."
    );
  }
}
