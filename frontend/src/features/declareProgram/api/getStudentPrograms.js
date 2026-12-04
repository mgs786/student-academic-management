import api from "../../../api/axios";

export async function getStudentPrograms(requestType) {
  const res = await api.get("/api/student/program", {
    params: { type: requestType },
  });
  return res.data.data;
}
