import { StatusCodes } from "http-status-codes";
import Result from "../../models/result.js";
import ShareMessages from "../../models/shareMessages.js";
import ClassModel from "../../models/classModel.js";
import Course from "../../models/courseModel.js";
import { getTermValue } from "../../services/termUtils.js";

export async function getStudentClassGpnc(req, res) {
  try {
    // authUser is the requesting instructor user
    const { authUser } = req;
    const { semester, year } = req.query;

    const currentTerm = { semester, year: Number(year) };

    const classes = await ClassModel.find(
      {
        "enrolledStudents.student": authUser._id,
        "term.semester": currentTerm.semester,
        "term.year": currentTerm.year,
      },
      {
        course: 1,
        term: 1,
        classNum: 1,
        section: 1,
        component: 1,
        instructors: 1,
        days: 1,
        location: 1,
        startTime: 1,
        endTime: 1,
        enrolledStudents: {
          $elemMatch: { student: authUser._id },
        },
      }
    ).lean();

    // query for the courses corresponding to the student's classses
    const subjectCourseNumPairs = classes.map((sbuClass) => ({
      subject: sbuClass.course.subject,
      courseNum: sbuClass.course.courseNum,
    }));

    const courses = await Course.find({ $or: subjectCourseNumPairs })
      .select("_id title subject courseNum version")
      .lean();

    // Populate each class with its appropriate course title, or null if the appropriate course
    // info does not exist in SAM
    const currentTermValue = getTermValue(currentTerm);
    for (const sbuClass of classes) {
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

    Result.success(res, StatusCodes.OK, ShareMessages.SUCCESS, classes);
  } catch (error) {
    Result.failure(
      res,
      StatusCodes.INTERNAL_SERVER_ERROR,
      "Internal server error. Unexpected failure in fetch student's registration holds."
    );
  }
}
