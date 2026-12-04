import { StatusCodes } from "http-status-codes";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import { Student } from "../../models/userModel.js";
import RegistrationHold from "../../models/registrationHoldModel.js";

export async function placeRegistrationHold(req, res) {
  const { authUser } = req;
  const holdType = req.authUser.role === "academic_advisor" ? "advising" : "financial";

  try {
    const studentId = req.body.studentId;

    // Ensure the student exists
    const student = await Student.findById(studentId).select(
      "_id collegeAcronym majors auditLogEntries"
    );
    if (student === null) {
      return Result.failure(res, StatusCodes.BAD_REQUEST, "Student was not found.");
    }

    if (req.authUser.role === "academic_advisor") {
      const advisor = req.authUser;

      // Ensure college academic advisor is in the same college as student
      if (
        advisor.advisorLevel === "college" &&
        !advisor.advisorCollegeAcronyms.includes(student.collegeAcronym)
      ) {
        return Result.failure(
          res,
          StatusCodes.FORBIDDEN,
          "The college-level academic advisor is not in the same college as the student."
        );
      }

      // Ensure department academic advisor is in the same department as student
      if (
        advisor.advisorLevel === "department" &&
        !advisor.advisorSubjects.some((subject) =>
          student.majors.some((major) => major.majorName === subject)
        )
      ) {
        return Result.failure(
          res,
          StatusCodes.FORBIDDEN,
          "The department-level academic advisor is not in the same department as the student."
        );
      }
    }

    // Attempt to place registration hold on student
    await RegistrationHold.create({
      blockedStudent: studentId,
      type: holdType,
      placedBy: {
        userRef: req.authUser._id,
        name: {
          first: req.authUser.name.first,
          last: req.authUser.name.last,
        },
      },
    });

    student.auditLogEntries.unshift({
      placedBy:
        authUser.role === "registrar"
          ? "Registrar"
          : `${authUser.name.first} ${authUser.name.last}`,
      actionType: `${holdType.toUpperCase()} HOLD`,
      actionDescription: `${holdType.charAt(0).toUpperCase() + holdType.slice(1)} Hold Added`,
    });

    await student.save();

    Result.success(res, StatusCodes.NO_CONTENT, ShareMessages.SUCCESS);
  } catch (error) {
    // Check if the error is due to a duplicate RegistrationHold
    if (error.code === 11000) {
      const errorMsg = `The student already has ${
        holdType === "advising" ? "an advising" : "a financial"
      } hold.`;

      return Result.failure(res, StatusCodes.CONFLICT, errorMsg);
    }

    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Unexpected failure in placing registration hold on student."
    );
  }
}
