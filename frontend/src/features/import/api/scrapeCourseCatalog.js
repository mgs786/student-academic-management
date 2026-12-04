import api from "../../../api/axios";

export async function scrapeCourseCatalog({ term, subjects }) {
  const response = await api.post("/api/registration/courses/add-by-prefix", { term, subjects });

  return response.data;
}
