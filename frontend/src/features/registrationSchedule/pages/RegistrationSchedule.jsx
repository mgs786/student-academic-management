import { useState, useEffect, useMemo } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { getRegistrationSchedule } from "../api/getRegistrationSchedule.js";
import { IoIosArrowDown } from "react-icons/io";
import { IoIosArrowUp } from "react-icons/io";
import { updateRegistrationSchedule } from "../api/updateRegistrationSchedule.js";
import { RiErrorWarningLine } from "react-icons/ri";
import toast from "react-hot-toast";

export default function RegistrationSchedule() {
  const queryClient = useQueryClient();
  const [selectedTerm, setSelectedTerm] = useState(null);
  const [isExpanded, setIsExpanded] = useState({ U4: false, U3: false, U2: false, U1: false });
  const [priorityCutoffs, setPriorityCutoffs] = useState({
    U4: null,
    U3: null,
    U2: null,
    U1: null,
  });
  const [enrollmentDates, setEnrollmentDates] = useState({
    "U4-P1": null,
    "U4-P2": null,
    "U3-P1": null,
    "U3-P2": null,
    "U2-P1": null,
    "U2-P2": null,
    "U1-P1": null,
    "U1-P2": null,
  });

  const [dateErrors, setDateErrors] = useState({
    "U4-P1": null,
    "U4-P2": null,
    "U3-P1": null,
    "U3-P2": null,
    "U2-P1": null,
    "U2-P2": null,
    "U1-P1": null,
    "U1-P2": null,
  });

  const [cutoffErrors, setCutoffErrors] = useState({
    U4: null,
    U3: null,
    U2: null,
    U1: null,
  });

  const minCredits = [
    {
      standing: "U4",
      minCredits: 85,
    },
    {
      standing: "U3",
      minCredits: 57,
    },
    { standing: "U2", minCredits: 24 },
    { standing: "U1", minCredits: 0 },
  ];

  const { data, isFetching } = useQuery({
    queryKey: ["registration-schedule"],
    queryFn: () => getRegistrationSchedule(),
  });

  const schedules = useMemo(() => data?.schedules || [], [data]);

  // find schedule for current selected term
  const currentSchedule = schedules.find(
    (schedule) => String(schedule._id) === String(selectedTerm),
  );

  // initialize selectedTerm to the first term once schedules load
  useEffect(() => {
    if (!selectedTerm && schedules.length > 0) {
      setSelectedTerm(String(schedules[0]._id));
    }
  }, [schedules, selectedTerm]);

  useEffect(() => {
    if (currentSchedule) {
      // set thresholds
      setPriorityCutoffs({
        U4: currentSchedule.thresholdU4 ?? 100,
        U3: currentSchedule.thresholdU3 ?? 71,
        U2: currentSchedule.thresholdU2 ?? 42,
        U1: currentSchedule.thresholdU1 ?? 12,
      });

      const formatDate = (date) => (date ? date.slice(0, 10) : ""); // YYYY-MM-DD

      // set enrollment dates
      setEnrollmentDates({
        "U4-P1": formatDate(currentSchedule.upperU4EnrollmentDate ?? ""),
        "U4-P2": formatDate(currentSchedule.lowerU4EnrollmentDate ?? ""),
        "U3-P1": formatDate(currentSchedule.upperU3EnrollmentDate ?? ""),
        "U3-P2": formatDate(currentSchedule.lowerU3EnrollmentDate ?? ""),
        "U2-P1": formatDate(currentSchedule.upperU2EnrollmentDate ?? ""),
        "U2-P2": formatDate(currentSchedule.lowerU2EnrollmentDate ?? ""),
        "U1-P1": formatDate(currentSchedule.upperU1EnrollmentDate ?? ""),
        "U1-P2": formatDate(currentSchedule.lowerU1EnrollmentDate ?? ""),
      });
    }
  }, [currentSchedule]);

  const advancedRegistrationDate = currentSchedule?.advancedRegistrationDate
    ? currentSchedule.advancedRegistrationDate.slice(0, 10)
    : null;

  const handleTermChange = (e) => {
    setSelectedTerm(e.target.value);
  };

  function handleExpand(standing) {
    setIsExpanded((prev) => ({
      ...prev,
      [standing]: !prev[standing],
    }));
  }

  function handlePriorityCutoffChange(standing, value) {
    setPriorityCutoffs((prev) => ({
      ...prev,
      [standing]: value,
    }));
  }

  function handleEnrollmentDateChange(standing, priority, date) {
    setEnrollmentDates((prev) => ({
      ...prev,
      [`${standing}-${priority}`]: date,
    }));
  }

  function getNextMin(index) {
    if (index === 0) return null;
    return minCredits[index - 1].minCredits - 1;
  }

  function getCreditRanges(standing, minCredits, index) {
    const cutoff = parseInt(priorityCutoffs[standing]);
    const maxCredits = getNextMin(index);

    return {
      p1: `${cutoff}${maxCredits ? `-${maxCredits}` : "+"} credits`,
      p2: `${minCredits}-${cutoff - 1} credits`,
    };
  }

  const mutation = useMutation({
    mutationFn: ({ id, payload }) => updateRegistrationSchedule(id, payload),
    onSuccess: async () => {
      toast.success("Registration schedule saved successfully!");
      await queryClient.invalidateQueries(["registration-schedule"]);
    },
    onError: () => {
      toast.error("Failed to save registration schedule");
    },
  });

  function handleSaveRegistrationSchedule() {
    const dateErrors = {};
    const cutoffErrors = {};
    const advDate = new Date(advancedRegistrationDate);
    const expanded = { ...isExpanded };

    minCredits.forEach((standing, index) => {
      const standingKey = standing.standing;
      const cutoff = parseInt(priorityCutoffs[standingKey]);

      const nextStanding = minCredits[index - 1];
      const maxAllowed = nextStanding ? nextStanding.minCredits - 1 : Infinity;

      if (isNaN(cutoff)) {
        cutoffErrors[standingKey] = "Priority cutoff is required.";
        expanded[standingKey] = true;
      } else if (cutoff <= standing.minCredits) {
        cutoffErrors[standingKey] = `Must be greater than ${standing.minCredits}.`;
        expanded[standingKey] = true;
      } else if (cutoff > maxAllowed) {
        cutoffErrors[standingKey] = `Must be less than or equal to ${maxAllowed}.`;
        expanded[standingKey] = true;
      }
    });

    // check every enrollment date
    Object.entries(enrollmentDates).forEach(([key, date]) => {
      if (date && new Date(date) < advDate) {
        dateErrors[key] = "Enrollment date cannot be before advanced registration date.";

        const standing = key.split("-")[0];
        expanded[standing] = true;
      }
    });

    if (
      (Object.keys(dateErrors).length > 0) |
      Object.keys(cutoffErrors).some((err) => cutoffErrors[err])
    ) {
      setDateErrors(dateErrors);
      setCutoffErrors(cutoffErrors);
      setIsExpanded(expanded);
      return;
    }

    // clear errors if all valid
    setDateErrors({});
    setCutoffErrors({});

    const payload = {
      thresholdU4: priorityCutoffs.U4,
      thresholdU3: priorityCutoffs.U3,
      thresholdU2: priorityCutoffs.U2,
      thresholdU1: priorityCutoffs.U1,
      upperU4EnrollmentDate: enrollmentDates["U4-P1"],
      lowerU4EnrollmentDate: enrollmentDates["U4-P2"],
      upperU3EnrollmentDate: enrollmentDates["U3-P1"],
      lowerU3EnrollmentDate: enrollmentDates["U3-P2"],
      upperU2EnrollmentDate: enrollmentDates["U2-P1"],
      lowerU2EnrollmentDate: enrollmentDates["U2-P2"],
      upperU1EnrollmentDate: enrollmentDates["U1-P1"],
      lowerU1EnrollmentDate: enrollmentDates["U1-P2"],
    };

    mutation.mutate({ id: currentSchedule._id, payload });
  }

  return (
    <>
      <div className="mr-8 ml-15 flex min-h-0 w-full flex-1 flex-col">
        <div className="mt-10 flex items-center border-b text-[15px]">
          <p>REGISTRATION SCHEDULE</p>

          <select
            name="dropdown"
            id="dropdown"
            value={selectedTerm || ""}
            onChange={handleTermChange}
            className="ml-5 w-[130px] rounded-full bg-[#6b000d] text-center text-[12px] text-white"
          >
            {schedules.map((schedule) => {
              const { semester, year } = schedule.term;
              return (
                <option key={schedule._id} value={schedule._id} className="bg-white text-black">
                  {semester} {year}
                </option>
              );
            })}
          </select>
        </div>

        <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-2">
          {isFetching ? (
            <div className="flex items-center justify-center">Loading...</div>
          ) : currentSchedule ? (
            <>
              {minCredits.map((standing, index) => {
                const ranges = getCreditRanges(standing.standing, standing.minCredits, index);

                return (
                  <div className="mt-3 rounded-[10px] border">
                    <div className="flex items-center justify-between p-5" key={index}>
                      <div className="flex items-center gap-x-6">
                        <div className="flex h-[55px] w-[55px] items-center justify-center rounded-full bg-[#6b000d] text-[18px] text-white">
                          {standing.standing}
                        </div>

                        <div className="flex items-center">
                          <div className="flex gap-x-6">
                            <div>
                              <p>Minimum Credits:</p>
                              <p className="py-0.5">{standing.minCredits}</p>
                            </div>
                            <div>
                              <p>Priority Cutoff:</p>
                              <input
                                type="number"
                                min={standing.minCredits + 1}
                                value={priorityCutoffs[standing.standing] || ""}
                                onChange={(e) =>
                                  handlePriorityCutoffChange(standing.standing, e.target.value)
                                }
                                className="w-[200px] rounded-[8px] border py-0.5 pr-1 pl-2"
                              />
                              {cutoffErrors[standing.standing] && (
                                <div className="mt-1 flex items-center text-[#6B000d]">
                                  <RiErrorWarningLine className="mr-1" />
                                  <p className="text-[13px]">{cutoffErrors[standing.standing]}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      <button
                        className="flex h-[40px] w-[40px] items-center justify-center rounded-full hover:bg-[#E4E4E4]"
                        onClick={() => handleExpand(standing.standing)}
                      >
                        {isExpanded[standing.standing] ? (
                          <IoIosArrowUp className="h-[25px] w-[25px]" />
                        ) : (
                          <IoIosArrowDown className="h-[25px] w-[25px]" />
                        )}
                      </button>
                    </div>
                    {isExpanded[standing.standing] && (
                      <div className="mb-5 flex flex-col gap-y-3 px-5">
                        <div className="rounded-[10px] bg-[#e4e4e474] p-5">
                          <div className="flex items-center justify-between">
                            <div>
                              <p>Priority 1:</p>
                              <p>{ranges.p1}</p>
                            </div>

                            <div className="flex flex-col">
                              <label>Enrollment Date:</label>
                              <input
                                type="date"
                                value={enrollmentDates[`${standing.standing}-P1`] || ""}
                                onChange={(e) =>
                                  handleEnrollmentDateChange(
                                    standing.standing,
                                    "P1",
                                    e.target.value,
                                  )
                                }
                                className="w-[220px] rounded-[8px] border py-0.5 pr-1 pl-2"
                              />
                            </div>
                          </div>

                          <div className="mt-1 flex items-center text-[#6B000d]">
                            {dateErrors[`${standing.standing}-P1`] && (
                              <>
                                <RiErrorWarningLine className="mr-1" />
                                <p className="text-[13px]">
                                  {dateErrors[`${standing.standing}-P1`]}
                                </p>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="rounded-[10px] bg-[#e4e4e474] p-5">
                          <div className="flex items-center justify-between">
                            <div>
                              <p>Priority 2:</p>
                              <p>{ranges.p2}</p>
                            </div>

                            <div className="flex flex-col">
                              <label>Enrollment Date:</label>
                              <input
                                type="date"
                                value={enrollmentDates[`${standing.standing}-P2`] || ""}
                                onChange={(e) =>
                                  handleEnrollmentDateChange(
                                    standing.standing,
                                    "P2",
                                    e.target.value,
                                  )
                                }
                                className="w-[220px] rounded-[8px] border py-0.5 pr-1 pl-2"
                              />
                            </div>
                          </div>

                          <div className="mt-1 flex items-center text-[#6B000d]">
                            {dateErrors[`${standing.standing}-P2`] && (
                              <>
                                <RiErrorWarningLine className="mr-1" />
                                <p className="mt-1 text-[12px] text-[#6b000d]">
                                  {dateErrors[`${standing.standing}-P2`]}
                                </p>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="mt-3 mb-10 flex justify-end">
                <button
                  className="w-[120px] cursor-pointer rounded-full bg-[#6b000d] py-0.75 text-[13px] text-white"
                  onClick={handleSaveRegistrationSchedule}
                >
                  SAVE
                </button>
              </div>
            </>
          ) : (
            <div className="flex h-[70vh] items-center justify-center text-[13px] text-[#6b000d]">
              No Schedules Found
            </div>
          )}
        </div>
      </div>
    </>
  );
}
