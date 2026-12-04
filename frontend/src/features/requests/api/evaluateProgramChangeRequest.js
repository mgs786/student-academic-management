import api from "../../../api/axios";

/**
 * Evaluate (accept/reject) a program change request
 * @param {string} requestId - ID of the request to evaluate
 * @param {boolean} accepted - true to accept, false to reject
 * @param {string} note - Optional note
 * @returns {Promise} Response from the API
 */
export async function evaluateProgramChangeRequest(requestId, accepted, note = "") {
  const response = await api.put(`/api/program-change-request/${requestId}/evaluate`, {
    accepted,
    note,
  });
  return response.data;
}


