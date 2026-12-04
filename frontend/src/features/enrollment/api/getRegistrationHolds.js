import api from "../../../api/axios";

export async function getRegistrationHolds(studentId) {
  const url = studentId ? `/api/registration/holds/${studentId}` : `/api/registration/holds`;
  const res = await api.get(url);
  return res.data.data;
}
