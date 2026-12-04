import api from "../../../api/axios";

export async function getClassRoster(classId) {
  const res = await api.get(`/api/instructor/class/${classId}/roster`);
  return res.data.data;
}
