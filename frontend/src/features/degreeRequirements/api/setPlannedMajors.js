import api from "../../../api/axios";

/**
 * Sets the student's planned majors in SAM.
 *
 * @param {[{
 *  code: String;
 *  degree: String;
 * }]} plannedMajors
 */
export async function setPlannedMajors(plannedMajors) {
  await api.put("/api/degree-requirements/planned-majors", { plannedMajors });
}
