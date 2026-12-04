import api from "../../../api/axios";

/**
 * Fetches the degree requirements status for the student's declared and planned majors and minors,
 * and also fetches the admission requirements status for the student's planned majors and minors.
 *
 * @param {*} studentId ObjectId of the appropriate student
 */
export async function getDegreeAdmissionRequirementsStatus(studentId) {
  const res = await api.get(`/api/degree-requirements/status/${studentId}`);

  return res.data.data;
}
