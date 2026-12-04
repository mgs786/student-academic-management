import Course from "../../../models/courseModel.js";
import { gradeToPointValueMap } from "../../../services/gradeToPointValueMap.js";
import { getTermValue } from "../../../services/termUtils.js";

/**
 * Builds a list of classes that can be used for either the student's degree or admission
 * requirements evaluation given their `knownClasses`, `unknownClasses`, `transferCourses`, and
 * `degreeRequirementWaivers` (`degreeRequirementWaivers` are only used for degree requirement
 * evaluation).
 *
 * @param {[*]} knownClasses
 * @param {[*]} unknownClasses
 * @param {[*]} transferCourses
 * @param {[*]} degreeRequirementWaivers
 */
export async function buildClasses(
  knownClasses,
  unknownClasses,
  transferCourses,
  degreeRequirementWaivers
) {
  const classes = knownClasses.map((knownClass) => ({
    _id: knownClass._id,
    type: "sbuClass",
    course: knownClass.course,
    grade: knownClass.enrolledStudents[0].grade,
    credits: knownClass.enrolledStudents[0].credits,
    term: {
      semester: knownClass.term.semester,
      year: knownClass.term.year,
    },
  }));
  classes.push(
    ...unknownClasses.map((unknownClass) => ({
      _id: unknownClass._id,
      type: "sbuClass",
      course: unknownClass.course,
      grade: unknownClass.grade,
      credits: unknownClass.credits,
      term: {
        semester: unknownClass.term.semester,
        year: unknownClass.term.year,
      },
    }))
  );
  classes.push(
    ...transferCourses
      // Include only transfer courses that have equivalent SBU courses with transferable credit
      .filter(
        (transferCourse) =>
          transferCourse.equivalentCourse !== null &&
          (transferCourse.grade === "T" ||
            (transferCourse.grade in gradeToPointValueMap &&
              gradeToPointValueMap[transferCourse.grade] >= gradeToPointValueMap["C"]))
      )
      .map((transferCourse) => ({
        _id: transferCourse._id,
        type: "transferCourse",
        university: transferCourse.university,
        universityClass: transferCourse.class,
        course: transferCourse.equivalentCourse, // Equivalent SBU course
        grade: transferCourse.grade,
        credits: transferCourse.credits,
      }))
  );
  classes.push(
    ...degreeRequirementWaivers.map((waiver) => ({
      _id: waiver._id,
      type: "degreeRequirementWaiver",
      course: waiver.waivedCourse,
      grade: null,
      credits: 0,
      term: {
        semester: waiver.term.semester,
        year: waiver.term.year,
      },
    }))
  );

  // Query for Courses affiliated with student's classes
  const courseFilters = classes.map((cls) => ({
    subject: cls.course.subject,
    courseNum: cls.course.courseNum,
  }));
  const courses = await Course.find({ $or: courseFilters })
    .select("-_id title subject courseNum credits version sbcsSatisfied")
    .lean();

  /**
   * A map of subject-course number pairs to different versions of the course.
   * `${subject} ${courseNum}` => [Course]
   */
  const courseToCourseVersionsMap = {};
  for (const course of courses) {
    const key = `${course.subject} ${course.courseNum}`;
    if (!(key in courseToCourseVersionsMap)) {
      courseToCourseVersionsMap[key] = [];
    }
    courseToCourseVersionsMap[key].push(course);
  }

  // Associate each class with the appropriate course
  for (const cls of classes) {
    const key = `${cls.course.subject} ${cls.course.courseNum}`;
    const courses = courseToCourseVersionsMap[key];

    // Ensure there are courses in SAM associated with the class
    if (courses === undefined) {
      cls.course = {
        ...cls.course,
        title: null,
        version: null,
        sbcsSatisfied: [],
      };
      continue;
    }

    if (cls.type === "sbuClass" || cls.type === "degreeRequirementWaiver") {
      const classTermValue = getTermValue(cls.term);

      // Get the course from the nearest term associated with the class
      const nearestCourse = courses.reduce((nearestCourse, course) => {
        const diff = Math.abs(getTermValue(course.version) - classTermValue);
        const nearestDiff = Math.abs(getTermValue(nearestCourse.version) - classTermValue);

        if (diff < nearestDiff) return course;
        if (diff > nearestDiff) return nearestCourse;

        // Prefer course from past term if there is a tie-breaker in closeness to the current term
        if (getTermValue(course.version) < classTermValue) {
          return course;
        } else {
          return nearestCourse;
        }
      });

      cls.course = nearestCourse;

      if (cls.type === "degreeRequirementWaiver" && nearestCourse.credits.length > 0) {
        // Assume a waived class is taken for the highest number of credits possible
        cls.credits = Math.max(...nearestCourse.credits);
      }
    } else if (cls.type === "transferCourse") {
      // Get the version of the course from the latest term
      const latestCourse = courses.reduce((latestCourse, course) =>
        getTermValue(latestCourse.version) > getTermValue(course.version) ? latestCourse : course
      );

      cls.course = latestCourse;
    }
  }

  return classes;
}
