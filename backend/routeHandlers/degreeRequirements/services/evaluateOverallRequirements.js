/**
 * Evaluates the overall status of the given list of `requirements`.
 *
 * @param {[{
 *  status: "satisfied" | "pending" | "unsatisfied";
 * }]} requirements
 * @returns {"satisfied" | "pending" | "unsatisfied"}
 */
export function evaluateOverallRequirements(requirements) {
  const satisfiedRequirements = requirements.filter(
    (requirement) => requirement.status === "satisfied"
  );
  const inProgressRequirements = requirements.filter(
    (requirement) => requirement.status === "pending"
  );

  // Evaluate status based on all top-level requirements
  if (satisfiedRequirements.length === requirements.length) {
    return "satisfied";
  } else if (satisfiedRequirements.length + inProgressRequirements.length === requirements.length) {
    return "pending";
  } else {
    return "unsatisfied";
  }
}
