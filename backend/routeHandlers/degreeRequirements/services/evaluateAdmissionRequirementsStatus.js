import { evaluateProgramRequirementsStatus } from "./evaluateProgramRequirementsStatus.js";
import { evaluateOverallRequirements } from "./evaluateOverallRequirements.js";

/**
 * Evaluate the status of the specified admission requirements based on the provided student's
 * classes and cumulative GPA.
 *
 * @param {*} admissionRequirements
 * @param {[*]} classes
 * @param {Number} cumGpa
 */
export async function evaluateAdmissionRequirementsStatus(admissionRequirements, classes, cumGpa) {
  // Evaluate the `requirements` field of the specified AdmissionRequirements
  evaluateProgramRequirementsStatus(admissionRequirements.requirements, classes);

  // Evaluate the minimum cumulative GPA requirement, if it exists
  if (admissionRequirements.minCumGpa !== null) {
    admissionRequirements.requirements = [
      {
        _id: "cumGpaRequirement",
        type: "cumGpaRequirement",
        status: cumGpa >= admissionRequirements.minCumGpa ? "satisfied" : "unsatisfied",
        minCumGpaRequired: admissionRequirements.minCumGpa,
        currentCumGpa: cumGpa,
      },
      ...admissionRequirements.requirements,
    ];
  }

  // Evaluate the overall status of the admission requirements
  admissionRequirements.status = evaluateOverallRequirements(admissionRequirements.requirements);
}
