import api from "../../../api/axios";

export async function getPrograms(requestType) {
  const res = await api.get(`/api/search/programs`, {
    params: { requestType },
  });
  return res.data.data;
}
