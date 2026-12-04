import api from "../../../api/axios";

/**
 * Submit a request to add/declare a major or minor
 * @param {Object} requestData - The request data
 * @param {string} requestData.programName - Name of the program (e.g., "CSE", "AMS")
 * @param {string} requestData.type - "major" or "minor"
 * @param {string} requestData.degree - Degree type (required for majors, e.g., "BS", "BA")
 * @param {Object} requestData.effectiveTerm - Term object with semester and year
 * @returns {Promise} Response from the API
 */
export async function addProgram(requestData) {
  const response = await api.post("/api/program-change-request/add/program", requestData);
  return response.data;
}


