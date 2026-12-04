import { semesterToOrderMap } from "../../../models/shared/termSchema.js";

/**
 * Calculates the expected graduation term based on the university entry term. The expected
 * graduation term is considered three years and two semesters after the university entry term.
 *
 * NOTE: As of 10/16/2025, expected graduation term is no longer needed. Just keeping this function
 * for the future in case.
 *
 * @param {{ semester: String, year: Number }} universityEntryTerm
 * @returns {{ semester: String, year: Number }} The expected graduation term.
 */
export function calculateExpectedGraduationTerm(universityEntryTerm) {
  const { semester, year } = universityEntryTerm;

  let expectedGraduationYear = year + 3;
  if (semesterToOrderMap[semester] + 2 > 5) {
    expectedGraduationYear++;
  }

  const semesterOrderNumber = (semesterToOrderMap[semester] + 2) % 5;

  let expectedGraduationSemester;
  for (const [semester, order] of Object.entries(semesterToOrderMap)) {
    if (semesterOrderNumber === order) {
      expectedGraduationSemester = semester;
      break;
    }
  }

  return {
    semester: expectedGraduationSemester,
    year: expectedGraduationYear,
  };
}
