import { logger } from "../../config/logger.js";
import { StatusCodes } from "http-status-codes";
import Result from "../../models/result.js";
import { Student } from "../../models/userModel.js";
import Course from "../../models/courseModel.js";
import ClassModel from "../../models/classModel.js";
import { getTermValue } from "../../services/termUtils.js";

export async function getStudentShoppingCart(req, res) {
  try {
    // authUser is the requesting instructor user
    const { authUser } = req;

    // TEMPORARY: GET CURRENT TERM DIFFERENTLY LATER
    const currentTerm = { semester: "Fall", year: 2025 };

    const shoppingCartQuery = await Student.findById(authUser._id)
      .populate({
        path: "shoppingCart",
        populate: {
          path: "classId",
          model: "Class",
          populate: {
            path: "course",
          },
        },
      })
      .lean();

    const classIds =
      shoppingCartQuery?.shoppingCart?.map((item) => item.classId?._id).filter(Boolean) || [];

    const classes = await ClassModel.find({ _id: { $in: classIds } })
      .populate("course")
      .lean();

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

    // group classes by term
    const groupedShoppingCart = {};

    for (const cls of classes) {
      const key = `${cls.term.semester} ${cls.term.year}`;
      if (!groupedShoppingCart[key]) {
        groupedShoppingCart[key] = [];
      }

      groupedShoppingCart[key].push(cls);
    }

    const groupedArray = Object.entries(groupedShoppingCart).map(([term, classes]) => ({
      term,
      classes,
    }));

    Result.success(res, StatusCodes.OK, "Success", {
      groupedArray,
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
