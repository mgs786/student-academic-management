import api from "../../../api/axios";
import qs from "qs";

/**
 * Fetches users of the specified role with the specified filters and page number applied.
 *
 * @param {"students" | "instructors" | "academic-advisors" | "registrars"} role
 * @param {Record<String, String | null>} filters
 * @param {Number} page
 * @returns {Promise} A Promise that resolves to an object containing a list of users of the
 * specified role, page, and filters applied. The total number of entries and pages are included.
 */
export async function getUsers(role, filters, page) {
  const res = await api.get(`/api/search/${role}`, {
    params: { ...filters, page },
    paramsSerializer: (params) => qs.stringify(params, { arrayFormat: "repeat" }),
  });

  return res.data.data;
}
