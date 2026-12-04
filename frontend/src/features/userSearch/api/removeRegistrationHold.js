import api from "../../../api/axios";

export async function removeRegistrationHold({ studentId }) {
  const res = await api.post("/api/registration/remove-hold", { studentId });
  return res.data.data;
}
