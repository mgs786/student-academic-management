import ProgramRequirementsChecker from "./programRequirementsChecker.js";

function normalizeSubject(subject) {
  return (subject || "").toUpperCase();
}

function normalizeCourseNum(num) {
  if (num == null) return null;
  const n = Number(num);
  return Number.isNaN(n) ? null : n;
}

function makeCourseKey(subject, courseNum) {
  const s = normalizeSubject(subject);
  const n = normalizeCourseNum(courseNum);
  return `${s}|${n == null ? "NaN" : n}`;
}

class MultiProgramRequirementsChecker {
  constructor(programCheckers) {
    this.programCheckers = programCheckers;
  }

  static async create(programs) {
    // No majors/minors at all
    if (!Array.isArray(programs) || programs.length === 0) {
      return new MultiProgramRequirementsChecker([]);
    }

    const programCheckers = await Promise.all(
      programs.map(async (program) => {
        const checker = await ProgramRequirementsChecker.create(program);
        return { program, checker };
      })
    );

    return new MultiProgramRequirementsChecker(programCheckers);
  }

  /**
   * Check if a course is explicitly required by any program.
   *
   * Returns:
   *   {
   *     requiredValue: 1 | 0 | -1,
   *     requiredBy: [{ majorName, isMajor }]
   *   }
   *
   * Semantics:
   *   - If the student has NO programs at all:
   *       requiredValue = 0, requiredBy = []
   *   - Else if required by ANY program:
   *       requiredValue = 1, requiredBy = [all such programs]
   *   - Else:
   *       requiredValue = -1, requiredBy = []
   */
  checkCourse(subject, courseNum) {
    if (this.programCheckers.length === 0) {
      return {
        requiredValue: 0,
        requiredBy: [],
      };
    }

    const requiredBy = [];

    this.programCheckers.forEach(({ program, checker }) => {
      if (checker.isCourseRequired(subject, courseNum)) {
        requiredBy.push(program);
      }
    });

    return {
      requiredValue: requiredBy.length > 0 ? 1 : -1,
      requiredBy,
    };
  }

  /**
   * Check non-course prerequisites:
   *   - prerequisiteMajors
   *   - prerequisiteClassStandings
   *
   * @param {Object} course
   * @param {Object} opts
   *   - majors: string[]  (e.g. ["CSE", "MAT"])
   *   - minors: string[]  (e.g. ["AMS"])
   *   - classStanding: string (e.g. "U2", "U3", "U4")
   */
  _prereqsSatisfied(course, opts = {}) {
    const { majors = [], minors = [], classStanding } = opts;

    const prereqMajors = course.prerequisiteMajors || [];
    const prereqStandings = course.prerequisiteClassStandings || [];

    const normMajors = (majors || []).map((m) => (m || "").toUpperCase());
    const normMinors = (minors || []).map((m) => (m || "").toUpperCase());
    const allPrograms = new Set([...normMajors, ...normMinors]);

    // Major / minor based restriction
    const majorsOk =
      prereqMajors.length === 0 ||
      prereqMajors.some((pm) =>
        allPrograms.has((pm.subject || "").toUpperCase())
      );

    // Class standing based restriction
    const standingOk =
      prereqStandings.length === 0 ||
      prereqStandings.includes(classStanding);

    return majorsOk && standingOk;
  }

  /**
   * Annotate an entire plan structure.
   *
   * @param {Object} plan
   * @param {Object} opts
   *   - majors: string[]
   *   - minors: string[]
   *   - classStanding: string
   *
   * For each plannedCourse, attaches:
   *   requiredValue: -2 | -1 | 0 | 1
   *   requiredBy: [ { majorName, isMajor } ]
   *
   * Semantics:
   *   -2: prerequisites NOT satisfied (always takes precedence)
   *    1: required by a program OR is a prerequisite of a required course
   *    0: no majors/minors at all
   *   -1: not required and not a prereq of a required course
   */
  annotatePlan(plan, opts = {}) {
    if (!plan || !Array.isArray(plan.plannedTerms)) {
      return plan;
    }

    const hasPrograms = this.programCheckers.length > 0;

    // ---------- 1) Flatten all courses + compute base requirement status ----------
    const allCourses = [];

    for (const term of plan.plannedTerms) {
      for (const course of term.plannedCourses || []) {
        const courseNum = course.courseNum ?? course.number;

        const { requiredValue: baseRequiredValue, requiredBy } =
          this.checkCourse(course.subject, courseNum);

        allCourses.push({
          ...course,
          courseNum,
          baseRequiredValue,
          requiredBy: requiredBy || [],
        });
      }
    }

    // Map (subject, courseNum) -> all occurrences in the plan
    const courseMap = new Map();
    for (const c of allCourses) {
      const key = makeCourseKey(c.subject, c.courseNum);
      if (!courseMap.has(key)) {
        courseMap.set(key, []);
      }
      courseMap.get(key).push(c);
    }

    // ---------- 2) Determine which courses are prerequisites of required courses ----------
    const prereqRequiredKeys = new Set();

    for (const c of allCourses) {
      // Only propagate from courses that are explicitly required by some program
      if (c.baseRequiredValue !== 1) continue;

      const prereqGroups = c.prerequisiteCourses || [];
      for (const group of prereqGroups) {
        for (const prereq of group) {
          const key = makeCourseKey(prereq.subject, prereq.courseNum);
          if (courseMap.has(key)) {
            prereqRequiredKeys.add(key);
          }
        }
      }
    }

    // ---------- 3) Rebuild the plan with final requiredValue applied ----------
    let idx = 0;
    const annotatedPlan = {
      ...plan,
      plannedTerms: plan.plannedTerms.map((term) => {
        const annotatedCourses = (term.plannedCourses || []).map(() => {
          const c = allCourses[idx++];
          const key = makeCourseKey(c.subject, c.courseNum);

          const requiredByProgram = c.baseRequiredValue === 1;
          const isPrereqOfRequired = prereqRequiredKeys.has(key);
          const prereqsOk = this._prereqsSatisfied(c, opts);

          let requiredValue;
          if (!prereqsOk) {
            // Highest precedence
            requiredValue = -2;
          } else if (requiredByProgram || isPrereqOfRequired) {
            requiredValue = 1;
          } else if (!hasPrograms) {
            requiredValue = 0;
          } else {
            requiredValue = -1;
          }

          return {
            ...c,
            requiredValue,
          };
        });

        return {
          ...term,
          plannedCourses: annotatedCourses,
        };
      }),
    };

    return annotatedPlan;
  }
}

export default MultiProgramRequirementsChecker;
