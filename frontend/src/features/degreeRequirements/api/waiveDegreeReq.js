import api from "../../../api/axios";

/**
 * Waives the specified course for the specified student.
 *
 * @param {String} studentId
 * @param {String} subject
 * @param {Number} courseNum
 */
export async function waiveDegreeReq(studentId, subject, courseNum) {
  await api.post("/api/degree-requirements/waive/degree", {
    studentId,
    course: {
      subject,
      courseNum,
    },
  });
}
