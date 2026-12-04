import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";

import { MdOutlineCancel } from "react-icons/md";
import { RiErrorWarningLine } from "react-icons/ri";

import Dropzone from "../components/Dropzone";
import ImportIcon from "../assets/IimportIcon";
import Tab from "../../../components/Tab";
import TermDropdown from "../components/TermDropdown";
import SubjectDropdown from "../components/SubjectDropdown";
import ImportHistory from "../components/ImportHistory";

import { uploadFile } from "../api/uploadFile";
import { scrapeCourseCatalog } from "../api/scrapeCourseCatalog";

export default function ImportPage() {
  const { tab } = useParams();

  const activeTabRoute = tab || "user-data";
  const activeTab = activeTabRoute
    .split("-")
    .map((word) => word.toUpperCase())
    .join(" ");

  const [termError, setTermError] = useState("");
  const [noFileError, setNoFileError] = useState("");

  const queryClient = useQueryClient();

  // mutations
  const scrapeCourseCatalogMutation = useMutation({
    mutationFn: scrapeCourseCatalog,
    onSuccess: (data) => {
      console.log("Upload successful:", data);
    },
    onError: (error) => {
      console.error("Upload error:", error);
    },
  });

  const importUserDataMutation = useMutation({
    mutationFn: uploadFile,
    onSuccess: (data) => {
      console.log("Upload successful:", data);
      handleTabDataChange({ file: null });
    },
    onError: (error) => {
      console.error("Upload error:", error);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["importLogs", "user"] });
    },
  });

  const importClassScheduleMutation = useMutation({
    mutationFn: uploadFile,
    onSuccess: (data) => {
      console.log("Upload successful:", data);
      handleTabDataChange({ file: null });
    },
    onError: (error) => {
      console.error("Upload error:", error);
    },
  });

  const importDegreeRequirementsMutation = useMutation({
    mutationFn: uploadFile,
    onSuccess: (data) => {
      console.log("Upload successful:", data);
      handleTabDataChange({ file: null });
    },
    onError: (error) => {
      console.error("Upload error:", error);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["importLogs", "degreeAdmissionRequirements"] });
    },
  });

  const importAcademicCalendarMutation = useMutation({
    mutationFn: uploadFile,
    onSuccess: (data) => {
      console.log("Upload successful:", data);
      handleTabDataChange({ file: null });
    },
    onError: (error) => {
      console.error("Upload error:", error);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["importLogs", "academicCalendar"] });
    },
  });

  const mutations = {
    "user-data": importUserDataMutation,
    "course-catalog": scrapeCourseCatalogMutation,
    "class-schedule": importClassScheduleMutation,
    "degree-requirements": importDegreeRequirementsMutation,
    "academic-calendar": importAcademicCalendarMutation,
  };

  // state per tab
  const [tabData, setTabData] = useState({
    "user-data": { file: null, term: "", subjects: [] },
    "course-catalog": { file: null, term: "", subjects: [] },
    "class-schedule": { file: null, term: "", subjects: [] },
    "degree-requirements": { file: null, term: "", subjects: [] },
    "academic-calendar": { file: null, term: "", subjects: [] },
  });

  function handleImport() {
    setTermError("");
    setNoFileError("");

    if (activeTab === "COURSE CATALOG" && !tabData[activeTabRoute].term) {
      setTermError("Please select a term.");
      return;
    } else if (activeTab !== "COURSE CATALOG" && !tabData[activeTabRoute].file) {
      setNoFileError("Please upload a file.");
      return;
    }

    if (activeTab === "COURSE CATALOG") {
      toast.promise(
        scrapeCourseCatalogMutation.mutateAsync({
          term: tabData[activeTabRoute].term?.value,
          subjects: tabData[activeTabRoute].subjects?.map((s) => s.value) || [],
        }),
        {
          loading: "Scraping course catalog...",
          success: "Successfully imported course catalog!",
          error: (err) => err.message || "Failed to scrape course catalog",
        },
      );
    } else {
      toast.promise(
        mutations[activeTabRoute].mutateAsync({
          file: tabData[activeTabRoute].file,
          activeTab,
          subjects: tabData[activeTabRoute].subjects?.map((s) => s.value) || [],
        }),
        {
          loading: `Importing ${activeTabRoute.split("-").join(" ")}...`,
          success: `Successfully imported ${activeTabRoute.split("-").join(" ")}`,
          error: (err) => err.message || `Failed to import ${activeTabRoute.split("-").join(" ")}`,
        },
      );
    }
  }

  const handleTabDataChange = (newData) => {
    setTabData((prevData) => ({
      ...prevData,
      [activeTabRoute]: { ...prevData[activeTabRoute], ...newData },
    }));
  };
  const removeFile = () => handleTabDataChange({ file: null });

  // resets errors when tab changes
  useEffect(() => {
    setTermError("");
    setNoFileError("");
  }, [activeTabRoute]);

  return (
    <div className="flex w-full flex-col overflow-y-auto pr-8 pl-15">
      <div className="mt-10 mb-6 flex border-b text-[12px]">
        <Tab route="/import/user-data" activeTab={activeTab}>
          USER DATA
        </Tab>
        <Tab route="/import/course-catalog" activeTab={activeTab}>
          COURSE CATALOG
        </Tab>
        <Tab route="/import/class-schedule" activeTab={activeTab}>
          CLASS SCHEDULE
        </Tab>
        <Tab route="/import/degree-requirements" activeTab={activeTab}>
          DEGREE REQUIREMENTS
        </Tab>
        <Tab route="/import/academic-calendar" activeTab={activeTab}>
          ACADEMIC CALENDAR
        </Tab>
      </div>

      <div className="flex justify-between">
        <div className="w-[60%]">
          {activeTab === "CLASS SCHEDULE" && (
            <SubjectDropdown
              value={tabData[activeTabRoute].subjects}
              onChange={(subjects) => handleTabDataChange({ subjects })}
            />
          )}
          {activeTab === "COURSE CATALOG" ? (
            <>
              <TermDropdown
                value={tabData[activeTabRoute].term}
                onChange={(term) => handleTabDataChange({ term })}
              />
              {termError && (
                <div className="mt-[-14px] mb-4 flex items-center text-[12px] text-[#6B000d]">
                  <RiErrorWarningLine className="mr-1" />
                  {termError}
                </div>
              )}

              <SubjectDropdown
                value={tabData[activeTabRoute].subjects}
                onChange={(subjects) => handleTabDataChange({ subjects })}
              />
            </>
          ) : (
            <>
              <Dropzone setFile={(file) => handleTabDataChange({ file })} activeTab={activeTab} />

              {noFileError && (
                <div className="mt-1 mb-4 flex items-center text-[12px] text-[#6B000d]">
                  <RiErrorWarningLine className="mr-1" />
                  {noFileError}
                </div>
              )}

              {tabData[activeTabRoute].file && (
                <div className="mt-4 flex w-full items-center justify-between rounded-xl border p-4">
                  <p>{tabData[activeTabRoute].file.name}</p>
                  <button onClick={removeFile}>
                    <MdOutlineCancel className="h-5 w-5 cursor-pointer" />
                  </button>
                </div>
              )}
            </>
          )}
          <button
            className="mt-4 flex w-[125px] cursor-pointer items-center justify-center space-x-2 rounded-md bg-[#6b000d] py-1"
            onClick={handleImport}
            disabled={mutations[activeTabRoute].isPending}
          >
            <ImportIcon />
            <h3 className="text-[13.5px] text-white">IMPORT</h3>
          </button>
        </div>

        {["user-data", "degree-requirements", "academic-calendar"].includes(activeTabRoute) && (
          <ImportHistory activeTabRoute={activeTabRoute} />
        )}
      </div>
    </div>
  );
}
