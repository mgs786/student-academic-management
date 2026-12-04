import { useQuery } from "@tanstack/react-query";
import { useContext } from "react";
import { AuthContext } from "../../../contexts/AuthContext";
import { Navigate, useParams } from "react-router-dom";
import Tab from "../../../components/Tab";
import DeclaredProgramsSection from "../components/tabs/DeclaredProgramsSection";
import PlannedProgramsSection from "../components/tabs/PlannedProgramsSection";
import { getDegreeAdmissionRequirementsStatus } from "../api/getDegreeAdmissionRequirements";

export default function DegreeRequirementsPage() {
  const { studentId, tab } = useParams();

  console.log(studentId);

  let activeTabLabel;
  switch (tab) {
    case "declared":
      activeTabLabel = "DECLARED PROGRAMS";
      break;
    case "planned":
      activeTabLabel = "PLANNED PROGRAMS";
      break;
    default:
      activeTabLabel = null;
  }

  const { authUser } = useContext(AuthContext);

  const baseRoute =
    authUser.role === "academic_advisor" || authUser.role === "registrar"
      ? `/students/${studentId}/degree-requirements`
      : "/degree-requirements";

  const { data, isLoading, isError } = useQuery({
    queryKey: ["degreeAdmissionRequirements", studentId],
    queryFn: () =>
      getDegreeAdmissionRequirementsStatus(authUser.role === "student" ? authUser._id : studentId),
    enabled: activeTabLabel !== null,
  });

  // Ensure user inputted the correct path segment after "/degree-requirements"
  if (activeTabLabel === null) {
    return <Navigate to="/404" replace />;
  }

  console.log(data);

  return (
    <div className="flex w-full flex-col overflow-y-auto pr-8 pl-15">
      <div className="mt-10 flex border-b text-[12px]">
        <Tab route={`${baseRoute}/declared`} activeTab={activeTabLabel}>
          DECLARED PROGRAMS
        </Tab>
        <Tab route={`${baseRoute}/planned`} activeTab={activeTabLabel}>
          PLANNED PROGRAMS
        </Tab>
      </div>
      {isError ? (
        <div className="ml-1 flex flex-col gap-5 overflow-y-auto py-6 text-center">
          There was an issue retrieving your degree requirements status.
        </div>
      ) : !data || isLoading ? (
        <div className="ml-1 flex flex-col gap-5 overflow-y-auto py-6 text-center italic">
          Loading....
        </div>
      ) : (
        <>
          {tab === "declared" && (
            <DeclaredProgramsSection
              majors={data.majors}
              minors={data.minors}
              generalRequirements={data.declaredPrograms.generalRequirements}
              majorDegreeRequirements={data.declaredPrograms.majorDegreeRequirements}
              minorDegreeRequirements={data.declaredPrograms.minorDegreeRequirements}
              majorAdmissionRequirements={data.declaredPrograms.majorAdmissionRequirements}
              minorAdmissionRequirements={data.declaredPrograms.minorAdmissionRequirements}
            />
          )}
          {tab === "planned" && (
            <PlannedProgramsSection
              plannedMajors={data.plannedMajors}
              plannedMinors={data.plannedMinors}
              majorDegreeRequirements={data.plannedPrograms.majorDegreeRequirements}
              minorDegreeRequirements={data.plannedPrograms.minorDegreeRequirements}
              majorAdmissionRequirements={data.plannedPrograms.majorAdmissionRequirements}
              minorAdmissionRequirements={data.plannedPrograms.minorAdmissionRequirements}
            />
          )}
        </>
      )}
    </div>
  );
}
