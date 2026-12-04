import api from "../../../api/axios";

export async function getRegistrationSchedule() {
  const res = await api.get("/api/registration-schedule");
  return res.data.data;
}
