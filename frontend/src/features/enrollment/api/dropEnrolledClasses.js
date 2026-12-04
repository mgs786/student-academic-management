import api from "../../../api/axios";

export async function dropEnrolledClasses({ classIds }) {
  const res = await api.post("/api/registration/classes/drop", { classIds });
  return res.data.data;
}
