import api from "../../../api/axios";

/**
 * Fetches all classes the student has taken
 */
export async function getStudentAcademicHistory(studentId) {
  const url = studentId ? `/api/academic-history/${studentId}` : `/api/academic-history`;
  const res = await api.get(url);
  return res.data.data;
}
