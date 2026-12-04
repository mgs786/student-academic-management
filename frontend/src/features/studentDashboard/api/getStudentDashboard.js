import api from "../../../api/axios";

/**
 * Fetches general information (e.g., top-level student info, current class schedule, audit log,
 * and academic calendar).
 */
export async function getStudentDashboard(studentId) {
  const url = studentId ? `/api/dashboard/student/${studentId}` : `/api/dashboard/student`;
  const res = await api.get(url);
  return res.data.data;
}
