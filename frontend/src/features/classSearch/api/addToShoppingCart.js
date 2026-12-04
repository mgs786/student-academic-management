import api from "../../../api/axios";

export async function addToShoppingCart(courses) {
  const res = await api.post("/api/registration/shopping-cart/add", { courses });
  return res.data;
}
