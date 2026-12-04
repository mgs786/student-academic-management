import Result from "../../models/result.js";
import ClassModel from "../../models/classModel.js";
import { StatusCodes } from "http-status-codes";
import { logger } from "../../config/logger.js";
import ShareMessages from "../../models/shareMessages.js";
import { gradeToPointValueMap } from "../../services/gradeToPointValueMap.js";
import { Student } from "../../models/userModel.js";
import { recalculateStudentStats } from "./services/recalculcateStudentStats.js";

export async function editGrades(req, res) {
  try {
    const classId = req.params.classId;
    const grades = req.body;

    const { authUser } = req;

    const sbuClass = await ClassModel.findById(classId).populate("enrolledStudents.student");

    // update grades for enrolled students
    for (const student of sbuClass.enrolledStudents) {
      const studentId = student.student._id.toString();
      const submittedGrade = grades.grades?.[studentId];
      const gpnc = student.gpnc;

      if (submittedGrade) {
        if (student.instructorSubmittedGrade !== submittedGrade) {
          student.instructorSubmittedGrade = submittedGrade;

          if (gpnc && submittedGrade === "F") {
            student.grade = "NC";
          } else if (gpnc && gradeToPointValueMap[submittedGrade] < gradeToPointValueMap[gpnc]) {
            student.grade = "P";
          } else {
            student.grade = submittedGrade;
          }

          const studentDoc = await Student.findById(studentId);
          studentDoc.auditLogEntries.unshift({
            placedBy: `${authUser.name.first} ${authUser.name.last}`,
            actionType: "FINAL GRADE",
            actionDescription: `${sbuClass.course.subject} ${sbuClass.course.courseNum}: ${submittedGrade}`,
            createdAt: new Date(),
          });
          await studentDoc.save();
        }
      } else {
        student.instructorSubmittedGrade = null;
        student.grade = null;
      }
    }

    await sbuClass.save();

    // Recalculate the cumulative GPA, credits, and class standing
    for (const student of sbuClass.enrolledStudents) {
      await recalculateStudentStats(student.student._id);
    }

    return Result.success(res, 200, ShareMessages.SUCCESS, sbuClass);
  } catch (error) {
    logger.error(error);
    return Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Could not fetch student dashboard info."
    );
  }
}
