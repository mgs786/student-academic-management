import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import { useState } from "react";
import { IoMdClose } from "react-icons/io";
import { PiWarningFill } from "react-icons/pi";

export default function UserImportModal({ importLog }) {
  const { userImportErrors, classScheduleErrors, transferCourseErrors } = importLog;
  const [activeTab, setActiveTab] = useState("users");

  return (
    <Dialog.Content className="fixed top-1/2 left-1/2 flex h-[85vh] w-[35%] min-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl bg-white p-5 shadow-lg">
      <Dialog.Close asChild>
        <IoMdClose className="absolute top-3 right-3 cursor-pointer rounded-full p-1 text-3xl hover:bg-gray-200" />
      </Dialog.Close>
      <Dialog.Title className="mb-3 flex items-center gap-1.5">
        <div className="text-lg font-semibold">IMPORT ERRORS</div>
        {importLog.status === "warning" && <PiWarningFill className="text-2xl text-yellow-500" />}
        {importLog.status === "failure" && <PiWarningFill className="text-2xl text-red-700" />}
      </Dialog.Title>
      {importLog.status === "failure" && (
        <div className="mb-3">
          <span className="text-red-700">WARNING</span>: Our servers encountered an unexpected error
          occurred while importing user data. Not all users in the file may have been processed.
        </div>
      )}
      <Tabs.Root
        value={activeTab}
        onValueChange={setActiveTab}
        className="flex grow flex-col overflow-y-auto"
      >
        <Tabs.List className="flex border-b">
          <Tabs.Trigger
            value="users"
            className="cursor-pointer rounded-t-lg px-4 py-1 text-sm data-[state=active]:bg-gray-200"
          >
            USERS
          </Tabs.Trigger>
          <Tabs.Trigger
            value="class-schedule"
            className="cursor-pointer rounded-t-lg px-4 py-1 text-sm data-[state=active]:bg-gray-200"
          >
            CLASS SCHEDULE
          </Tabs.Trigger>
          <Tabs.Trigger
            value="transfer-courses"
            className="cursor-pointer rounded-t-lg px-4 py-1 text-sm data-[state=active]:bg-gray-200"
          >
            TRANSFER COURSES
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="users" className="flex grow flex-col overflow-y-auto">
          <div className="my-3 flex flex-col gap-1 text-sm">
            <div>
              <span className="text-[#C0610D]">DUPLICATE</span>: The user has a duplicate SBU_ID or
              email (or name if the user is also an instructor).
            </div>
            <div>
              <span className="text-[#6B000D]">UNKNOWN</span>: There was an unexpected error in
              importing the user.
            </div>
          </div>
          <div className="grid grid-cols-[0.5fr_1fr] border-b px-4 pb-1 text-xs">
            <div>ERROR</div>
            <div>USER</div>
          </div>
          <div
            className={`grow overflow-y-auto pr-3 ${userImportErrors.length === 0 ? "flex items-center" : ""}`}
          >
            {userImportErrors.length === 0 ? (
              <div className="grow text-center text-sm text-gray-700">No logs to display.</div>
            ) : (
              <>
                {userImportErrors.map((error) => (
                  <div
                    key={error._id}
                    className="my-1.5 grid grid-cols-[0.5fr_1fr] items-center rounded-lg border px-4 py-2 text-xs"
                  >
                    <div
                      className={`${error.errorType === "duplicate" ? "text-[#C0610D]" : "text-[#6B000D]"}`}
                    >
                      {error.errorType.toUpperCase()}
                    </div>
                    <div className="flex flex-col">
                      <div className="text-[10px] text-[#6B000D]">
                        {error.user.role === "student" && "STUDENT"}
                        {error.user.role === "instructor" && "INSTRUCTOR"}
                        {error.user.role === "academic_advisor" && "ACADEMIC ADVISOR"}
                        {error.user.role === "registrar" && "REGISTRAR"}
                      </div>
                      <div>
                        {error.user.name.first} {error.user.name.last}
                      </div>
                      <div>{error.user.email}</div>
                      <div>{error.user.sbuId}</div>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </Tabs.Content>
        <Tabs.Content value="class-schedule" className="flex grow flex-col overflow-y-auto">
          <div className="mt-3 grid grid-cols-[1fr_1.7fr] border-b px-4 pb-1 text-xs">
            <div>STUDENT</div>
            <div>UNKNOWN CLASSES</div>
          </div>
          <div
            className={`grow overflow-y-auto pr-3 ${classScheduleErrors.length === 0 ? "flex items-center" : ""}`}
          >
            {classScheduleErrors.length === 0 ? (
              <div className="grow text-center text-sm text-gray-700">No logs to display.</div>
            ) : (
              <>
                {classScheduleErrors.map((error) => (
                  <div
                    key={error._id}
                    className="my-1.5 grid grid-cols-[1fr_1.7fr] rounded-lg border px-4 py-2 text-xs"
                  >
                    <div className="flex flex-col">
                      <div>
                        {error.user.name.first} {error.user.name.last}
                      </div>
                      <div>{error.user.email}</div>
                      <div>{error.user.sbuId}</div>
                    </div>
                    <div className="flex flex-col gap-1">
                      {error.unknownClasses.map((unknownClass) => (
                        <div key={unknownClass._id}>{unknownClass.classStr}</div>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </Tabs.Content>
        <Tabs.Content value="transfer-courses" className="flex grow flex-col overflow-y-auto">
          <div className="my-3 flex flex-col gap-1 text-sm">
            <div>
              <span className="font-bold">credits:</span> Must be an integer.
            </div>
            <div>
              <span className="font-bold">course_num:</span> Must be an integer.
            </div>
            <div>
              <span className="font-bold">grade:</span> Must be a letter grade.
            </div>
          </div>
          <div className="grid grid-cols-[1fr_1.7fr] border-b px-4 pb-1 text-xs">
            <div>STUDENT</div>
            <div>INVALID TRANSFER COURSES</div>
          </div>
          <div
            className={`grow overflow-y-auto pr-3 ${transferCourseErrors.length === 0 ? "flex items-center" : ""}`}
          >
            {transferCourseErrors.length === 0 ? (
              <div className="grow text-center text-sm text-gray-700">No logs to display.</div>
            ) : (
              <>
                {transferCourseErrors.map((error) => (
                  <div
                    key={error._id}
                    className="my-1.5 grid grid-cols-[1fr_1.7fr] rounded-lg border px-4 py-2 text-xs"
                  >
                    <div className="flex flex-col">
                      <div>
                        {error.user.name.first} {error.user.name.last}
                      </div>
                      <div>{error.user.email}</div>
                      <div>{error.user.sbuId}</div>
                    </div>
                    <div className="flex flex-col gap-1">
                      {error.invalidTransferCourses.map((transferCourse) => (
                        <div key={transferCourse._id}>{transferCourse.transferCourseStr}</div>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </Dialog.Content>
  );
}
