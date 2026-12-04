import api from "../../../api/axios";

export async function updateStudentGpnc(updates) {
  const res = await api.post("/api/registration/update-gpnc", { updates });
  return res.data.data;
}
