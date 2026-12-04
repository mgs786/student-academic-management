import { MdAccessTime } from "react-icons/md";
import { useNavigate } from "react-router-dom";
import { IoIosAdd } from "react-icons/io";
import { LiaEditSolid } from "react-icons/lia";
import { FaRegTrashAlt } from "react-icons/fa";
import { FaRegCircleCheck } from "react-icons/fa6";
import WaitlistIcon from "../assets/WaitlistIcon";
import { useState, useEffect, useContext } from "react";

import { useQuery } from "@tanstack/react-query";
import { getStudentClassSchedule } from "../api/getStudentClassSchedule";
import { getRegistrationHolds } from "../api/getRegistrationHolds";
import { AuthContext } from "../../../contexts/AuthContext";
import { TermContext } from "../../../contexts/TermContext";

export default function EnrollmentSection() {
  const navigate = useNavigate();

  const { authUser } = useContext(AuthContext);
  const { currentTerm } = useContext(TermContext);
  const [selectedTerm, setSelectedTerm] = useState({
    semester: currentTerm.semester,
    year: currentTerm.year,
  });

  const termOptions = [
    { semester: "Fall", year: 2025 },
    { semester: "Spring", year: 2026 },
  ];

  const [enrollmentDate, setEnrollmentDate] = useState(null);
  const [enrollmentTime, setEnrollmentTime] = useState(null);

  const { data: classes, isFetching: isClassLoading } = useQuery({
    queryKey: ["student-classes", selectedTerm],
    queryFn: () => getStudentClassSchedule(selectedTerm),
  });

  console.log(classes);

  const { data: holds, isFetching: isHoldsLoading } = useQuery({
    queryKey: ["registration-holds", authUser._id],
    queryFn: () => getRegistrationHolds(authUser._id),
  });

  console.log(holds);

  useEffect(() => {
    if (classes?.enrollmentDate) {
      const dateObj = new Date(classes.enrollmentDate);

      const year = dateObj.getUTCFullYear();
      const monthNames = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
      ];
      const month = monthNames[dateObj.getUTCMonth()];
      const day = dateObj.getUTCDate();

      // ordinal suffix to the day
      const getOrdinal = (n) => {
        const s = ["th", "st", "nd", "rd"];
        const v = n % 100;
        return n + (s[(v - 20) % 10] || s[v] || s[0]);
      };

      const formattedDate = `${month} ${getOrdinal(day)}, ${year}`;
      const formattedTime = "12:00 AM";

      setEnrollmentDate(formattedDate);
      setEnrollmentTime(formattedTime);
    } else {
      setEnrollmentDate("-- / -- / ----");
      setEnrollmentTime("-- : --");
    }
  }, [classes]);

  // format date and time
  function formatDateTime(dateTimeString) {
    const dateObj = new Date(dateTimeString);

    const date = { year: "numeric", month: "long", day: "numeric", timeZone: "America/New_York" };

    const rawDate = dateObj.toLocaleDateString("en-US", date);

    const day = dateObj.toLocaleString("en-US", { day: "numeric", timeZone: "America/New_York" });
    const getOrdinal = (n) => {
      const s = ["th", "st", "nd", "rd"];
      const v = n % 100;
      return n + (s[(v - 20) % 10] || s[v] || s[0]);
    };

    const formattedDate = rawDate.replace(day, getOrdinal(Number(day)));

    const time = {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "America/New_York",
    };
    const formattedTime = dateObj.toLocaleTimeString("en-US", time);

    return { formattedDate, formattedTime };
  }

  return (
    <>
      <div className="flex justify-between">
        <div className="w-[70%] text-[15px]">
          <div className="flex items-center border-b">
            <p>MY CLASSES</p>
            <select
              name="dropdown"
              id="dropdown"
              className="ml-5 w-[130px] rounded-full bg-[#6b000d] text-center text-[12px] text-white"
              onChange={(e) => {
                const [semester, year] = e.target.value.split("-");
                setSelectedTerm({ semester, year: Number(year) });
              }}
            >
              {termOptions.map((term) => (
                <option
                  key={`${term.semester}-${term.year}`}
                  value={`${term.semester}-${term.year}`}
                  className="bg-white text-black"
                >
                  {term.semester} {term.year}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-3 flex gap-2 text-[11px]">
            <button
              className="flex w-[100px] cursor-pointer items-center rounded-[7px] border px-1.5 py-1 hover:text-[#6b000d]"
              onClick={() => navigate("/enrollment/class-search")}
            >
              <IoIosAdd className="mr-1 h-[18px] w-[18px]" />
              ADD
            </button>
            <button
              className="flex w-[100px] cursor-pointer items-center rounded-[7px] border px-1.5 py-1 hover:text-[#6b000d]"
              onClick={() => navigate("/enrollment/edit-class")}
            >
              <LiaEditSolid className="mr-1 h-[18px] w-[18px]" />
              EDIT
            </button>
            <button
              className="flex w-[100px] cursor-pointer items-center rounded-[7px] border px-1.5 py-1 hover:text-[#6b000d]"
              onClick={() => navigate("/enrollment/withdraw-class")}
            >
              <FaRegTrashAlt className="mr-1.5" />
              WITHDRAW
            </button>
          </div>

          {isClassLoading ? (
            <div>Loading...</div>
          ) : (
            <div className="mt-5 overflow-y-auto" style={{ height: "calc(100vh - 275px)" }}>
              {classes.enrolledClassQuery.length > 0 && (
                <>
                  <div className="rounded-full bg-[#6b000d] pl-2 text-[12px] text-white">
                    ENROLLED
                  </div>

                  <div>
                    <div className="mt-3 grid grid-cols-[0.7fr_1.2fr_3fr_1.75fr_2fr_1.75fr_0.75fr] gap-3 border-b pr-2 pl-4 text-[12px]">
                      <div className="text-center"></div>
                      <div className="text-center">CLASS</div>
                      <div className="text-center">TITLE</div>
                      <div className="text-center">TIME</div>
                      <div className="text-center">LOCATION</div>
                      <div className="text-center">INSTRUCTOR</div>
                      <div className="text-center">UNITS</div>
                    </div>

                    {classes.enrolledClassQuery.map((enrolledClass) => (
                      <>
                        <div className="mt-2 grid grid-cols-[0.7fr_1.2fr_3fr_1.75fr_2fr_1.75fr_0.75fr] gap-3 rounded-[10px] border py-3 pr-2 pl-4 text-[13px]">
                          <div className="flex items-center justify-center">
                            <FaRegCircleCheck className="h-[14px] w-[14px] text-[#2A8024]" />
                          </div>
                          <div className="flex items-center justify-center text-center leading-4">
                            <div>
                              <p>
                                {enrolledClass.course.subject} {enrolledClass.course.courseNum}-
                                {enrolledClass.section}
                              </p>
                              <p>
                                {enrolledClass.classNum !== null && `(${enrolledClass.classNum})`}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center justify-center text-center">
                            {enrolledClass.course.title} ({enrolledClass.component})
                          </div>
                          <div className="flex items-center justify-center text-center leading-4">
                            <div>
                              <p>{enrolledClass.days}</p>
                              <p>
                                {enrolledClass.startTime} - {enrolledClass.endTime}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center justify-center">
                            {enrolledClass.location.building} {enrolledClass.location.room}
                          </div>
                          <div className="flex items-center justify-center">
                            {enrolledClass.instructors.map((instructor) => (
                              <p>{instructor}</p>
                            ))}
                          </div>
                          <div className="flex items-center justify-center">
                            {enrolledClass.enrolledStudents[0].credits}
                          </div>
                        </div>
                      </>
                    ))}
                  </div>
                </>
              )}

              {classes.waitlistClassQuery.length > 0 && (
                <>
                  <div>
                    <div className="mt-5 rounded-full bg-[#6b000d] pl-2 text-[12px] text-white">
                      WAITLISTED
                    </div>

                    <div>
                      <div className="mt-3 grid grid-cols-[0.7fr_1.2fr_3fr_1.75fr_2fr_1.75fr_0.75fr] gap-3 border-b pr-2 pl-4 text-[12px]">
                        <div className="text-center"></div>
                        <div className="text-center">CLASS</div>
                        <div className="text-center">TITLE</div>
                        <div className="text-center">TIME</div>
                        <div className="text-center">LOCATION</div>
                        <div className="text-center">INSTRUCTOR</div>
                        <div className="text-center">UNITS</div>
                      </div>
                    </div>

                    {classes.waitlistClassQuery.map((waitlistClass) => (
                      <div className="mt-2 grid grid-cols-[0.7fr_1.2fr_3fr_1.75fr_2fr_1.75fr_0.75fr] gap-3 rounded-[10px] border py-3 pr-2 pl-4 text-[13px]">
                        <div className="flex flex-col items-center justify-center">
                          <WaitlistIcon />
                          <p className="text-[11.5px] text-[#C0610D]">
                            #{waitlistClass.waitlistPosition} of {waitlistClass.waitlistCapacity}
                          </p>
                        </div>
                        <div className="flex items-center justify-center text-center leading-4">
                          <div>
                            <p>
                              {waitlistClass.course.subject} {waitlistClass.course.courseNum}-
                              {waitlistClass.section}
                            </p>
                            <p>({waitlistClass.classNum})</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-center text-center">
                          {waitlistClass.course.title} ({waitlistClass.component})
                        </div>
                        <div className="flex items-center justify-center text-center leading-4">
                          <div>
                            <p>{waitlistClass.days}</p>
                            <p>
                              {waitlistClass.startTime} - {waitlistClass.endTime}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center justify-center">
                          {waitlistClass.location.building} {waitlistClass.location.room}
                        </div>
                        <div className="flex items-center justify-center">
                          {waitlistClass.instructors.map((instructor) => (
                            <p>{instructor}</p>
                          ))}
                        </div>
                        <div className="flex items-center justify-center"></div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {classes.enrolledClassQuery.length === 0 &&
                classes.waitlistClassQuery.length === 0 && (
                  <div className="flex h-[55vh] items-center justify-center text-[13px] text-[#6b000d]">
                    No Classes
                  </div>
                )}
            </div>
          )}
        </div>

        <div className="w-[25%]">
          {/* enrollment date  */}
          <div className="border-b text-[15px]">ENROLLMENT DATE</div>
          <div className="mt-3.5 flex justify-between">
            <div>
              <p className="text-[15px] text-[#6b000d]">{enrollmentDate}</p>
              <div className="mt-0.5 flex items-center">
                <MdAccessTime />
                <p className="ml-1 text-[13px]">{enrollmentTime}</p>
              </div>
            </div>

            <button
              className="flex w-[120px] cursor-pointer items-center justify-center rounded-[10px] bg-[#6b000d] text-[12px] text-white"
              onClick={() => navigate("/enrollment/class-search")}
            >
              <p className="w-[100px] leading-[14px]">Register for Classes</p>
            </button>
          </div>

          {/* registration holds */}
          <div className="mt-8 border-b text-[15px]">REGISTRATION HOLDS</div>
          <div className="h-[22vh] overflow-y-auto">
            {!isHoldsLoading &&
              (holds?.holds?.length > 0 ? (
                holds?.holds?.map(({ _doc }) => {
                  const { formattedDate, formattedTime } = formatDateTime(_doc.createdAt);

                  return (
                    <div key={_doc._id} className="mt-2 rounded-[10px] border px-3 py-2">
                      <p className="text-[12px] text-[#6b000d]">
                        {formattedDate} {formattedTime} • {_doc.placedBy.name.first}{" "}
                        {_doc.placedBy.name.last}
                      </p>
                      <p className="pt-0.5 text-[14px]">
                        {_doc.type.charAt(0).toUpperCase() + _doc.type.slice(1)} Hold
                      </p>
                    </div>
                  );
                })
              ) : (
                <div className="flex h-[22vh] items-center justify-center text-[13px] text-[#6b000d]">
                  No Registration Holds
                </div>
              ))}
          </div>

          {/* waivers & permissions */}
          <div className="mt-8 border-b text-[15px]">WAIVERS & PERMISSIONS</div>
          <div className="h-[22vh] overflow-y-auto"></div>
        </div>
      </div>
    </>
  );
}
