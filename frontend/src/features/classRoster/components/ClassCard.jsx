import { useNavigate } from "react-router-dom";

export default function ClassCard({ cls }) {
  const navigate = useNavigate();

  function formatDate(dateValue) {
    const date = new Date(dateValue);
    return date.toLocaleDateString("en-US", { timeZone: "UTC" });
  }

  function handleSelect() {
    navigate(`/my-classes/${cls._id}`);
  }

  return (
    <>
      <div className="mt-3 grid grid-cols-[1fr_1.25fr_3.25fr_1fr_2fr_2fr_1.25fr_1.5fr] gap-3 rounded-[10px] border py-3 text-[13px]">
        <div className="flex items-center justify-center">{cls.classNum}</div>
        <div className="flex items-center justify-center">
          {cls.course.subject} {cls.course.courseNum}-{cls.section}
        </div>
        <div className="flex items-center justify-center">{cls.course.title}</div>
        <div className="flex items-center justify-center">{cls.enrolledStudents.length}</div>
        <div className="flex flex-col items-center justify-center">
          <p>{cls.days}</p>
          <p>
            {cls.startTime} - {cls.endTime}
          </p>
        </div>
        <div className="flex items-center justify-center">
          {cls.location.building} {cls.location.room}
        </div>
        <div className="flex items-center justify-center text-center">
          {formatDate(cls.startDate)} - {formatDate(cls.endDate)}
        </div>
        <div className="flex items-center justify-center text-[11px]">
          <button
            className="cursor-pointer rounded-[10px] bg-[#6b000d] px-4 py-0.5 text-white"
            onClick={handleSelect}
          >
            SELECT
          </button>
        </div>
      </div>
    </>
  );
}
