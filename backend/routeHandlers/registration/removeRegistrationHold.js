import { StatusCodes } from "http-status-codes";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import { Student } from "../../models/userModel.js";
import RegistrationHold from "../../models/registrationHoldModel.js";

export async function removeRegistrationHold(req, res) {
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

    // Attempt to delete student's registration hold
    const result = await RegistrationHold.deleteOne({
      blockedStudent: studentId,
      type: holdType,
    });

    student.auditLogEntries.unshift({
      placedBy:
        authUser.role === "registrar"
          ? "Registrar"
          : `${authUser.name.first} ${authUser.name.last}`,
      actionType: `${holdType.toUpperCase()} HOLD`,
      actionDescription: `${holdType.charAt(0).toUpperCase() + holdType.slice(1)} Hold Removed`,
    });

    await student.save();

    // Success response if a deletion occurred; error response if not
    if (result.deletedCount === 1) {
      Result.success(res, StatusCodes.NO_CONTENT, ShareMessages.SUCCESS);
    } else {
      Result.failure(res, StatusCodes.CONFLICT, `Student has no ${holdType} hold to remove.`);
    }
  } catch (error) {
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Unexpected failure in removing registration hold from student."
    );
  }
}
