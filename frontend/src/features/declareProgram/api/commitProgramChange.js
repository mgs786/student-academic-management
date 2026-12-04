import api from "../../../api/axios";

// action: 1 = add, 2 = drop
// requestType: add-major, add-minor, drop-major, drop-minor
// programName: string, i.e. AMS, CSE
export async function commitProgramChange(action, requestType, programName) {
  // const res = await api.post("/api", {
  //   action,
  //   requestType,
  //   programName,
  // });
  return {
    success: true,
    code: 200,
    message: "Successfully submitted request.",
  }
}
