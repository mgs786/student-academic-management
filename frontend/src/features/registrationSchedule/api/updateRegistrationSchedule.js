import api from "../../../api/axios";

export async function updateRegistrationSchedule(id, data) {
  const res = await api.put(`/api/registration-schedule/${id}`, data);
  return res.data.data;
}
