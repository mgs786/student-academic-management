import api from "../../../api/axios";

/**
 * Exports and downloads the specified user as a YAML file.
 *
 * @param {String} userId
 */
export async function exportUser(userId) {
  const res = await api.get(`/api/export/user/${userId}`);

  // Download user as a YAML file based on `yamlStr` in response data
  const blob = new Blob([res.data.data.yamlStr], { type: "application/x-yaml" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "user.yaml";
  a.click();
  URL.revokeObjectURL(url);
}
