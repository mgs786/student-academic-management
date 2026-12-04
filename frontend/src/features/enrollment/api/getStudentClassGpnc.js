import api from "../../../api/axios";

export async function getStudentClassGpnc(term) {
  const res = await api.get("/api/registration/classes/edit", {
    params: { semester: term.semester, year: term.year },
  });
  return res.data.data;
}
