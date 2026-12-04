import api from "../../../api/axios";

export async function getStudentProfile(studentId) {
  const res = await api.get(`/api/student-profile/${studentId}`);
  return res.data.data;
}
