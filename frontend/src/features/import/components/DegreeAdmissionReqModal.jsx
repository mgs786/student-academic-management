import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import { useState } from "react";
import { IoMdClose } from "react-icons/io";
import { PiWarningFill } from "react-icons/pi";

export default function DegreeAdmissionReqModal({ importLog }) {
  const { degreeReqImportErrors, admissionReqImportErrors } = importLog;
  const [activeTab, setActiveTab] = useState("degree-requirements");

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
            value="degree-requirements"
            className="cursor-pointer rounded-t-lg px-4 py-1 text-sm data-[state=active]:bg-gray-200"
          >
            DEGREE
          </Tabs.Trigger>
          <Tabs.Trigger
            value="admission-requirements"
            className="cursor-pointer rounded-t-lg px-4 py-1 text-sm data-[state=active]:bg-gray-200"
          >
            ADMISSION
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="degree-requirements" className="flex grow flex-col overflow-y-auto">
          <div className="my-3 flex flex-col gap-1 text-sm">
            <div>
              <span className="text-[#C0610D]">DUPLICATE</span>: A version of the degree
              requirements already exists.
            </div>
            <div>
              <span className="text-[#6B000D]">UNKNOWN</span>: There was an unexpected error in
              importing the degree requirements.
            </div>
          </div>
          <div className="grid grid-cols-[0.5fr_1fr] border-b px-4 pb-1 text-xs">
            <div>ERROR</div>
            <div>PROGRAM</div>
          </div>
          <div
            className={`grow overflow-y-auto pr-3 ${degreeReqImportErrors.length === 0 ? "flex items-center" : ""}`}
          >
            {degreeReqImportErrors.length === 0 ? (
              <div className="grow text-center text-sm text-gray-700">No logs to display.</div>
            ) : (
              <>
                {degreeReqImportErrors.map((error) => (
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
                        {error.programType.toUpperCase()}
                      </div>
                      {error.programType === "major" ? (
                        <div>
                          {error.major} ({error.degree})
                        </div>
                      ) : (
                        <div>{error.minor}</div>
                      )}
                      <div>
                        Version: {error.version.semester} {error.version.year}
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </Tabs.Content>
        <Tabs.Content value="admission-requirements" className="flex grow flex-col overflow-y-auto">
          <div className="my-3 flex flex-col gap-1 text-sm">
            <div>
              <span className="text-[#C0610D]">DUPLICATE</span>: A version of the admission
              requirements already exists.
            </div>
            <div>
              <span className="text-[#6B000D]">UNKNOWN</span>: There was an unexpected error in
              importing the admission requirements.
            </div>
          </div>
          <div className="grid grid-cols-[0.5fr_1fr] border-b px-4 pb-1 text-xs">
            <div>ERROR</div>
            <div>PROGRAM</div>
          </div>
          <div
            className={`grow overflow-y-auto pr-3 ${admissionReqImportErrors.length === 0 ? "flex items-center" : ""}`}
          >
            {admissionReqImportErrors.length === 0 ? (
              <div className="grow text-center text-sm text-gray-700">No logs to display.</div>
            ) : (
              <>
                {admissionReqImportErrors.map((error) => (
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
                        {error.programType.toUpperCase()}
                      </div>
                      {error.programType === "major" ? (
                        <div>
                          {error.major} ({error.degree})
                        </div>
                      ) : (
                        <div>{error.minor}</div>
                      )}
                      <div>
                        Version: {error.version.semester} {error.version.year}
                      </div>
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
