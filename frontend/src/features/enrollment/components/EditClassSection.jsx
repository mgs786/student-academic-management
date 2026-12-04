import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { IoIosArrowBack } from "react-icons/io";
import { getStudentClassGpnc } from "../api/getStudentClassGpnc.js";
import { updateStudentGpnc } from "../api/updateStudentGpnc.js";
import { useContext } from "react";
import { TermContext } from "../../../contexts/TermContext.js";

export default function EditClassSection() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currentTerm } = useContext(TermContext);

  const [updatedGpnc, setUpdatedGpnc] = useState({});
  const [originalGpnc, setOriginalGpnc] = useState({});
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [selectedTerm, setSelectedTerm] = useState({
    semester: currentTerm.semester,
    year: currentTerm.year,
  });

  const termOptions = [
    { semester: "Fall", year: 2025 },
    { semester: "Spring", year: 2026 },
  ];

  const { data, isFetching } = useQuery({
    queryKey: ["edit-classes", selectedTerm],
    queryFn: () => getStudentClassGpnc(selectedTerm),
  });

  useEffect(() => {
    if (data) {
      const gpncMap = {};
      data.forEach((cls) => {
        gpncMap[cls._id] = cls.enrolledStudents?.[0]?.gpnc ?? "AF";
      });
      setOriginalGpnc(gpncMap);
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: updateStudentGpnc,
    onSuccess: () => {
      toast.success("Your GP/NC selections have been saved.");
      queryClient.invalidateQueries(["edit-classes"]);
      setUpdatedGpnc({});
    },
    onError: () => {
      toast.error("Failed to update grading options.");
    },
  });

  function handleSave() {
    const updates = data.map((cls) => ({
      classId: cls._id,
      gpnc: updatedGpnc[cls._id] ?? cls.enrolledStudents?.[0]?.gpnc ?? "AF",
    }));

    mutation.mutate({ updates });
  }

  return (
    <div>
      <button
        className="mb-5 flex cursor-pointer items-center gap-1 text-[13px] hover:text-[#6b0009]"
        onClick={() => navigate("/enrollment")}
      >
        <IoIosArrowBack />
        <p>Return to My Classes</p>
      </button>

      <div className="flex items-center border-b text-[15px]">
        <p>EDIT CLASS</p>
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
          {data.length === 0 ? (
            <div className="flex h-[50vh] items-center justify-center text-[13px] text-[#6b000d]">
              No Classes
            </div>
          ) : (
            <>
              <div className="mt-4 grid grid-cols-[1fr_4fr_2fr_2fr_2fr_1fr_3fr] gap-3 border-b px-3 text-[12px]">
                <div className="text-center">CLASS</div>
                <div className="text-center">TITLE</div>
                <div className="text-center">TIME</div>
                <div className="text-center">LOCATION</div>
                <div className="text-center">INSTRUCTOR</div>
                <div className="text-center">UNITS</div>
                <div className="text-center">GRADING</div>
              </div>

              {data?.map((cls) => (
                <div
                  className={`mt-2 grid grid-cols-[1fr_4fr_2fr_2fr_2fr_1fr_3fr] gap-3 rounded-[10px] border p-3 text-[13px] ${updatedGpnc[cls._id] ? "border-blue-400 bg-blue-50" : ""}`}
                  key={cls._id}
                >
                  <div className="flex items-center justify-center text-center leading-4">
                    <div>
                      <p>
                        {cls.course.subject} {cls.course.courseNum}-{cls.section}
                      </p>
                      <p>{cls.classNum !== null && `(${cls.classNum})`}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-center text-center">
                    {cls.course.title} ({cls.component})
                  </div>
                  <div className="flex items-center justify-center text-center leading-4">
                    <div>
                      <p>{cls.days}</p>
                      <p>
                        {cls.startTime} - {cls.endTime}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-center">
                    {cls.location.building} {cls.location.room}
                  </div>
                  <div className="flex items-center justify-center">
                    {cls.instructors.map((instructor, index) => (
                      <p key={index}>{instructor}</p>
                    ))}
                  </div>
                  <div className="flex items-center justify-center">3</div>
                  <div className="flex items-center justify-center">
                    <select
                      name="gpnc"
                      id="gpnc"
                      defaultValue={cls.enrolledStudents?.[0]?.gpnc ?? "AF"}
                      className="w-[200px] border px-1 py-0.5"
                      onChange={(e) => {
                        const newValue = e.target.value;
                        setUpdatedGpnc((prev) => {
                          const newUpdated = { ...prev, [cls._id]: newValue };
                          // remove from updatedGpnc if it matches the original value
                          if (newValue === originalGpnc[cls._id]) {
                            delete newUpdated[cls._id];
                          }
                          return newUpdated;
                        });
                      }}
                    >
                      <option value="AF">A Through F Undergraduate</option>
                      <option value="A">A graded; P=other Passing; F=NC</option>
                      <option value="A-">A- or higher; lower=P; F=NC </option>
                      <option value="B+">B+ or higher; lower=P; F=NC</option>
                      <option value="B">B or higher; lower=P; F=NC</option>
                      <option value="B-">B- or higher; lower=P; F=NC</option>
                      <option value="C+">C+ or higher; lower=P; F=NC</option>
                      <option value="C">C or higher; lower=P; F=NC</option>
                      <option value="C-">C- or higher; lower=P; F=NC</option>
                      <option value="D+">D+ or higher; lower=P; F=NC</option>
                      <option value="D">D or higher; F=NC</option>
                    </select>
                  </div>
                </div>
              ))}

              <div className="mt-5 mb-10 flex gap-5 text-[13px]">
                <button
                  className="w-[110px] cursor-pointer rounded-[10px] bg-[#6b000d] text-white"
                  onClick={() => setShowSaveModal(true)}
                >
                  SAVE
                </button>
                <button
                  className="w-[110px] cursor-pointer rounded-[10px] border text-[#6b000d]"
                  onClick={() => navigate("/enrollment")}
                >
                  CANCEL
                </button>
              </div>

              {showSaveModal && (
                <div className="absolute inset-0 flex items-center justify-center bg-[rgba(237,237,237,0.4)]">
                  <div className="w-[400px] rounded-lg border bg-white p-6 text-center">
                    <p className="mb-7 text-[14px]">
                      You are about to update the grading options for your selected classes. Are you
                      sure you want to proceed?
                    </p>

                    <div className="flex justify-around text-[14px]">
                      <button
                        className="w-[120px] cursor-pointer rounded-full border px-4 py-0.5 text-[#6b000d]"
                        onClick={() => setShowSaveModal(false)}
                      >
                        Cancel
                      </button>
                      <button
                        className="w-[120px] cursor-pointer rounded-full bg-[#6b000d] px-4 py-0.5 text-white"
                        onClick={() => {
                          handleSave();
                          setShowSaveModal(false);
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
      )}
    </div>
  );
}
