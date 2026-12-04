import * as Dialog from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { PiWarningFill } from "react-icons/pi";
import { IoIosCheckmarkCircle } from "react-icons/io";
import { getImportLogs } from "../api/getImportLogs";
import UserImportModal from "./UserImportModal";
import { formatDate } from "../utils/formatDate";
import { useState } from "react";
import DegreeAdmissionReqModal from "./DegreeAdmissionReqModal";

export default function ImportHistory({ activeTabRoute }) {
  const [selectedImportLog, setSelectedImportLog] = useState(null);

  // Fetch all import logs via useQuery
  const { data: userImportLogs, userImportLogsIsLoading } = useQuery({
    queryKey: ["importLogs", "user"],
    queryFn: () => getImportLogs("user-data"),
  });
  // const { data: courseCatalogImportLogs, courseCatalogImportLogsIsLoading } = useQuery({
  //   queryKey: ["importLogs", "courseCatalog"],
  //   queryFn: () => getImportLogs("course-catalog"),
  // });
  // const { data: classScheduleImportLogs, classScheduleImportLogsIsLoading } = useQuery({
  //   queryKey: ["importLogs", "classSchedule"],
  //   queryFn: () => getImportLogs("class-schedule"),
  // });
  const { data: degreeAdmissionReqImportLogs, degreeAdmissionReqImportLogsIsLoading } = useQuery({
    queryKey: ["importLogs", "degreeAdmissionRequirements"],
    queryFn: () => getImportLogs("degree-admission-requirements"),
  });
  const { data: academicCalendarImportLogs, academicCalendarImportLogsIsLoading } = useQuery({
    queryKey: ["importLogs", "academicCalendar"],
    queryFn: () => getImportLogs("academic-calendar"),
  });

  if (
    userImportLogsIsLoading ||
    degreeAdmissionReqImportLogsIsLoading ||
    academicCalendarImportLogsIsLoading
  ) {
    return (
      <div className="flex w-[35%] flex-col gap-16">
        <h3 className="border-b text-[15px]">IMPORT HISTORY</h3>
        <p className="text-center text-gray-600 italic">Loading...</p>
      </div>
    );
  }

  let importLogs;
  switch (activeTabRoute) {
    case "user-data":
      importLogs = userImportLogs;
      break;
    case "degree-requirements":
      importLogs = degreeAdmissionReqImportLogs;
      break;
    case "academic-calendar":
      importLogs = academicCalendarImportLogs;
      break;
    // case "course-catalog":
    //   importLogs = courseCatalogImportLogs;
    //   break;
    // case "class-schedule":
    //   importLogs = classScheduleImportLogs;
    //   break;
  }
  importLogs = importLogs === undefined ? [] : importLogs;

  return (
    <Dialog.Root>
      <div className="flex w-[35%] flex-col gap-1.5">
        <h3 className="border-b text-[15px]">IMPORT HISTORY</h3>
        <div className="flex h-[300px] shrink-0 flex-col gap-1.5 overflow-y-auto pr-3">
          {importLogs.map((importLog) => {
            // For now, supporting modals only for user and degree requirement imports
            const canTriggerModal =
              (activeTabRoute === "user-data" || activeTabRoute === "degree-requirements") &&
              (importLog.status === "warning" || importLog.status === "failure");

            return (
              <Dialog.Trigger key={importLog._id} asChild disabled={!canTriggerModal}>
                <button
                  className={`flex items-center justify-between rounded-lg border p-2 transition-colors hover:bg-gray-100 ${canTriggerModal && "cursor-pointer"}`}
                  onClick={canTriggerModal ? () => setSelectedImportLog(importLog) : null}
                >
                  <div className="flex flex-col items-start gap-0.5">
                    <div className="text-[10px] text-[#6B000D]">
                      {formatDate(importLog.createdAt)}
                    </div>
                    {["user-data", "degree-requirements"].includes(activeTabRoute) ? (
                      <div className="text-sm">{importLog.fileName}</div>
                    ) : activeTabRoute === "academic-calendar" ? (
                      <div className="text-sm">
                        {importLog.version.semester} {importLog.version.year}
                      </div>
                    ) : (
                      // Not sure what to put here for course catalog info yet
                      <div className="text-sm">PLACEHOLDER TEXT</div>
                    )}
                  </div>
                  {importLog.status === "success" && (
                    <IoIosCheckmarkCircle className="text-3xl text-green-500" />
                  )}
                  {importLog.status === "warning" && (
                    <PiWarningFill className="text-3xl text-yellow-500" />
                  )}
                  {importLog.status === "failure" && (
                    <PiWarningFill className="text-3xl text-red-700" />
                  )}
                </button>
              </Dialog.Trigger>
            );
          })}
        </div>
      </div>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50" />
        {activeTabRoute === "user-data" && <UserImportModal importLog={selectedImportLog} />}
        {activeTabRoute === "degree-requirements" && (
          <DegreeAdmissionReqModal importLog={selectedImportLog} />
        )}
      </Dialog.Portal>
    </Dialog.Root>
  );
}
