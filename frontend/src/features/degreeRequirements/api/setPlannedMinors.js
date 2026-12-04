import api from "../../../api/axios";

/**
 * Sets the student's planned minors in SAM.
 *
 * @param {[{
 *  code: String;
 * }]} plannedMinors
 */
export async function setPlannedMinors(plannedMinors) {
  await api.put("/api/degree-requirements/planned-minors", { plannedMinors });
}
