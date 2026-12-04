import api from "../../../api/axios";

/**
 * @param {String} logType The last segment in the path of the request to the web server that
 * indicates the type of log (e.g., "user-data").
 * @returns {[*]} A list of the requested logs.
 */
export async function getImportLogs(logType) {
  const res = await api.get(`/api/import/logs/${logType}`);
  return res.data.data.logs;
}
