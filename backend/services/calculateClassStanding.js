import { calculateCumCredits } from "./calculateCumCredits.js";

/**
 * Calculates class standing based on the SBU classes and transfer courses provided.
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
 * @returns {"U1" | "U2" | "U3" | "U4"}
 */
export function calculateClassStanding(classes, transferCourses) {
  const cumCredits = calculateCumCredits(classes, transferCourses);

  if (cumCredits <= 23) {
    return "U1";
  } else if (cumCredits <= 56) {
    return "U2";
  } else if (cumCredits <= 84) {
    return "U3";
  } else {
    return "U4";
  }
}
