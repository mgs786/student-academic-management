export default function StudentCourses({ term, classes, unknownClasses }) {
  return (
    <>
      <div className="flex w-[65%] flex-col">
        <div className="mt-10 border-b">
          <h2 className="text-[15px]">MY COURSES</h2>
        </div>

        <div className="mt-2 rounded-full bg-[#6B000D]">
          <p className="pl-2 text-[12px] text-white">
            SEMESTER: {term.semester} {term.year}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-[0.8fr_2.75fr_1.8fr_1.75fr_1fr] gap-3 border-b pr-6 pl-3 text-xs">
          <div className="text-center">CLASS</div>
          <div className="text-center">TITLE</div>
          <div className="text-center">INSTRUCTOR</div>
          <div className="text-center">TIME</div>
          <div className="text-center">LOCATION</div>
        </div>

        <div className="overflow-y-auto">
          {classes.map((cls) => (
            <div
              key={cls._id}
              className="mt-3 grid grid-cols-[0.8fr_2.75fr_1.8fr_1.75fr_1fr] items-center gap-3 rounded-[10px] border py-3 pr-6 pl-3 text-[13.5px]"
            >
              <div className="text-center">
                {cls.course.subject} {cls.course.courseNum}
              </div>
              <div className="text-center leading-4">{cls.course.title}</div>
              <div className="text-center leading-4">
                {cls.instructors.map((instructor, index) => (
                  <p key={index}>{instructor}</p>
                ))}
              </div>
              <div className="text-center leading-4">
                <p>{cls.days}</p>
                <p>
                  {cls.startTime} - {cls.endTime}
                </p>
              </div>
              <div className="text-center leading-4">
                {cls.location.building} {cls.location.room}
              </div>
            </div>
          ))}

          {unknownClasses.map((unknownCls) => (
            <div
              key={unknownCls._id}
              className="mt-3 grid grid-cols-[0.8fr_2.75fr_1.8fr_1.75fr_1fr] items-center gap-3 rounded-[10px] border py-3 pr-6 pl-3 text-[13.5px]"
            >
              <div className="text-center">
                {unknownCls.course.subject} {unknownCls.course.courseNum}
              </div>
              <div className="text-center leading-4">{unknownCls.course.title}</div>
              <div className="text-center leading-4"></div>
              <div className="text-center leading-4">
                <p></p>
                <p></p>
              </div>
              <div className="text-center leading-4"></div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
