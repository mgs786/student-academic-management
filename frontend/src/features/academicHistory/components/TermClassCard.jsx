import { gradeToPointValueMap } from "../../../../../backend/services/gradeToPointValueMap";

export default function TermClassCard({ cls }) {
  return (
    <>
      <div className="grid grid-cols-[1.5fr_4fr_1fr_1fr_1fr] border-b border-[#bebebe] py-3 text-[14px]">
        <div className="text-center">
          {cls.course.subject} {cls.course.courseNum}
        </div>
        <div className="text-center">{cls.course.title}</div>
        <div className="text-center">{cls.credits}.000</div>
        <div className="text-center">{cls.grade}</div>
        <div className="text-center">
          {((gradeToPointValueMap[cls.grade] ?? 0) * cls.credits).toFixed(3)}
        </div>
      </div>
    </>
  );
}
