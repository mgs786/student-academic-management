import { Types } from "mongoose";
import { Student } from "../../../models/userModel.js";
import ClassModel from "../../../models/classModel.js";
import { calculateCumGpa } from "../../../services/calculateCumGpa.js";
import { calculateCumCredits } from "../../../services/calculateCumCredits.js";
import { calculateClassStanding } from "../../../services/calculateClassStanding.js";
import { logger } from "../../../config/logger.js";

/**
 * Recalculates the student's cumulative GPA, cumulative credits, and class standing.
 *
 * @param {Types.ObjectId} studentId
 */
export async function recalculateStudentStats(studentId) {
  const student = await Student.findById(studentId).select("unknownClasses transferCourses").lean();

  // Return early if student does not exist
  if (!student) {
    return;
  }

  const { unknownClasses, transferCourses } = student;
  const knownClasses = await ClassModel.find(
    { "enrolledStudents.student": studentId },
    {
      "course.subject": 1,
      "course.courseNum": 1,
      "term.semester": 1,
      "term.year": 1,
      // Include only one matching subdocument, not the whole array
      enrolledStudents: { $elemMatch: { student: studentId } },
    }
  ).lean();

  // Combine known and unknown classes together
  const classes = knownClasses
    .map((cls) => ({
      course: cls.course,
      grade: cls.enrolledStudents[0].grade,
      credits: cls.enrolledStudents[0].credits,
    }))
    .concat(
      unknownClasses.map((cls) => ({
        course: cls.course,
        grade: cls.grade,
        credits: cls.credits,
      }))
    );

  const cumGpa = calculateCumGpa(classes);
  const cumCredits = calculateCumCredits(classes, transferCourses);
  const classStanding = calculateClassStanding(classes, transferCourses);

  await Student.updateOne(
    { _id: studentId },
    {
      $set: {
        cumGpa: cumGpa,
        cumCredits: cumCredits,
        classStanding: classStanding,
      },
    }
  );
}
