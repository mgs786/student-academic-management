import api from "../../../api/axios";

export async function removeFromShoppingCart({ classId }) {
  const res = await api.post("/api/registration/shopping-cart/remove", { classIds: [classId] });
  return res.data.data;
}
