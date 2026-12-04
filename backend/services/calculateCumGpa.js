import { gradeToPointValueMap } from "./gradeToPointValueMap.js";

/**
 * Calculates cumulative GPA based on the list of classes provided. Note that grades from other
 * institutions normally are not included in the Stony Brook GPA.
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
 * @returns {Number} Cumulative GPA
 */
export function calculateCumGpa(classes) {
  const courseToGradeCreditMap = {}; // Map: String => { grade: String, credits: Number }

  // Make sure to take the highest grade of each course (in case there are retaken courses)
  for (const sbuClass of classes) {
    const {
      course: { subject, courseNum },
      grade: gradeA,
      credits: creditsA,
    } = sbuClass;

    // Ensure grade is applicable to GPA
    if (!(gradeA in gradeToPointValueMap)) {
      continue;
    }

    const key = `${subject} ${courseNum}`;
    /* istanbul ignore if */
    if (key in courseToGradeCreditMap) {
      const { grade: gradeB } = courseToGradeCreditMap[key];
      if (gradeToPointValueMap[gradeA] > gradeToPointValueMap[gradeB]) {
        courseToGradeCreditMap[key] = { grade: gradeA, credits: creditsA };
      }
    } else {
      courseToGradeCreditMap[key] = { grade: gradeA, credits: creditsA };
    }
  }

  // Extract all gradeCreditObjects from courseToGradeCreditMap
  const gradeCreditObjects = Object.values(courseToGradeCreditMap);

  // Calculate GPA
  let totalCredits = 0;
  let totalQualityPoints = 0;
  for (const { grade, credits } of gradeCreditObjects) {
    totalCredits += credits;
    totalQualityPoints += credits * gradeToPointValueMap[grade];
  }

  if (totalCredits !== 0) {
    return totalQualityPoints / totalCredits;
  }
  return 0;
}
