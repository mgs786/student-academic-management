import { logger } from "../../../config/logger.js";
import { gradeToPointValueMap } from "../../../services/gradeToPointValueMap.js";
import { applicableMinGrades } from "../../../models/shared/degreeAdmissionRequirements/courseSetSchemas.js";
import { calculateCumGpa } from "../../../services/calculateCumGpa.js";
import { getTermValue } from "../../../services/termUtils.js";

/**
 * Evaluates the status of a program's requirements based on the student's classes provided.
 *
 * @param {[*]} requirements Requirements of type courseSet, courseSetCreditFulfillment,
 * courseSetGpaFulfillment, courseSetCollection, or courseSetCollectionGroup
 * @param {[*]} classes
 */
export function evaluateProgramRequirementsStatus(requirements, classes) {
  let classPool = [...classes];

  for (const requirement of requirements) {
    // If the `courseReuseEnabled` flag is set, use all of the student's classes in evaluating the
    // requirement. Otherwise, only use the current classes remaining in `classPool`.
    let selectedClasses = requirement.courseReuseEnabled ? classes : classPool;

    /**
     * If `transferCoursesAllowed` is set to false, use only the student's classes from SBU in
     * evaluating the requirement. Otherwise, use all types of classes from the student.
     */
    if (!requirement.transferCoursesAllowed) {
      selectedClasses = selectedClasses.filter((cls) => cls.type !== "transferCourse");
    }

    if (requirement.type === "courseSet") {
      evaluateCourseSetStatus(requirement, selectedClasses);

      // Remove all classes that are associated with the same courses as the classes used for this
      // courseSet requirement from the `classPool`.
      classPool = filterClassPool(classPool, requirement);
    } else if (requirement.type === "courseSetCreditFulfillment") {
      evaluateCourseSetCreditFulfillmentStatus(requirement, selectedClasses);

      // Remove all classes that are associated with the same courses as the classes used for this
      // courseSetCreditFulfillment requirement from the `classPool`.
      classPool = filterClassPool(classPool, requirement);
    } else if (requirement.type === "courseSetGpaFulfillment") {
      evaluateCourseSetGpaFulfillmentStatus(requirement, selectedClasses);
    } else if (requirement.type === "courseSetCollection") {
      evaluateCourseSetCollectionFulfillmentStatus(requirement, selectedClasses);

      // Remove all classes that are associated with the same courses as the classes used for this
      // courseSetCollection requirement from the class pool.
      for (const courseSet of [
        ...requirement.satisfiedCourseSets,
        ...requirement.inProgressCourseSets,
      ]) {
        // courseSetGpaFulfillment will not affect the class pool
        if (courseSet.type === "courseSetGpaFulfillment") {
          continue;
        }

        classPool = filterClassPool(classPool, courseSet);
      }
    } else if (requirement.type === "courseSetCollectionGroup") {
      evaluateCourseSetCollectionGroupFulfillmentStatus(requirement, selectedClasses);

      // Remove all classes that are associated with the same courses as the classes used for this
      // courseSetCollectionGroup requirement from the class pool.
      for (const courseSetCollection of [
        ...requirement.satisfiedCourseSetCollections,
        ...requirement.inProgressCourseSetCollections,
      ]) {
        for (const courseSet of [
          ...courseSetCollection.satisfiedCourseSets,
          ...courseSetCollection.inProgressCourseSets,
        ]) {
          // courseSetGpaFulfillment will not affect the class pool
          if (courseSet.type === "courseSetGpaFulfillment") {
            continue;
          }

          classPool = filterClassPool(classPool, courseSet);
        }
      }
    }
  }
}

/**
 * Evaluates the status of the specified courseSet requirement.
 *
 * @param {*} requirement Requirement of type courseSet
 * @param {[*]} classes
 */
function evaluateCourseSetStatus(requirement, classes) {
  const { satisfiedClasses, inProgressClasses } = getSatisfiedAndInProgressClasses(
    requirement,
    classes
  );

  /**
   * `requirement.numCoursesRequired` === -1 means that all the courses in `requirement.courses`
   * are required (courseRanges and excludedCourses should be empty in this case).
   */
  if (requirement.numCoursesRequired === -1) {
    requirement.numCoursesRequired = requirement.courses.length;
  }

  /**
   * A courseSet requirement is "satisfied" if there are at least numCoursesRequired
   * satisfiedClasses.
   *
   * A courseSet requirement is "pending" if the completion of the in-progress classes results in
   * the courseSet requirement being "satisfied".
   *
   * A courseSet requirement is "unsatisfied" if it's not "satisfied" nor "pending".
   */
  if (satisfiedClasses.length >= requirement.numCoursesRequired) {
    requirement.status = "satisfied";

    // Only retain the minimum satisfied classes necessary to satisfy the courseSet
    requirement.satisfiedClasses = satisfiedClasses.slice(0, requirement.numCoursesRequired);

    requirement.inProgressClasses = [];
  } else if (satisfiedClasses.length + inProgressClasses.length >= requirement.numCoursesRequired) {
    requirement.status = "pending";
    requirement.satisfiedClasses = satisfiedClasses;

    // Only retain the minimum in-progress classes necessary to make the courseSet "pending"
    requirement.inProgressClasses = inProgressClasses.slice(
      0,
      requirement.numCoursesRequired - satisfiedClasses.length
    );
  } else {
    requirement.status = "unsatisfied";
    requirement.satisfiedClasses = satisfiedClasses;
    requirement.inProgressClasses = inProgressClasses;
  }
}

/**
 * Evaluates the status of the specified courseSetCreditFulfillment requirement.
 *
 * @param {*} requirement Requirement of type courseSetCreditFulfillment
 * @param {[*]} classes
 */
function evaluateCourseSetCreditFulfillmentStatus(requirement, classes) {
  const { satisfiedClasses, inProgressClasses } = getSatisfiedAndInProgressClasses(
    requirement,
    classes
  );

  // Sort `satisfiedClasses` and `inProgressClasses` by credits in descending order
  satisfiedClasses.sort((classA, classB) => classB.credits - classA.credits);
  inProgressClasses.sort((classA, classB) => classB.credits - classA.credits);

  requirement.satisfiedClasses = [];
  requirement.inProgressClasses = [];

  let totalCredits = 0;

  // Get minimum number of classes in `satisfiedClasses` that satisfy the courseSetCreditFulfillment
  for (const satisfiedClass of satisfiedClasses) {
    if (totalCredits >= requirement.numCreditsRequired) {
      break;
    }
    totalCredits += satisfiedClass.credits;
    requirement.satisfiedClasses.push(satisfiedClass);
  }

  /**
   * A courseSetCreditFulfillment requirement is "satisfied" if the sum of the credits of required
   * classes taken is greater than numCreditsRequired.
   */
  if (totalCredits >= requirement.numCreditsRequired) {
    requirement.status = "satisfied";
    return;
  }

  /**
   * Get minimum number of classes in `inProgressClasses` that be used to satisfy the
   * courseSetCreditFulfillment in addition to `satisfiedClasses`.
   */
  for (const inProgressClass of inProgressClasses) {
    if (totalCredits >= requirement.numCreditsRequired) {
      break;
    }
    totalCredits += inProgressClass.credits;
    requirement.inProgressClasses.push(inProgressClass);
  }

  /**
   * A courseSetCreditFulfillment requirement is "pending" if the sum of the credits of required
   * classes taken and in-progress is greater than numCreditsRequired.
   */
  if (totalCredits >= requirement.numCreditsRequired) {
    requirement.status = "pending";
    return;
  }

  requirement.status = "unsatisfied";
}

/**
 * Evaluates the status of the specified courseSetGpaFulfillment requirement.
 *
 * @param {*} requirement Requirement of type courseSetGpaFulfillment
 * @param {[*]} classes
 */
function evaluateCourseSetGpaFulfillmentStatus(requirement, classes) {
  // Exclude any classes associated with `excludedCourses` from consideration
  const applicableClasses = classes.filter(
    (cls) =>
      !requirement.excludedCourses.some(
        (excludedCourse) =>
          excludedCourse.subject === cls.course.subject &&
          excludedCourse.courseNum === cls.course.courseNum
      )
  );

  // Get graded classes in `courses` and `courseRanges`
  requirement.satisfiedClasses = applicableClasses.filter((cls) => {
    if (cls.grade === null || cls.grade === "T") {
      return false;
    }

    return (
      requirement.courses.some(
        (course) =>
          cls.course.subject === course.subject && cls.course.courseNum === course.courseNum
      ) ||
      requirement.courseRanges.some(
        (courseRange) =>
          cls.course.subject === courseRange.subject &&
          cls.course.courseNum >= courseRange.courseNumRange[0] &&
          cls.course.courseNum <= courseRange.courseNumRange[1]
      )
    );
  });

  requirement.calculatedGpa = calculateCumGpa(requirement.satisfiedClasses);

  /**
   * Unlike courseSet or courseSetCreditFulfillment, courseSetGpaFulfillment does not have a
   * "pending" status.
   */
  if (requirement.calculatedGpa >= requirement.minGpaRequired) {
    requirement.status = "satisfied";
  } else {
    requirement.status = "unsatisfied";
  }
}

/**
 * Evaluates the status of the specified courseSetCollection requirement.
 *
 * @param {*} requirement Requirement of type courseSetCollection
 * @param {[*]} classes
 */
function evaluateCourseSetCollectionFulfillmentStatus(requirement, classes) {
  for (const courseSet of requirement.courseSets) {
    if (courseSet.type === "courseSet") {
      evaluateCourseSetStatus(courseSet, classes);
    } else if (courseSet.type === "courseSetCreditFulfillment") {
      evaluateCourseSetCreditFulfillmentStatus(courseSet, classes);
    } else if (courseSet.type === "courseSetGpaFulfillment") {
      evaluateCourseSetGpaFulfillmentStatus(courseSet, classes);
    } else {
      /* istanbul ignore next */
      logger.warn(`Course set found with an unrecognized type: "${courseSet.type}"`);
    }
  }

  const satisfiedCourseSets = requirement.courseSets.filter(
    (courseSet) => courseSet.status === "satisfied"
  );
  const inProgressCourseSets = requirement.courseSets.filter(
    (courseSet) => courseSet.status === "pending"
  );

  // requirement.numCourseSetsRequired === -1 means that all the courseSets in
  // requirement.courseSets are required
  if (requirement.numCourseSetsRequired === -1) {
    requirement.numCourseSetsRequired = requirement.courseSets.length;
  }

  /**
   * A courseSetCollection requirement is "satisfied" if there are at least
   * numCourseSetsRequired satisfiedCourseSets.
   *
   * A courseSetCollection requirement is "pending" if the completion of the in-progress
   * courseSets results in the courseSetCollection requirement being "satisfied".
   *
   * A courseSetCollection requirement is "unsatisfied" if it's not "satisfied" nor "pending".
   */
  if (satisfiedCourseSets.length >= requirement.numCourseSetsRequired) {
    requirement.status = "satisfied";

    // Only retain the minimum satisfied courseSets necessary to satisfy the courseSetCollection
    requirement.satisfiedCourseSets = satisfiedCourseSets.slice(
      0,
      requirement.numCourseSetsRequired
    );

    requirement.inProgressCourseSets = [];
  } else if (
    satisfiedCourseSets.length + inProgressCourseSets.length >=
    requirement.numCourseSetsRequired
  ) {
    requirement.status = "pending";
    requirement.satisfiedCourseSets = satisfiedCourseSets;

    // Only retain the minimum in-progress courseSets necessary to make the courseSetCollection "pending"
    requirement.inProgressCourseSets = inProgressCourseSets.slice(
      0,
      requirement.numCourseSetsRequired - satisfiedCourseSets.length
    );
  } else {
    requirement.status = "unsatisfied";
    requirement.satisfiedCourseSets = satisfiedCourseSets;
    requirement.inProgressCourseSets = inProgressCourseSets;
  }
}

function evaluateCourseSetCollectionGroupFulfillmentStatus(requirement, classes) {
  for (const courseSetCollection of requirement.courseSetCollections) {
    evaluateCourseSetCollectionFulfillmentStatus(courseSetCollection, classes);
  }

  const satisfiedCourseSetCollections = requirement.courseSetCollections.filter(
    (courseSetCollection) => courseSetCollection.status === "satisfied"
  );
  const inProgressCourseSetCollections = requirement.courseSetCollections.filter(
    (courseSetCollection) => courseSetCollection.status === "pending"
  );

  // requirement.numCourseSetCollectionsRequired === -1 means that all the courseSetCollections in
  // requirement.courseSetCollections are required
  if (requirement.numCourseSetCollectionsRequired === -1) {
    requirement.numCourseSetCollectionsRequired = requirement.courseSetCollections.length;
  }

  /**
   * A courseSetCollectionGroup requirement is "satisfied" if there are at least
   * numCourseSetCollectionsRequired satisfiedCourseSetCollections.
   *
   * A courseSetCollectionGroup requirement is "pending" if the completion of the in-progress
   * courseSetCollections results in the courseSetCollectionGroup requirement being "satisfied".
   *
   * A courseSetCollectionGroup requirement is "unsatisfied" if it's not "satisfied" nor "pending".
   */
  if (satisfiedCourseSetCollections.length >= requirement.numCourseSetCollectionsRequired) {
    requirement.status = "satisfied";

    // Only retain the minimum satisfied courseSetCollections necessary to satisfy the
    // courseSetCollectionGroup
    requirement.satisfiedCourseSetCollections = satisfiedCourseSetCollections.slice(
      0,
      requirement.numCourseSetCollectionsRequired
    );

    requirement.inProgressCourseSetCollections = [];
  } else if (
    satisfiedCourseSetCollections.length + inProgressCourseSetCollections.length >=
    requirement.numCourseSetCollectionsRequired
  ) {
    requirement.status = "pending";
    requirement.satisfiedCourseSetCollections = satisfiedCourseSetCollections;

    // Only retain the minimum in-progress courseSetCollections necessary to make the
    // courseSetCollectionGroup "pending"
    requirement.inProgressCourseSetCollections = inProgressCourseSetCollections.slice(
      0,
      requirement.numCourseSetCollectionsRequired - satisfiedCourseSetCollections.length
    );
  } else {
    requirement.status = "unsatisfied";
    requirement.satisfiedCourseSetCollections = satisfiedCourseSetCollections;
    requirement.inProgressCourseSetCollections = inProgressCourseSetCollections;
  }
}

/**
 * From `classes`, get classes that can satisfy `requirement` and classes that are in-progress with
 * respect to `requirement`.
 *
 * @param {*} requirement Requirement of type courseSet or courseSetCreditFulfillment
 * @param {[*]} classes
 * @returns {{
 *  satisfiedClasses: [*];
 *  inProgressClasses: [*];
 * }}
 */
function getSatisfiedAndInProgressClasses(requirement, classes) {
  // Exclude any classes associated with `excludedCourses` from consideration
  const applicableClasses = classes.filter(
    (cls) =>
      !requirement.excludedCourses.some(
        (excludedCourse) =>
          excludedCourse.subject === cls.course.subject &&
          excludedCourse.courseNum === cls.course.courseNum
      )
  );

  /**
   * Classes that are completed and can satisfy this requirement.
   *
   * Caveats:
   * - Limits on the number of transfer courses or S/U courses that can be applied to the major/minor
   * are not considered. Postprocessing must be done outside of this function to account for that.
   */
  let satisfiedClasses = applicableClasses.filter((cls) => {
    // Ensure the class is graded with a letter grade, "S", or "T" if it's an SBU class or transfer course
    if (
      ["sbuClass", "transferCourse"].includes(cls.type) &&
      (cls.grade === null || !applicableMinGrades.includes(cls.grade))
    ) {
      return false;
    }

    // For now, exclude classes associated with a course exception
    if (requirement.type === "courseSetCreditFulfillment") {
      const isCourseException = requirement.courseExceptionSets.some(
        (courseExceptionSet) =>
          courseExceptionSet.courses.some(
            (course) =>
              cls.course.subject === course.subject && cls.course.courseNum === course.courseNum
          ) ||
          courseExceptionSet.courseRanges.some(
            (courseRange) =>
              cls.course.subject === courseRange.subject &&
              cls.course.courseNum >= courseRange.courseNumRange[0] &&
              cls.course.courseNum <= courseRange.courseNumRange[1]
          )
      );
      if (isCourseException) {
        return false;
      }
    }

    /**
     * Check if the class is associated with a course in `courses` or `courseRanges`. If it is and
     * the class is an SBU class or transfer course, check that the class' grade satisfies the
     * appropriate course.
     */
    if (["sbuClass", "transferCourse"].includes(cls.type)) {
      return (
        requirement.courses.some((course) => {
          // Ensure the class matches the course
          if (cls.course.subject !== course.subject || cls.course.courseNum !== course.courseNum) {
            return false;
          }

          /**
           * Ensure the class' grade satisfies the course's minimum grade required.
           *
           * If the specified minimum grade required is "S", assume the course can only be satisfied
           * with a grade of "S".
           */
          if (cls.grade === "T") {
            // Grade of "T" assumes the course was completed with an adequate grade
            return true;
          } else if (cls.grade === "S" && course.minGradeRequired === "S") {
            return true;
          } else if (
            cls.grade !== "S" &&
            course.minGradeRequired !== "S" &&
            gradeToPointValueMap[cls.grade] >= gradeToPointValueMap[course.minGradeRequired]
          ) {
            return true;
          } else {
            return false;
          }
        }) ||
        requirement.courseRanges.some(
          (courseRange) =>
            cls.course.subject === courseRange.subject &&
            cls.course.courseNum >= courseRange.courseNumRange[0] &&
            cls.course.courseNum <= courseRange.courseNumRange[1] &&
            (cls.grade === "T" ||
              (cls.grade !== "S" && gradeToPointValueMap[cls.grade] >= gradeToPointValueMap["C"]))
        )
      );
    } else {
      return (
        requirement.courses.some(
          (course) =>
            cls.course.subject === course.subject && cls.course.courseNum === course.courseNum
        ) ||
        requirement.courseRanges.some(
          (courseRange) =>
            cls.course.subject === courseRange.subject &&
            cls.course.courseNum >= courseRange.courseNumRange[0] &&
            cls.course.courseNum <= courseRange.courseNumRange[1]
        )
      );
    }
  });

  // For several satisfied classes associated with the same course, choose classes from SBU or from
  // other institutions over waived classes from degree requirement waivers. Amongst classes from
  // SBU or other institutions, choose the class with the highest grade. If the course can only be
  // satisfied with a grade of "S", choose the class with the higher number of credits received.
  satisfiedClasses = Object.values(
    satisfiedClasses.reduce((uniqueClassMap, cls) => {
      const key = `${cls.course.subject} ${cls.course.courseNum}`;

      if (key in uniqueClassMap) {
        const existingClass = uniqueClassMap[key];

        if (
          ["sbuClass", "transferCourse"].includes(cls.type) &&
          existingClass.type === "degreeRequirementWaiver"
        ) {
          uniqueClassMap[key] = cls;
        } else if (
          ["sbuClass", "transferCourse"].includes(cls.type) &&
          ["sbuClass", "transferCourse"].includes(existingClass.type)
        ) {
          if (existingClass.grade === "T" || (cls.grade === "T" && existingClass.grade !== "T")) {
            uniqueClassMap[key] = cls.credits > existingClass.credits ? cls : existingClass;
          } else if (cls.grade !== "T" && existingClass.grade !== "T") {
            if (
              cls.grade !== "S" &&
              gradeToPointValueMap[cls.grade] > gradeToPointValueMap[existingClass.grade]
            ) {
              uniqueClassMap[key] = cls;
            } else if (cls.grade === "S" && existingClass.grade === "S") {
              uniqueClassMap[key] = cls.credits > existingClass.credits ? cls : existingClass;
            }
          }
        }
      } else {
        uniqueClassMap[key] = cls;
      }

      return uniqueClassMap;
    }, {})
  );

  /**
   * Classes that are in-progress but can satisfy this requirement if the adequate grade is met.
   *
   * Caveats:
   * - Limits on the number of transfer courses or S/U courses that can be applied to the major/minor
   * are not considered. Postprocessing must be done outside of this function to account for that.
   */
  let inProgressClasses = applicableClasses.filter((cls) => {
    // Ensure the class is in-progress
    if (cls.type === "degreeRequirementWaiver" || cls.grade !== null) {
      return false;
    }

    /**
     * `inProgressClasses` and `satisfiedClasses` should be disjoint.
     *
     * Ensure the in-progress class is not associated with any of the same courses as the
     * `satisfiedClasses` (in case a student is just retaking a course).
     */
    if (
      satisfiedClasses.some(
        (satisfiedClass) =>
          cls.course.subject === satisfiedClass.course.subject &&
          cls.course.courseNum === satisfiedClass.course.courseNum
      )
    ) {
      return false;
    }

    // For now, exclude classes associated with a course exception
    if (requirement.type === "courseSetCreditFulfillment") {
      const isCourseException = requirement.courseExceptionSets.some(
        (courseExceptionSet) =>
          courseExceptionSet.courses.some(
            (course) =>
              cls.course.subject === course.subject && cls.course.courseNum === course.courseNum
          ) ||
          courseExceptionSet.courseRanges.some(
            (courseRange) =>
              cls.course.subject === courseRange.subject &&
              cls.course.courseNum >= courseRange.courseNumRange[0] &&
              cls.course.courseNum <= courseRange.courseNumRange[1]
          )
      );
      if (isCourseException) {
        return false;
      }
    }

    // Check that the class is associated with a course in `courses` or `courseRanges`.
    return (
      requirement.courses.some(
        (course) =>
          cls.course.subject === course.subject && cls.course.courseNum === course.courseNum
      ) ||
      requirement.courseRanges.some(
        (courseRange) =>
          cls.course.subject === courseRange.subject &&
          cls.course.courseNum >= courseRange.courseNumRange[0] &&
          cls.course.courseNum <= courseRange.courseNumRange[1]
      )
    );
  });

  /**
   * If there are somehow two in-progress classes associated with the same course, choose the
   * class from the latest term.
   */
  inProgressClasses = Object.values(
    inProgressClasses.reduce((uniqueClassMap, cls) => {
      const key = `${cls.course.subject} ${cls.course.courseNum}`;

      if (key in uniqueClassMap) {
        const existingClass = uniqueClassMap[key];
        if (getTermValue(cls.term) > getTermValue(existingClass.term)) {
          uniqueClassMap[key] = cls;
        }
      } else {
        uniqueClassMap[key] = cls;
      }

      return uniqueClassMap;
    }, {})
  );

  /**
   * Add classes associated with this requirement's course exceptions to `satisfiedClasses` and
   * `inProgressClasses`.
   */
  if (requirement.type === "courseSetCreditFulfillment") {
    for (const courseExceptionSet of requirement.courseExceptionSets) {
      let creditCount = 0;
      const { maxCredits, courses, courseRanges } = courseExceptionSet;

      const satisfiedClassExceptions = {};
      const inProgressClassExceptions = {};

      // Populate `satisfiedClassExceptions`
      for (let i = 0; i < applicableClasses.length && creditCount < maxCredits; i++) {
        const cls = applicableClasses[i];

        /**
         * Ensure the class is graded with a letter grade, "S", or "T" if it's an SBU class or
         * transfer course.
         */
        if (
          ["sbuClass", "transferCourse"].includes(cls.type) &&
          (cls.grade === null || !applicableMinGrades.includes(cls.grade))
        ) {
          continue;
        }

        /**
         * Check if the class is associated with a course in `courses` or `courseRanges`. If it is and
         * the class is an SBU class or transfer course, check that the class' grade satisfies the
         * appropriate course.
         */
        let isSatisfiedClassException;
        if (["sbuClass", "transferCourse"].includes(cls.type)) {
          isSatisfiedClassException =
            courses.some((course) => {
              // Ensure the class matches the course
              if (
                cls.course.subject !== course.subject ||
                cls.course.courseNum !== course.courseNum
              ) {
                return false;
              }

              /**
               * Ensure the class' grade satisfies the course's minimum grade required.
               *
               * If the specified minimum grade required is "S", assume the course can only be satisfied
               * with a grade of "S".
               */
              if (cls.grade === "T") {
                // Grade of "T" assumes the course was completed with an adequate grade
                return true;
              } else if (cls.grade === "S" && course.minGradeRequired === "S") {
                return true;
              } else if (
                cls.grade !== "S" &&
                course.minGradeRequired !== "S" &&
                gradeToPointValueMap[cls.grade] >= gradeToPointValueMap[course.minGradeRequired]
              ) {
                return true;
              } else {
                return false;
              }
            }) ||
            courseRanges.some(
              (courseRange) =>
                cls.course.subject === courseRange.subject &&
                cls.course.courseNum >= courseRange.courseNumRange[0] &&
                cls.course.courseNum <= courseRange.courseNumRange[1] &&
                (cls.grade === "T" ||
                  (cls.grade !== "S" &&
                    gradeToPointValueMap[cls.grade] >= gradeToPointValueMap["C"]))
            );
        } else {
          isSatisfiedClassException =
            courses.some(
              (course) =>
                cls.course.subject === course.subject && cls.course.courseNum === course.courseNum
            ) ||
            courseRanges.some(
              (courseRange) =>
                cls.course.subject === courseRange.subject &&
                cls.course.courseNum >= courseRange.courseNumRange[0] &&
                cls.course.courseNum <= courseRange.courseNumRange[1]
            );
        }

        // Ensure the class is an exception that can satisfy this requirement
        if (!isSatisfiedClassException) {
          continue;
        }

        const key = `${cls.course.subject} ${cls.course.courseNum}`;

        // Check if another class pertaining to the same course exists in `satisfiedClassExceptions`
        if (key in satisfiedClassExceptions) {
          const existingClass = satisfiedClassExceptions[key];

          // Replace existing class if it was completed for less credits
          if (cls.credits > existingClass.credits) {
            creditCount -= existingClass.credits;

            // # of credits from this class that can be applied to fulfill this requirement
            const creditsApplied = Math.min(cls.credits, maxCredits - creditCount);

            creditCount += creditsApplied;

            // Add class to `satisfiedClassExceptions` (NOTE: Do not mutate original list `classes`)
            satisfiedClassExceptions[key] = {
              ...cls,
              credits: creditsApplied,
            };
          }
        } else {
          // # of credits from this class that can be applied to fulfill this requirement
          const creditsApplied = Math.min(cls.credits, maxCredits - creditCount);

          creditCount += creditsApplied;

          // Add class to `satisfiedClassExceptions` (NOTE: Do not mutate original list `classes`)
          satisfiedClassExceptions[key] = {
            ...cls,
            credits: creditsApplied,
          };
        }
      }

      // Populate `inProgressClassExceptions`
      for (let i = 0; i < applicableClasses.length && creditCount < maxCredits; i++) {
        const cls = applicableClasses[i];
        const key = `${cls.course.subject} ${cls.course.courseNum}`;

        // Ensure the class is in-progress
        if (cls.type === "degreeRequirementWaiver" || cls.grade !== null) {
          continue;
        }

        /**
         * `inProgressClassExceptions` and `satisfiedClassExceptions` should have disjoint keys.
         *
         * Ensure the in-progress class is not associated with any of the same courses as the
         * `satisfiedClassExceptions` (in case a student is just retaking a course).
         */
        if (key in satisfiedClassExceptions) {
          continue;
        }

        // Check that the class is associated with a course in `courses` or `courseRanges`.
        const isInProgressClassException =
          courses.some(
            (course) =>
              cls.course.subject === course.subject && cls.course.courseNum === course.courseNum
          ) ||
          courseRanges.some(
            (courseRange) =>
              cls.course.subject === courseRange.subject &&
              cls.course.courseNum >= courseRange.courseNumRange[0] &&
              cls.course.courseNum <= courseRange.courseNumRange[1]
          );

        // Ensure the class is an exception that is in-progress
        if (!isInProgressClassException) {
          continue;
        }

        // # of credits from this class that can be applied to fulfill this requirement
        const creditsApplied = Math.min(cls.credits, maxCredits - creditCount);

        creditCount += creditsApplied;

        // Add class to `inProgressClassExceptions` (NOTE: Do not mutate original list `classes`)
        inProgressClassExceptions[key] = {
          ...cls,
          credits: creditsApplied,
        };
      }

      // Add appropriate class exceptions to `satisfiedClasses` and `inProgressClasses`
      satisfiedClasses.push(...Object.values(satisfiedClassExceptions));
      inProgressClasses.push(...Object.values(inProgressClassExceptions));
    }
  }

  return { satisfiedClasses, inProgressClasses };
}

/**
 * Filters `classPool` by classes that are not in `satisfiedClasses` nor `inProgressClasses` of
 * `requirement` and returns the filtered results in a new array.
 *
 * @param {[*]} classPool
 * @param {*} requirement Requirement of type courseSet or courseSetCreditFulfillment.
 * @returns The new array of classes as a result of filtration.
 */
function filterClassPool(classPool, requirement) {
  return classPool.filter(
    (cls) =>
      !requirement.satisfiedClasses.some(
        (satisfiedClass) =>
          satisfiedClass.course.subject === cls.course.subject &&
          satisfiedClass.course.courseNum === cls.course.courseNum
      ) &&
      !requirement.inProgressClasses.some(
        (inProgressClass) =>
          inProgressClass.course.subject === cls.course.subject &&
          inProgressClass.course.courseNum === cls.course.courseNum
      )
  );
}
