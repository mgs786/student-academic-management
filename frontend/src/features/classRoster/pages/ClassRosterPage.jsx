import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { IoIosArrowBack } from "react-icons/io";
import { useState, useEffect, useMemo } from "react";
import { getClassRoster } from "../api/getClassRoster";
import api from "../../../api/axios";

export default function ClassRosterPage() {
  const { classId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isFetching } = useQuery({
    queryKey: ["class-roster", classId],
    queryFn: () => getClassRoster(classId),
  });

  console.log(data);

  const cls = useMemo(() => data?.classQuery || {}, [data?.classQuery]);

  const gradeOptions = [
    "A",
    "A-",
    "B+",
    "B",
    "B-",
    "C+",
    "C",
    "C-",
    "D+",
    "D",
    "F",
    "I",
    "NR",
    "R",
    "S",
    "U",
  ];

  const [grades, setGrades] = useState({});

  useEffect(() => {
    if (cls?.enrolledStudents) {
      setGrades(
        cls.enrolledStudents.reduce((acc, student) => {
          acc[student.student._id] = student.instructorSubmittedGrade || "";
          return acc;
        }, {}),
      );
    }
  }, [cls]);

  const [showSubmitModal, setShowSubmitModal] = useState(false);

  function handleGradeChange(studentId, newGrade) {
    setGrades((prev) => ({ ...prev, [studentId]: newGrade }));
  }

  async function handleSubmit() {
    await api.put(`/api/instructor/class/${cls._id}/grades`, {
      grades: grades,
    });

    await queryClient.invalidateQueries(["class-roster", classId]);
  }

  return (
    <>
      <div className="relative w-full overflow-y-auto">
        <div className="mr-8 ml-15 flex flex-col">
          <button
            className="mt-10 flex cursor-pointer items-center gap-1 text-[14px]"
            onClick={() => navigate("/my-classes")}
          >
            <IoIosArrowBack />
            <p>Return to My Classes</p>
          </button>

          {!isFetching && (
            <>
              <div className="mt-6 flex border-b text-xs">
                <div className="text-[15px]">
                  {cls.course.subject} {cls.course.courseNum}-{cls.section}: {cls.course.title}
                </div>
              </div>

              <div className="mt-2 rounded-full bg-[#6b000d] pl-2 text-[12px] text-white">
                CLASS ROSTER
              </div>

              <div className="mt-5 grid grid-cols-[0.5fr_2fr_2fr_4fr_2fr_1.5fr_2fr] gap-3 border-b text-[13px]">
                <div></div>
                <div className="text-center">ID</div>
                <div className="text-center">NAME</div>
                <div className="text-center">EMAIL</div>
                <div className="text-center">OFFICIAL GRADE</div>
                <div className="text-center">MAJOR</div>
                <div className="text-center">STATUS</div>
              </div>

              <div>
                {cls.enrolledStudents.length > 0 ? (
                  <>
                    {cls.enrolledStudents.map((student, index) => (
                      <>
                        <div
                          className="mt-2 grid grid-cols-[0.5fr_2fr_2fr_4fr_2fr_1.5fr_2fr] gap-3 rounded-[10px] border py-3 text-[13px]"
                          key={index}
                        >
                          <div className="text-center">{index + 1}</div>
                          <div className="text-center">{student.student.sbuId}</div>
                          <div className="text-center">
                            {student.student.name.first} {student.student.name.last}
                          </div>
                          <div className="text-center">{student.student.email}</div>
                          <div className="text-center">
                            <select
                              name="grade"
                              id="grade"
                              className={`w-[75px] rounded ${
                                student.instructorSubmittedGrade &&
                                student.instructorSubmittedGrade !== "I"
                                  ? "bg-[#D9D9D9]"
                                  : "cursor-pointer outline"
                              } py-0.5 text-center`}
                              value={grades[student.student._id]}
                              onChange={(e) =>
                                handleGradeChange(student.student._id, e.target.value)
                              }
                              disabled={
                                !!student.instructorSubmittedGrade &&
                                student.instructorSubmittedGrade !== "I"
                              }
                            >
                              <option value="">--</option>

                              {gradeOptions.map((grade) => (
                                <option key={grade} value={grade} className="bg-white">
                                  {grade}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="text-center">
                            {student.student.majors.map((major) => major.majorName).join(", ")}
                          </div>
                          <div className="text-center">Enrolled</div>
                        </div>
                      </>
                    ))}
                    <div className="right-0 bottom-0 left-0 mt-6 flex items-center justify-between border-t border-gray-500 p-3 backdrop-blur">
                      <button
                        className="w-[120px] cursor-pointer rounded-full bg-[#6b000d] py-0.75 text-[13px] text-white"
                        onClick={() => setShowSubmitModal(true)}
                      >
                        SUBMIT
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex h-[60vh] items-center justify-center text-[13px] text-[#6b000d]">
                    No Enrolled Students
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {showSubmitModal && (
          <div className="absolute inset-0 flex items-center justify-center bg-[rgba(237,237,237,0.4)]">
            <div className="w-[400px] rounded-lg border bg-white p-6 text-center">
              <p className="mb-7 text-[14px]">
                Are you sure you want to submit the grades for{" "}
                <span className="font-bold">
                  {cls.course.subject} {cls.course.courseNum}-{cls.section}: {cls.course.title}
                </span>
                ?
              </p>
              <div className="flex justify-around text-[14px]">
                <button
                  className="w-[120px] cursor-pointer rounded-full border px-4 py-0.5 text-[#6b000d]"
                  onClick={() => setShowSubmitModal(false)}
                >
                  Cancel
                </button>
                <button
                  className="w-[120px] cursor-pointer rounded-full bg-[#6b000d] px-4 py-0.5 text-white"
                  onClick={() => {
                    handleSubmit();
                    setShowSubmitModal(false);
                  }}
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
