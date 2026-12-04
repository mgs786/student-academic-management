import UserDao from "../../dao/userDao.js";
import { CourseDao } from "../../dao/courseDao.js";
import ShareMessages from "../../models/shareMessages.js";
import Result from "../../models/result.js";
import { logger } from "../../config/logger.js";

export default async function saveSchedulePlan(req, res) {
  if (!validArguments(req)) {
    logger.error("Invalid arguments for saveSchedulePlan");
    return Result.failure(res, 400, ShareMessages.INVALID_ARGUMENTS);
  }

  const { authUser } = req;
  const { plan } = req.body;

  const sanitizedPlan = await sanitizePlan(plan);
  if (!validWorkload(sanitizedPlan)) {
    logger.error("Course not found or invalid workload in schedule plan");
    return Result.failure(
      res,
      400,
      "Course not found or invalid workload in schedule plan."
    );
  }

  const result = await UserDao.saveSchedulePlan(authUser._id, sanitizedPlan);
  if (!result.success)
    return Result.failure(res, result.code, result.message);
  return Result.success(res, result.code, ShareMessages.SUCCESS);
}

function validArguments(req) {
  const { authUser } = req;
  if (!authUser || !authUser._id || authUser.role !== "student" || !req.body.plan)
    return false;
  return true;
}

/**
 * Sanitize a schedule plan by:
 * - removing archived terms
 * - removing terms from academic history
 * - filtering out planned terms that are after the planned graduation term
 * - filling in units/workload for planned courses:
 *    - if units == 0 and workload == 0, look up course in CourseDao
 *    - if units > 0 and workload == 0, set workload = units
 * - removing transient fields (requiredValue / requiredBy / required)
 *
 * @param {Object} plan the schedule plan to sanitize
 * @returns sanitized plan
 */
async function sanitizePlan(plan) {
  if (!plan || typeof plan !== "object") return plan;

  let cleaned = { ...plan };
  delete cleaned._archivedTerms;
	cleaned.plannedTerms = cleaned.plannedTerms.filter((term) => term.fromAcademicHistory !== true);

  const grad = cleaned.plannedGraduationTerm;
  const gradIsValid = isValidTerm(grad);
  if (gradIsValid) {
    normalizeTermInPlace(grad);
  }

  if (Array.isArray(cleaned.plannedTerms)) {
    let terms = cleaned.plannedTerms
      .map((pt) => {
        if (pt && pt.term) normalizeTermInPlace(pt.term);
        return pt;
      })
      .filter(
        (pt) =>
          pt &&
          pt.term &&
          (!gradIsValid || isEarlierOrSame(pt.term, grad))
      );

    for (const term of terms) {
      if (!Array.isArray(term.plannedCourses)) continue;

      for (const course of term.plannedCourses) {
        if (!course) continue;

        delete course.requiredValue;
        delete course.requiredBy;
        delete course.required;

        const unitsNum = Number(course.units);
        const workloadNum = Number(course.workload);

        const hasUnits = Number.isFinite(unitsNum) && unitsNum > 0;
        const hasWorkload = Number.isFinite(workloadNum) && workloadNum > 0;
        const zeroUnits = !Number.isFinite(unitsNum) || unitsNum === 0;
        const zeroWorkload = !Number.isFinite(workloadNum) || workloadNum === 0;

        if (
          zeroUnits &&
          zeroWorkload &&
          course.subject &&
          course.courseNum != null
        ) {
          try {
            const units = await CourseDao.searchCourseUnitsBySubjectAndNumber(
              course.subject,
              course.courseNum
            );

            if (units == null) 
              return null;

            course.units = units;
            course.workload = units;
          } catch (err) {
            logger.error(
              `Failed to fetch course info for ${course.subject} ${course.courseNum}: ${err.message}`
            );
          }
        } else if (hasUnits && zeroWorkload) {
          course.workload = unitsNum;
        }
      }
    }

    cleaned.plannedTerms = terms;
  }

  return cleaned;
}

function validWorkload(plan) {
  if (!plan || !Array.isArray(plan.plannedTerms)) return false;
  console.log("1");

  for (let ti = 0; ti < plan.plannedTerms.length; ti++) {
    const term = plan.plannedTerms[ti];
    const courses = term?.plannedCourses;
    if (!Array.isArray(courses)) continue;

    for (let ci = 0; ci < courses.length; ci++) {
      const c = courses[ci];
      const workload = Number(c?.workload);
      const units = Number(c?.units);

      // Only validate when both are finite numbers
      if (!Number.isFinite(workload) && !Number.isFinite(units)) 
        return false;
    }
  }

  return true;
}

const SEMESTERS = ["Spring", "SummerI", "SummerII", "Fall"];
const sIdx = (s) => SEMESTERS.indexOf(s);

function isValidTerm(t) {
  return t && Number.isInteger(t.year) && typeof t.semester === "string";
}

function normalizeTermInPlace(t) {
  if (t && t.semester === "Summer") t.semester = "SummerI";
  return t;
}

function isEarlierOrSame(a, b) {
  if (a.year !== b.year) return a.year < b.year;
  return sIdx(a.semester) <= sIdx(b.semester);
}
