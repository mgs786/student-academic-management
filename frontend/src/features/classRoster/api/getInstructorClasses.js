import api from "../../../api/axios";

export async function getInstructorClasses(term) {
  const res = await api.get("/api/instructor/classes", {
    params: { semester: term.semester, year: term.year },
  });
  return res.data.data;
}
