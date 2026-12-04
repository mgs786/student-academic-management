import api from "../../../api/axios";
import qs from "qs";

export async function getClasses(filters, term, page) {
  const sbcs = filters.sbcs.map((sbcOption) => sbcOption.value);
  const days = filters.days.map((dayOption) => dayOption.value);

  const res = await api.get("/api/search/classes", {
    params: { ...filters, sbcs, days, semester: term.semester, year: term.year, page: page },
    paramsSerializer: (params) => qs.stringify(params, { arrayFormat: "repeat" }),
  });
  return res.data.data;
}
