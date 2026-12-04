import api from "../../../api/axios";

/**
 * Fetches options to display for the search criteria of the specified role.
 *
 * @param {"students" | "academic-advisors"} role
 */
export async function getUserSearchCriteria(role) {
  const res = await api.get(`/api/search/criteria/${role}`);
  return res.data.data.searchCriteria;
}
