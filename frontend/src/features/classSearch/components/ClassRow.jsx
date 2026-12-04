import { IoIosInformationCircle } from "react-icons/io";

export default function ClassRow({ sbuClass, units }) {
  function formatDate(dateValue) {
    const date = new Date(dateValue);
    return date.toLocaleDateString("en-US", { timeZone: "UTC" });
  }

  return (
    <>
      <div className="grid place-items-center">
        <IoIosInformationCircle className="h-[18px] w-[18px] text-[#6b000d]" />
      </div>
      <div className="text-center">{sbuClass.classNum}</div>
      <div className="text-center">{sbuClass.section}</div>
      <div className="text-center">{sbuClass.component}</div>
      <div className="text-center">
        <div className="text-center">{sbuClass.days}</div>
        <div className="text-center">
          {sbuClass.startTime} - {sbuClass.endTime}
        </div>
      </div>
      <div className="text-center">
        {sbuClass.location?.building} {sbuClass.location?.room}
      </div>
      <div className="text-center">
        {sbuClass.instructors?.map((instructor) => (
          <div className="text-center">{instructor}</div>
        ))}
      </div>
      <div className="text-center">
        {formatDate(sbuClass.startDate)} - {formatDate(sbuClass.endDate)}
      </div>
      <div className="text-center">{units}</div>
      <div className="flex justify-center">
        <div
          className={`h-[14px] w-[14px] rounded-full ${
            sbuClass.enrolledStudents.length < sbuClass.enrolledCapacity
              ? "bg-[#11FF00]"
              : sbuClass.waitlist.length < sbuClass.waitlistCapacity
                ? "bg-[#FFBB4D]"
                : "bg-[#6b000d]"
          }`}
        ></div>
      </div>
    </>
  );
}
