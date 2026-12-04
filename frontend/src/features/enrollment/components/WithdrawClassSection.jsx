import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getStudentClassSchedule } from "../api/getStudentClassSchedule";
import { useState } from "react";
import { dropEnrolledClasses } from "../api/dropEnrolledClasses";
import { IoIosArrowBack } from "react-icons/io";
import toast from "react-hot-toast";
import { useContext } from "react";
import { TermContext } from "../../../contexts/TermContext";

export default function WithdrawClassSection() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currentTerm } = useContext(TermContext);

  const [selectedClassIds, setSelectedClassIds] = useState([]);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [selectedTerm, setSelectedTerm] = useState({
    semester: currentTerm.semester,
    year: currentTerm.year,
  });

  const termOptions = [
    { semester: "Fall", year: 2025 },
    { semester: "Spring", year: 2026 },
  ];

  const { data, isFetching } = useQuery({
    queryKey: ["student-classes", selectedTerm],
    queryFn: () => getStudentClassSchedule(selectedTerm),
  });

  console.log(data);

  function handleCheckboxChange(cls) {
    setSelectedClassIds((prev) => {
      const exists = prev.find((c) => c._id === cls._id);

      return exists ? prev.filter((c) => c._id !== cls._id) : [...prev, cls];
    });
  }

  const dropClassMutation = useMutation({
    mutationFn: (classIds) => dropEnrolledClasses({ classIds }),
    onSuccess: () => {
      queryClient.invalidateQueries(["student-classes"]);
      setSelectedClassIds([]);
    },
    onError: () => {
      toast.error("Failed to withdraw from class(es)");
    },
  });

  const selectedClasses = selectedClassIds;

  console.log(selectedClasses);

  return (
    <>
      <button
        className="mb-5 flex cursor-pointer items-center gap-1 text-[13px] hover:text-[#6b0009]"
        onClick={() => navigate("/enrollment")}
      >
        <IoIosArrowBack />
        <p>Return to My Classes</p>
      </button>

      <div className="flex items-center border-b text-[15px]">
        <p>WITHDRAW CLASS</p>
        <select
          name="dropdown"
          id="dropdown"
          onChange={(e) => {
            const [semester, year] = e.target.value.split("-");
            setSelectedTerm({ semester, year: Number(year) });
          }}
          className="ml-5 w-[130px] rounded-full bg-[#6b000d] text-center text-[12px] text-white"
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

      {isFetching ? (
        <div className="flex h-[50vh] items-center justify-center">Loading...</div>
      ) : (
        <>
          {data.enrolledClassQuery.length > 0 && (
            <>
              <div className="mt-3 rounded-full bg-[#6b000d] pl-2 text-[12px] text-white">
                ENROLLED
              </div>

              <div className="mt-4 grid grid-cols-[1fr_1.5fr_4fr_2fr_2fr_2fr_1fr] gap-3 border-b text-[12px]">
                <div className="text-center">SELECT</div>
                <div className="text-center">CLASS</div>
                <div className="text-center">TITLE</div>
                <div className="text-center">TIME</div>
                <div className="text-center">LOCATION</div>
                <div className="text-center">INSTRUCTOR</div>
                <div className="text-center">UNITS</div>
              </div>

              {data.enrolledClassQuery.map((enrolledClass) => (
                <div
                  className={`mt-2 grid grid-cols-[1fr_1.5fr_4fr_2fr_2fr_2fr_1fr] gap-3 rounded-[10px] border py-2 text-[13px] ${
                    selectedClasses.includes(enrolledClass) ? "border-blue-400 bg-blue-50" : ""
                  }`}
                  key={enrolledClass._id}
                >
                  <div className="flex items-center justify-center">
                    <input
                      type="checkbox"
                      id="class"
                      className="h-[14px] w-[14px]"
                      checked={selectedClassIds.includes(enrolledClass)}
                      onChange={() => handleCheckboxChange(enrolledClass)}
                    />
                  </div>
                  <div className="flex items-center justify-center text-center leading-4">
                    <div>
                      <p>
                        {enrolledClass.course.subject} {enrolledClass.course.courseNum}-
                        {enrolledClass.section}
                      </p>
                      <p>{enrolledClass.classNum !== null && `(${enrolledClass.classNum})`}</p>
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
                    {enrolledClass.instructors.map((instructor, index) => (
                      <p key={index}>{instructor}</p>
                    ))}
                  </div>
                  <div className="flex items-center justify-center"></div>
                </div>
              ))}
            </>
          )}

          {data.waitlistClassQuery.length > 0 && (
            <>
              <div className="mt-5 rounded-full bg-[#6b000d] pl-2 text-[12px] text-white">
                WAITLISTED
              </div>

              <div className="mt-4 grid grid-cols-[1fr_1.5fr_4fr_2fr_2fr_2fr_1fr] gap-3 border-b text-[12px]">
                <div className="text-center">SELECT</div>
                <div className="text-center">CLASS</div>
                <div className="text-center">TITLE</div>
                <div className="text-center">TIME</div>
                <div className="text-center">LOCATION</div>
                <div className="text-center">INSTRUCTOR</div>
                <div className="text-center">UNITS</div>
              </div>

              {data.waitlistClassQuery.map((waitlistedClass) => (
                <div className="mt-2 grid grid-cols-[1fr_1.5fr_4fr_2fr_2fr_2fr_1fr] gap-3 rounded-[10px] border py-2 text-[13px]">
                  <div className="flex items-center justify-center">
                    <input
                      type="checkbox"
                      id="class"
                      className="h-[14px] w-[14px]"
                      checked={selectedClassIds.includes(waitlistedClass._id)}
                      onChange={() => handleCheckboxChange(waitlistedClass._id)}
                    />
                  </div>
                  <div className="flex items-center justify-center text-center leading-4">
                    <div>
                      <p>
                        {waitlistedClass.course.subject} {waitlistedClass.course.courseNum}-
                        {waitlistedClass.section}
                      </p>
                      <p>{waitlistedClass.classNum !== null && `(${waitlistedClass.classNum})`}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-center text-center">
                    {waitlistedClass.course.title} ({waitlistedClass.component})
                  </div>
                  <div className="flex items-center justify-center text-center leading-4">
                    <div>
                      <p>{waitlistedClass.days}</p>
                      <p>
                        {waitlistedClass.startTime} - {waitlistedClass.endTime}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-center">
                    {waitlistedClass.location.building} {waitlistedClass.location.room}
                  </div>
                  <div className="flex items-center justify-center">
                    {waitlistedClass.instructors.map((instructor) => (
                      <p>{instructor}</p>
                    ))}
                  </div>
                  <div className="flex items-center justify-center"></div>
                </div>
              ))}
            </>
          )}

          {data.enrolledClassQuery.length > 0 || data.waitlistClassQuery.length > 0 ? (
            <div className="mt-5 mb-10 flex gap-5 text-[13px]">
              <button
                className="w-[110px] cursor-pointer rounded-[10px] bg-[#6b000d] text-white"
                onClick={() => setShowWithdrawModal(true)}
              >
                CONFIRM
              </button>
              <button
                className="w-[110px] cursor-pointer rounded-[10px] border text-[#6b000d]"
                onClick={() => navigate("/enrollment")}
              >
                CANCEL
              </button>
            </div>
          ) : (
            <div className="flex h-[50vh] items-center justify-center text-[13px] text-[#6b000d]">
              No Classes
            </div>
          )}

          {showWithdrawModal && (
            <div className="absolute inset-0 flex items-center justify-center bg-[rgba(237,237,237,0.4)]">
              <div className="w-[400px] rounded-lg border bg-white p-6 text-center">
                <div className="mb-7 text-[14px]">
                  Are you sure you want to withdraw from the following class(es)?
                  <ul className="mt-3 text-center text-[13px] font-bold">
                    {selectedClasses.map((cls) => (
                      <li key={cls._id} className="mb-1">
                        {cls.term?.semester} {cls.term?.year}: {cls.course.subject}{" "}
                        {cls.course.courseNum}-{cls.section} ({cls.course.title})
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex justify-around text-[14px]">
                  <button
                    className="w-[120px] cursor-pointer rounded-full border px-4 py-0.5 text-[#6b000d]"
                    onClick={() => setShowWithdrawModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    className="w-[120px] cursor-pointer rounded-full bg-[#6b000d] px-4 py-0.5 text-white"
                    onClick={() => {
                      dropClassMutation.mutate(selectedClassIds.map((cls) => cls._id));
                      setShowWithdrawModal(false);
                    }}
                  >
                    Confirm
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
