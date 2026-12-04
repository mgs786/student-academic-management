import { StatusCodes } from "http-status-codes";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import RegistrationHold from "../../models/registrationHoldModel.js";

export async function getRegistrationHolds(req, res) {
  try {
    const { authUser } = req;
    const { studentId } = req.params;

    let targetStudentId;
    if (authUser.role === "student") {
      targetStudentId = authUser._id;
    } else {
      targetStudentId = studentId;
    }

    let holds = await RegistrationHold.find({ blockedStudent: targetStudentId }).select(
      "_id type placedBy createdAt"
    );

    holds = holds.map((hold) => ({
      ...hold,
      placedBy: `${hold.placedBy.name.first} ${hold.placedBy.name.last}`,
    }));

    Result.success(res, StatusCodes.OK, ShareMessages.SUCCESS, { holds });
  } catch (error) {
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Unexpected failure in fetch student's registration holds."
    );
  }
}
