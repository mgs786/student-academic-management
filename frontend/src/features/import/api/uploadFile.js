import api from "../../../api/axios";

export async function uploadFile({ file, activeTab, subjects = null }) {
  const formData = new FormData();
  formData.append("file", file);

  let path = "";

  if (activeTab === "USER DATA") {
    path = "/api/import/user-data";
  } else if (activeTab === "DEGREE REQUIREMENTS") {
    path = "/api/import/degree-requirements";
  } else if (activeTab === "ACADEMIC CALENDAR") {
    path = "/api/import/academic-calendar";
  } else if (activeTab === "CLASS SCHEDULE") {
    path = "/api/import/class-schedule";

    if (subjects && subjects.length > 0) {
      formData.append("subjects", JSON.stringify(subjects));
    }
  }

  const response = await api.post(path, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
}
