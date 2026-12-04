import { useQuery } from "@tanstack/react-query";
import { useContext } from "react";
import { useParams } from "react-router-dom";
import { AuthContext } from "../../../contexts/AuthContext";
import { getStudentAcademicHistory } from "../api/getStudentAcademicHistory";
import { gradeToPointValueMap } from "../../../../../backend/services/gradeToPointValueMap";
import TermClassCard from "../components/TermClassCard";

export default function AcademicHistoryPage() {
  const { authUser } = useContext(AuthContext);
  const { studentId } = useParams();

  const { data, isFetching } = useQuery({
    queryKey: ["student-academic-history", studentId],
    queryFn: () =>
      getStudentAcademicHistory(authUser.role === "student" ? authUser._id : studentId),
  });

  console.log(data);

  let cumulativePoints = 0;

  return (
    <>
      {isFetching ? (
        <div className="flex w-full items-center justify-center">Loading...</div>
      ) : (
        <div className="mr-8 ml-15 w-full overflow-y-auto [&::-webkit-scrollbar]:hidden">
          <div className="mt-10 mb-3 flex border-b text-xs">
            <div className="text-[15px]">ACADEMIC HISTORY</div>
          </div>
          {data.termGroups.map((term) => {
            let termPoints = 0;

            term.classes.forEach((cls) => {
              termPoints += (gradeToPointValueMap[cls.grade] ?? 0) * (cls.credits ?? 0);
            });

            cumulativePoints += termPoints;

            return (
              <div>
                <div className="rounded-full bg-[#6B000D]">
                  <p className="pl-3 text-[14px] text-white">
                    {term.term.semester} {term.term.year}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-[1.5fr_4fr_1fr_1fr_1fr] border-b text-[12px]">
                  <div className="text-center">COURSE</div>
                  <div className="text-center">TITLE</div>
                  <div className="text-center">ATTEMPTED</div>
                  <div className="text-center">GRADE</div>
                  <div className="text-center">POINTS</div>
                </div>

                <div>
                  {term.classes.map((cls) => (
                    <TermClassCard cls={cls} />
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-[1.5fr_4fr_1fr_1fr_1fr] justify-end text-[14px]">
                  <div className="col-span-2 text-right">
                    <span className="font-bold">Term GPA: </span>
                    {term.termGpa.toFixed(2)}
                    <span className="mr-10 ml-25 font-bold">Term Total:</span>
                  </div>
                  <div className="text-center">{term.termCredits}.000</div>
                  <div className="text-center">{term.termCredits}.000</div>
                  <div className="text-center">{termPoints.toFixed(3)}</div>
                </div>

                <div className="mt-3 mb-10 grid grid-cols-[1.5fr_4fr_1fr_1fr_1fr] justify-end text-[14px]">
                  <div className="col-span-2 text-right">
                    <span className="font-bold">Cum. GPA: </span>
                    {term.cumGpa.toFixed(2)}
                    <span className="mr-10 ml-25 font-bold">Cum. Total:</span>
                  </div>
                  <div className="text-center">{term.cumCredits}.000</div>
                  <div className="text-center">{term.cumCredits}.000</div>
                  <div className="text-center">{cumulativePoints.toFixed(3)}</div>
                </div>
              </div>
            );
          })}
          <div className="rounded-full bg-[#6B000D]">
            <p className="pl-3 text-[14px] text-white">Transfer Credits</p>
          </div>
          <div className="mt-4 grid grid-cols-[1.5fr_4fr_1fr_1fr_1fr] border-b text-[12px]">
            <div className="text-center">COURSE</div>
            <div className="text-center">TITLE</div>
            <div className="text-center">ATTEMPTED</div>
            <div className="text-center">GRADE</div>
            <div className="text-center">POINTS</div>
          </div>

          {data.transferCourseData?.transferCourses.map((course) => (
            <div className="grid grid-cols-[1.5fr_4fr_1fr_1fr_1fr] border-b border-[#bebebe] py-3 text-[14px]">
              <div className="text-center">{course.class}</div>
              <div className="text-center"></div>
              <div className="text-center">{course.credits}.000</div>
              <div className="text-center">{course.grade}</div>
              <div className="text-center">0.000</div>
            </div>
          ))}

          <div className="mt-3 mb-10 grid grid-cols-[1.5fr_4fr_1fr_1fr_1fr] justify-end text-[14px]">
            <div className="col-span-2 text-right">
              <span className="mr-10 ml-25 font-bold">Transfer Total:</span>
            </div>
            <div className="text-center">{data.transferCourseData?.transferCredits}.000</div>
            <div className="text-center"></div>
            <div className="text-center">0.000</div>
          </div>
        </div>
      )}
    </>
  );
}
