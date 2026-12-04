import api from "../../../api/axios";

export async function getStudentShoppingCart() {
  const res = await api.get("/api/registration/shopping-cart");
  return res.data.data;
}
