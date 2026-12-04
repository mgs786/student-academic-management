import { StatusCodes } from "http-status-codes";
import AcademicCalendar from "../../models/academicCalendarModel.js";
import ClassModel from "../../models/classModel.js";
import Course from "../../models/courseModel.js";
import Result from "../../models/result.js";
import { Student } from "../../models/userModel.js";
import { getCurrentTerm, getTermValue } from "../../services/termUtils.js";
import { logger } from "../../config/logger.js";
import { Types } from "mongoose";
import { getProgramName } from "../../memoryStore/subjectToProgramNameMap.js";
import { getCollegeName } from "../../memoryStore/collegeAcronymToNameMap.js";

export async function getStudentDashboard(req, res) {
  try {
    // authUser is the requesting student user
    const { authUser } = req;
    const { studentId } = req.params;

    let targetStudentId;
    if (authUser.role === "student") {
      targetStudentId = authUser._id;
    } else {
      targetStudentId = studentId;
    }

    const currentTerm = await getCurrentTerm();

    // (TP: ChatGPT) Query for student info and unknown classes for the current term
    const studentDataQuery = Student.aggregate([
      { $match: { _id: new Types.ObjectId(targetStudentId) } },
      {
        $project: {
          _id: 0,
          name: 1,
          sbuId: 1,
          universityEntry: 1,
          collegeAcronym: 1,
          aoi: 1,
          classStanding: 1,
          cumGpa: 1,
          majors: { majorName: 1, degree: 1 },
          plannedMajors: { majorName: 1, degree: 1 },
          minors: { minorName: 1 },
          plannedMinors: { minorName: 1 },
          auditLogEntries: 1,
          unknownClasses: {
            // $map to specify which fields to include
            $map: {
              input: {
                // $filter to retain only unknown classes of the current term
                $filter: {
                  input: "$unknownClasses",
                  as: "unknownClass",
                  cond: {
                    $and: [
                      { $eq: ["$$unknownClass.term.year", currentTerm.year] },
                      { $eq: ["$$unknownClass.term.semester", currentTerm.semester] },
                    ],
                  },
                },
              },
              as: "unknownClass",
              in: {
                _id: "$$unknownClass._id",
                classNum: "$$unknownClass.classNum",
                course: "$$unknownClass.course",
              },
            },
          },
        },
      },
    ]);

    const academicCalendarQuery = AcademicCalendar.findOne({
      "term.year": currentTerm.year,
      "term.semester": currentTerm.semester,
    })
      .select("-_id calendar")
      .lean();

    // Query for classes the student is enrolled in for the current term
    const classesQuery = await ClassModel.find({
      "enrolledStudents.student": targetStudentId,
      "term.year": currentTerm.year,
      "term.semester": currentTerm.semester,
    })
      .select("_id course.subject course.courseNum instructors days startTime endTime location")
      .lean();

    // Execute queries
    const [studentData, academicCalendar, classes] = await Promise.all([
      studentDataQuery,
      academicCalendarQuery,
      classesQuery,
    ]);

    const student = studentData[0] || null;
    if (!student) {
      logger.error("Could not find student info.");
      Result.failure(
        res,
        StatusCodes.INTERNAL_SERVER_ERROR,
        "Internal server error. Could not find student info."
      );
      return;
    }

    // Transform acronyms into their full names for student info
    if (student.collegeAcronym !== null) {
      student.collegeAcronym = getCollegeName(student.collegeAcronym) ?? student.collegeAcronym;
    }
    if (student.aoi !== null) {
      student.aoi = getProgramName(student.aoi) ?? student.aoi;
    }
    student.majors = student.majors.map((major) => ({
      ...major,
      majorName: getProgramName(major.majorName) ?? major.majorName,
    }));
    student.plannedMajors = student.plannedMajors.map((plannedMajor) => ({
      ...plannedMajor,
      majorName: getProgramName(plannedMajor.majorName) ?? plannedMajor.majorName,
    }));
    student.minors = student.minors.map((minor) => ({
      ...minor,
      minorName: getProgramName(minor.minorName) ?? minor.minorName,
    }));
    student.plannedMinors = student.plannedMinors.map((plannedMinor) => ({
      ...plannedMinor,
      minorName: getProgramName(plannedMinor.minorName) ?? plannedMinor.minorName,
    }));

    // Query for the courses corresponding to the student's classes
    const subjectCourseNumPairs = [...classes, ...student.unknownClasses].map((sbuClass) => ({
      subject: sbuClass.course.subject,
      courseNum: sbuClass.course.courseNum,
    }));
    const courses = await Course.find({ $or: subjectCourseNumPairs })
      .select("_id title subject courseNum version")
      .lean();

    // Populate each class with its appropriate course title, or null if the appropriate course
    // info does not exist in SAM
    const currentTermValue = getTermValue(currentTerm);
    for (const sbuClass of [...classes, ...student.unknownClasses]) {
      // Filter by courses that correspond to the current class
      const matchingCourses = courses.filter(
        (course) =>
          course.subject === sbuClass.course.subject &&
          course.courseNum === sbuClass.course.courseNum
      );

      if (matchingCourses.length === 0) {
        sbuClass.course.title = null;
        continue;
      }

      // Get the course from the nearest term
      const nearestCourse = matchingCourses.reduce((nearestCourse, course) => {
        const diff = Math.abs(getTermValue(course.version) - currentTermValue);
        const nearestDiff = Math.abs(getTermValue(nearestCourse.version) - currentTermValue);

        if (diff < nearestDiff) return course;
        if (diff > nearestDiff) return nearestCourse;

        // Prefer course from past term if there is a tie-breaker in closeness to the current term
        if (getTermValue(course.version) < currentTermValue) {
          return course;
        } else {
          return nearestCourse;
        }
      });

      sbuClass.course.title = nearestCourse.title;
    }

    Result.success(res, StatusCodes.OK, "Success", {
      term: currentTerm,
      student,
      academicCalendar: academicCalendar?.calendar ?? null,
      auditLog: student.auditLogEntries,
      classes,
    });
  } catch (error) {
    logger.error(error);
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Could not fetch student dashboard info."
    );
  }
}
