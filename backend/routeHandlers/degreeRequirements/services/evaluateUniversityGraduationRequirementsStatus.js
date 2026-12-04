import { universityGraduationRequirements } from "../../../memoryStore/universityGraduationRequirements.js";
import { calculateCumCredits } from "../../../services/calculateCumCredits.js";
import { gradeToPointValueMap } from "../../../services/gradeToPointValueMap.js";
import { evaluateOverallRequirements } from "./evaluateOverallRequirements.js";

/**
 * Evaluates university-level graduation requirements based on the student's provided information.
 *
 * @param {[*]} classes
 * @param {String} collegeAcronym
 * @param {Number} cumGpa
 * @param {Number} cumCredits
 */
export function evaluateUniversityGraduationRequirementsStatus(
  classes,
  collegeAcronym,
  cumGpa,
  cumCredits
) {
  const {
    minimum_gpa: minGpa,
    minimum_credits: minCredits,
    minimum_upper_division_credits: minUpperDivisionCredits,
    SBCs,
    LANG_exemptions: langExemptions,
  } = universityGraduationRequirements.graduation_requirements;

  // Evaluate overall minimum GPA requirement
  const gpaRequirement = {
    status: cumGpa >= minGpa ? "satisfied" : "unsatisfied",
    minGpa,
    cumGpa,
  };

  // Evaluate overall minimum credit requirement
  const creditRequirement = {
    status: cumCredits >= minCredits ? "satisfied" : "unsatisfied",
    minCredits,
    cumCredits,
  };

  // Evaluate minimum upper-division credit requirement
  const upperDivisionClassesSbu = classes.filter(
    (cls) => cls.course.courseNum >= 300 && cls.type === "sbuClass"
  );
  const upperDivisionClassesTransfer = classes
    .filter((cls) => cls.course.courseNum >= 300 && cls.type === "transferCourse")
    .map((cls) => ({
      ...cls,
      equivalentCourse: cls.course,
    }));
  const upperDivisionCredits = calculateCumCredits(
    upperDivisionClassesSbu,
    upperDivisionClassesTransfer
  );
  const upperDivisionCreditRequirement = {
    status: upperDivisionCredits >= minUpperDivisionCredits ? "satisfied" : "unsatisfied",
    minUpperDivisionCredits,
    upperDivisionCredits,
  };

  const regularSbcRequirements = []; // Regular SBCs that do not end with "+"
  const sbcPlusRequirements = [];

  // Evaluate the status of every SBC requirement (including SBC+)
  for (const sbc of SBCs) {
    // Students in CEAS do not need to fulfill the LANG requirement
    if (sbc === "LANG" && langExemptions.includes(collegeAcronym)) {
      continue;
    }

    const requirements = sbc[sbc.length - 1] === "+" ? sbcPlusRequirements : regularSbcRequirements;

    // Find in-progress or passed classes associated with the specified SPC
    const associatedClasses = classes.filter((cls) => {
      // Ensure the class is associated with the specified SBC
      const sbcSatisfied = cls.course.sbcsSatisfied.some(
        (sbcSatisfied) => sbcSatisfied.sbc === sbc
      );
      if (!sbcSatisfied) {
        return false;
      }

      if (cls.grade === null) {
        return true;
      }

      /**
       * If the SBC is LANG, WRT, or QPS, the class must be passed with at least a C. Otherwise,
       * the class must be passed with either "S", a letter grade of at least a D, or "T" (in case
       * the class is transferable).
       */
      if (["LANG", "WRT", "QPS"].includes(sbc)) {
        if ((gradeToPointValueMap[cls.grade] ?? 0) >= gradeToPointValueMap["C"]) {
          return true;
        }
      } else {
        if (
          cls.grade === "S" ||
          cls.grade === "T" ||
          (gradeToPointValueMap[cls.grade] ?? 0) >= gradeToPointValueMap["D"]
        ) {
          return true;
        }
      }

      return false;
    });

    // Classes that fully fulfill the specified SBC
    const completedFullFulfillmentClasses = [];
    const inProgressFullFulfillmentClasses = [];

    // Classes that partially fulfill the specified SBC
    const completedPartialFulfillmentClasses = [];
    const inProgressPartialFulfillmentClasses = [];

    // Populate the four declared arrays
    for (const cls of associatedClasses) {
      const sbcSatisfied = cls.course.sbcsSatisfied.find(
        (sbcSatisfied) => sbcSatisfied.sbc === sbc
      );

      if (cls.grade === null) {
        if (sbcSatisfied.partialFulfillment === true) {
          inProgressPartialFulfillmentClasses.push(cls);
        } else {
          inProgressFullFulfillmentClasses.push(cls);
        }
      } else {
        if (sbcSatisfied.partialFulfillment === true) {
          completedPartialFulfillmentClasses.push(cls);
        } else {
          completedFullFulfillmentClasses.push(cls);
        }
      }
    }

    const type = sbc[sbc.length - 1] === "+" ? "sbcPlus" : "sbc";

    /**
     * An SBC requirement is "satisfied" if there are any passed classes that completely fulfill it.
     *
     * An SBC requirement is "pending" if the completion of the in-progress classes pertaining to
     * the SBC causes the requirement to become "satisfied".
     *
     * An SBC requirement is "unsatisfied" if it is neither "satisfied" nor "pending".
     */
    if (completedFullFulfillmentClasses.length >= 1) {
      requirements.push({
        type,
        sbc,
        status: "satisfied",
        satisfiedClasses: completedFullFulfillmentClasses.slice(0, 1),
        inProgressClasses: [],
      });
    } else if (completedPartialFulfillmentClasses.length >= 2) {
      requirements.push({
        type,
        sbc,
        status: "satisfied",
        satisfiedClasses: completedPartialFulfillmentClasses.slice(0, 2),
        inProgressClasses: [],
      });
    } else if (inProgressFullFulfillmentClasses.length >= 1) {
      requirements.push({
        type,
        sbc,
        status: "pending",
        satisfiedClasses: [],
        inProgressClasses: inProgressFullFulfillmentClasses.slice(0, 1),
      });
    } else if (
      completedPartialFulfillmentClasses.length + inProgressPartialFulfillmentClasses.length >=
      2
    ) {
      requirements.push({
        type,
        sbc,
        status: "pending",
        satisfiedClasses: completedPartialFulfillmentClasses,
        inProgressClasses: inProgressPartialFulfillmentClasses.slice(
          0,
          2 - completedPartialFulfillmentClasses.length
        ),
      });
    } else {
      requirements.push({
        type,
        sbc,
        status: "unsatisfied",
        satisfiedClasses: completedPartialFulfillmentClasses,
        inProgressClasses: inProgressPartialFulfillmentClasses,
      });
    }
  }

  const satisfiedSbcPlusRequirements = sbcPlusRequirements.filter(
    (requirement) => requirement.status === "satisfied"
  );
  const inProgressSbcPlusRequirements = sbcPlusRequirements.filter(
    (requirement) => requirement.status === "pending"
  );

  let sbcPlusSetRequirement;

  /**
   * The sbcPlusSet requirement is "satisfied" if there are at least three sbcPlus requirements
   * satisfied.
   *
   * The sbcPlusSet requirement is "pending" if the completion of the in-progress sbcPlus
   * requirements causes the sbcPlusSet to become "satisfied".
   *
   * The sbcPlusSet requirement is "unsatisfied" if it is neither "satisfied" nor "pending".
   */
  if (satisfiedSbcPlusRequirements.length >= 3) {
    sbcPlusSetRequirement = {
      type: "sbcPlusSet",
      status: "satisfied",
      sbcPlusRequirements,
      satisfiedRequirements: satisfiedSbcPlusRequirements.slice(0, 3),
      inProgressRequirements: [],
    };
  } else if (satisfiedSbcPlusRequirements.length + inProgressSbcPlusRequirements.length >= 3) {
    sbcPlusSetRequirement = {
      type: "sbcPlusSet",
      status: "pending",
      sbcPlusRequirements,
      satisfiedRequirements: satisfiedSbcPlusRequirements,
      inProgressRequirements: inProgressSbcPlusRequirements.slice(
        0,
        3 - satisfiedSbcPlusRequirements.length
      ),
    };
  } else {
    sbcPlusSetRequirement = {
      type: "sbcPlusSet",
      status: "unsatisfied",
      sbcPlusRequirements,
      satisfiedRequirements: satisfiedSbcPlusRequirements,
      inProgressRequirements: inProgressSbcPlusRequirements,
    };
  }

  // All top-level requirements are "sbc" requirements and one "sbcPlusSet" requirement
  const allSbcRequirements = [...regularSbcRequirements, sbcPlusSetRequirement];

  // Evaluate overall status based on all top-level SBC requirements
  const overallSbcRequirementsStatus = evaluateOverallRequirements(allSbcRequirements);

  return {
    gpaRequirement,
    creditRequirement,
    upperDivisionCreditRequirement,
    sbcRequirements: {
      status: overallSbcRequirementsStatus,
      requirements: allSbcRequirements,
    },
  };
}
