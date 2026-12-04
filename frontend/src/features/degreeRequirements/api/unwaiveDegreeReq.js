import api from "../../../api/axios";

/**
 * Unwaives the specified course for the specified student.
 *
 * @param {String} studentId
 * @param {String} subject
 * @param {Number} courseNum
 */
export async function unwaiveDegreeReq(studentId, subject, courseNum) {
  await api.post("/api/degree-requirements/unwaive/degree", {
    studentId,
    course: {
      subject,
      courseNum,
    },
  });
}
