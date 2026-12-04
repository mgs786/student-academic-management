import api from "../../../api/axios";

export async function getStudentInfo() {
  const res = await api.get("/api/schedule/find");
  return res.data.data;
}
