import api from "../../../api/axios";

/**
 * Get all program change requests for the current student
 * @returns {Promise} Response containing list of requests
 */
export async function getStudentProgramChangeRequests() {
  const response = await api.get("/api/program-change-request/student");
  return response.data.data;
}


