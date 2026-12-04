import { useContext, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getUserSearchCriteria } from "../api/getUserSearchCriteria";

import Tab from "../../../components/Tab";
import UserSearchSection from "./UserSearchSection";
import { AuthContext } from "../../../contexts/AuthContext";

export default function UsersPage() {
  const { authUser } = useContext(AuthContext);

  const { role } = useParams();

  const activeTabRoute = role || "students";
  const activeTab = activeTabRoute.toUpperCase();

  // Page number state per tab
  const [tabPages, setTabPages] = useState({
    students: 1,
    instructors: 1,
    "academic-advisors": 1,
    registrars: 1,
  });

  const handlePageChange = (newPage) => {
    setTabPages((prev) => ({
      ...prev,
      [activeTabRoute]: newPage,
    }));
  };

  // Tracks the non-active filter state per tab
  const [tabFilters, setTabFilters] = useState({
    students: {
      sbuId: "",
      firstName: "",
      lastName: "",
      college: null,
      aoi: null,
      major: null,
      minor: null,
      actualGraduationTerm: null,
    },
    instructors: { sbuId: "", firstName: "", lastName: "" },
    "academic-advisors": {
      sbuId: "",
      firstName: "",
      lastName: "",
      level: null,
      college: null,
      dept: null,
    },
    registrars: { sbuId: "", firstName: "", lastName: "" },
  });

  const handleTabFiltersChange = (newData) => {
    setTabFilters((prevData) => ({
      ...prevData,
      [activeTabRoute]: { ...prevData[activeTabRoute], ...newData },
    }));
  };

  // Tracks the filters set on the last search attempt
  const [activeTabFilters, setActiveTabFilters] = useState(
    () => JSON.parse(JSON.stringify(tabFilters)), // Lazy initialization
  );

  const handleActiveTabFiltersChange = (newData) => {
    setActiveTabFilters((prevData) => ({
      ...prevData,
      [activeTabRoute]: { ...newData },
    }));
  };

  const { data: studentSearchCriteria, isLoading: loadingStudentSearchCriteria } = useQuery({
    queryKey: ["userSearchCriteria", "students"],
    queryFn: () => getUserSearchCriteria("students"),
    enabled: role === "students",
  });

  const { data: advisorSearchCriteria, isLoading: loadingAdvisorSearchCriteria } = useQuery({
    queryKey: ["userSearchCriteria", "academic-advisors"],
    queryFn: () => getUserSearchCriteria("academic-advisors"),
    enabled: role === "academic-advisors",
  });

  if (loadingStudentSearchCriteria || loadingAdvisorSearchCriteria) {
    return <div>Loading...</div>;
  }

  const roleFilterConfigs = {
    students: [
      { name: "sbuId", label: "SBU ID", type: "input" },
      { name: "firstName", label: "FIRST NAME", type: "input" },
      { name: "lastName", label: "LAST NAME", type: "input" },
      {
        name: "college",
        label: "COLLEGE",
        type: "select",
        options:
          studentSearchCriteria?.collegeAcronyms?.map((college) => ({
            value: college,
            label: college,
          })) ?? [],
        placeholder: "Select college...",
      },
      {
        name: "aoi",
        label: "AOI",
        type: "select",
        options:
          studentSearchCriteria?.areaOfInterests?.map((aoi) => ({
            value: aoi,
            label: aoi,
          })) ?? [],
        placeholder: "Select AOI...",
      },
      {
        name: "major",
        label: "MAJOR",
        type: "select",
        options:
          studentSearchCriteria?.majors?.map((major) => ({
            value: major,
            label: major,
          })) ?? [],
        placeholder: "Select major...",
      },
      {
        name: "minor",
        label: "MINOR",
        type: "select",
        options:
          studentSearchCriteria?.minors?.map((minor) => ({
            value: minor,
            label: minor,
          })) ?? [],
        placeholder: "Select minor...",
      },
      {
        name: "actualGraduationTerm",
        label: "GRAD TERM",
        type: "select",
        options:
          studentSearchCriteria?.actualGraduationTerms?.map((gradTerm) => ({
            value: gradTerm,
            label: `${gradTerm.semester} ${gradTerm.year}`,
          })) ?? [],
        placeholder: "Select term...",
      },
    ],
    instructors: [
      { name: "sbuId", label: "SBU ID", type: "input" },
      { name: "firstName", label: "FIRST NAME", type: "input" },
      { name: "lastName", label: "LAST NAME", type: "input" },
    ],
    "academic-advisors": [
      { name: "sbuId", label: "SBU ID", type: "input" },
      { name: "firstName", label: "FIRST NAME", type: "input" },
      { name: "lastName", label: "LAST NAME", type: "input" },
      {
        name: "level",
        label: "LEVEL",
        type: "select",
        options: ["University", "Department", "College"].map((level) => ({
          value: level.toLowerCase(),
          label: level,
        })),
        placeholder: "Select level...",
      },
      {
        name: "college",
        label: "COLLEGE",
        type: "select",
        options:
          advisorSearchCriteria?.collegeAcronyms?.map((college) => ({
            value: college,
            label: college,
          })) ?? [],
        placeholder: "Select college...",
      },
      {
        name: "dept",
        label: "DEPT",
        type: "select",
        options:
          advisorSearchCriteria?.departments?.map((dept) => ({
            value: dept,
            label: dept,
          })) ?? [],
        placeholder: "Select dept...",
      },
    ],
    registrars: [
      { name: "sbuId", label: "SBU ID", type: "input" },
      { name: "firstName", label: "FIRST NAME", type: "input" },
      { name: "lastName", label: "LAST NAME", type: "input" },
    ],
  };

  // Filter configuration for the designated role
  const currentFilterConfig = roleFilterConfigs[activeTabRoute] || roleFilterConfigs.students;

  return (
    <div className="flex w-full flex-col overflow-y-auto pt-10 pr-8 pb-5 pl-15">
      <div className="mb-3 flex border-b text-xs">
        {authUser.role === "registrar" && (
          <>
            <Tab route="/search/users/students" activeTab={activeTab}>
              STUDENTS
            </Tab>
            <Tab route="/search/users/instructors" activeTab={activeTab}>
              INSTRUCTORS
            </Tab>
            <Tab
              route="/search/users/academic-advisors"
              activeTab={activeTab === "ACADEMIC-ADVISORS" ? "ADVISORS" : activeTab}
            >
              ADVISORS
            </Tab>
            <Tab route="/search/users/registrars" activeTab={activeTab}>
              REGISTRARS
            </Tab>
          </>
        )}

        {authUser.role === "academic_advisor" && <div className="text-[15px]">STUDENT SEARCH</div>}
      </div>

      <UserSearchSection
        role={activeTabRoute}
        filterConfigs={currentFilterConfig}
        filters={tabFilters[activeTabRoute]}
        onFilterChange={handleTabFiltersChange}
        activeFilters={activeTabFilters[activeTabRoute]}
        onActiveFiltersChange={handleActiveTabFiltersChange}
        page={tabPages[activeTabRoute]}
        onPageChange={handlePageChange}
      />
    </div>
  );
}
