import api from "../../../api/axios";

export async function registerClasses() {
  const res = await api.post("/api/registration/register-classes");
  return res.data.data;
}
