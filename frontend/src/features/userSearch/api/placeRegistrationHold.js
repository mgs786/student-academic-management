import api from "../../../api/axios";

export async function placeRegistrationHold({ studentId }) {
  const res = await api.post("/api/registration/place-hold", { studentId });
  return res.data.data;
}
