import api from "../../../api/axios";

export async function getStudentClassSchedule(term) {
  const res = await api.get("/api/studentClass/classes", {
    params: { semester: term.semester, year: term.year },
  });
  return res.data.data;
}
