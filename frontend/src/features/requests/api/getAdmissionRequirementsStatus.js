import api from "../../../api/axios";

/**
 * Gets the admission requirements status of the program specified in the program add request.
 *
 * @param {String} requestId ObjectId of a program add request.
 */
export async function getAdmissionRequirementsStatus(requestId) {
  const res = await api.get(`/api/program-change-request/${requestId}/admission-requirements`);
  return res.data.data;
}
