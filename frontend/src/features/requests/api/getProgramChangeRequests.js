import api from "../../../api/axios";
import qs from "qs";

/**
 * Get program change requests for advisors
 * @param {Object} filters - Filter options
 * @param {string} filters.status - "pending" or "evaluated"
 * @param {string} filters.requestType - "add" or "drop"
 * @returns {Promise} Response containing list of requests
 */
export async function getProgramChangeRequests(filters = {}) {
  const response = await api.get("/api/program-change-request", {
    params: filters,
    paramsSerializer: (params) => qs.stringify(params, { arrayFormat: "repeat" }),
  });
  return response.data.data;
}


