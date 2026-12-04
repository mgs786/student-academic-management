import api from "../../../api/axios";

/**
 * Fetches the list of available programs offered by SBU from SAM.
 */
export async function getPrograms() {
  const res = await api.get("/api/degree-requirements/programs");

  return res.data.data;
}
