import { gradeToPointValueMap } from "./gradeToPointValueMap.js";

/**
 * Calculates cumulative credits based on the list of classes and transfer courses provided.
 *
 * EDGE CASE: For now, this does not account for classes that are allowed to be repeated more than
 * once for applicable credit.
 *
 * @param {[{
 *    course: {
 *      subject: String,
 *      courseNum: Number,
 *    },
 *    grade: String | null,
 *    credits: Number
 * }]} classes
 * @param {[{
 *    equivalentCourse: {
 *      subject: String,
 *      courseNum: Number,
 *    } | null,
 *    grade: String | null,
 *    credits: Number
 * }]} transferCourses
 * @returns {Number} The number of cumulative credits.
 */
export function calculateCumCredits(classes, transferCourses) {
  let cumCredits = 0;

  // Map to track credit earned for a class
  const courseToCreditEarnedMap = {}; // Map: String => Number

  /**
   * Determine credits that count toward cumulative credits for each course; do not count credits
   * for retaken courses more than once. Between passed repeated courses, choose the one with the
   * most credit.
   */
  for (const sbuClass of classes) {
    const {
      course: { subject, courseNum },
      grade,
      credits: creditsA,
    } = sbuClass;
    const key = `${subject} ${courseNum}`;

    // Ensure grade is "P", "S", or applicable to GPA
    if (grade !== "P" && grade !== "S" && !(grade in gradeToPointValueMap)) {
      continue;
    }

    // Credit is earned if grade is "P", "S", or at least a "D"
    if (
      grade === "P" ||
      grade === "S" ||
      gradeToPointValueMap[grade] >= gradeToPointValueMap["D"]
    ) {
      if (key in courseToCreditEarnedMap) {
        const creditsB = courseToCreditEarnedMap[key];
        courseToCreditEarnedMap[key] = creditsA > creditsB ? creditsA : creditsB;
      } else {
        courseToCreditEarnedMap[key] = creditsA;
      }
    }
  }

  for (const transferCourse of transferCourses) {
    const { equivalentCourse, grade, credits: creditsA } = transferCourse;

    /**
     * Academic courses from another institution must be completed with at least a "C" to be
     * considered transferable.
     *
     * Transfer courses with a grade of "T" are also considered transferable.
     */
    if (
      grade === "T" ||
      (grade in gradeToPointValueMap && gradeToPointValueMap[grade] >= gradeToPointValueMap["C"])
    ) {
      // Check if the transfer course has a direct equivalency to an SBU course
      if (equivalentCourse !== null) {
        const key = `${equivalentCourse.subject} ${equivalentCourse.courseNum}`;

        /**
         * Students cannot get credit twice for equivalent courses. Between passed repeated courses,
         * choose the one with the most credit.
         */
        if (key in courseToCreditEarnedMap) {
          const creditsB = courseToCreditEarnedMap[key];
          courseToCreditEarnedMap[key] = creditsA > creditsB ? creditsA : creditsB;
        } else {
          courseToCreditEarnedMap[key] = creditsA;
        }
      } else {
        cumCredits += creditsA;
      }
    }
  }

  // Calculate cumulative credits among SBU courses and equivalent transfer courses
  const classCreditsArr = Object.values(courseToCreditEarnedMap);
  for (const credits of classCreditsArr) {
    cumCredits += credits;
  }

  return cumCredits;
}
