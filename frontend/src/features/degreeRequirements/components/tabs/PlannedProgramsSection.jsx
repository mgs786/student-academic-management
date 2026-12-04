import PlannedProgramsHeader from "../headers/PlannedProgramsHeader";
import SecondaryHeader from "../headers/SecondaryHeader";
import ProgramRequirements from "../cards/ProgramRequirements";
import RequirementCard from "../RequirementCard";
import { useState } from "react";

export default function PlannedProgramsDegreeRequirementsSection({
  plannedMajors,
  plannedMinors,
  majorDegreeRequirements,
  minorDegreeRequirements,
  majorAdmissionRequirements,
  minorAdmissionRequirements,
}) {
  const [view, setView] = useState("degreeReq");

  return (
    <div className="ml-1 flex grow flex-col gap-5 overflow-y-auto py-6">
      <PlannedProgramsHeader plannedMajors={plannedMajors} plannedMinors={plannedMinors} />

      <SecondaryHeader view={view} setView={setView} sectionType={"planned"} />

      {majorDegreeRequirements.length + minorDegreeRequirements.length > 0 ? (
        <>
          {view === "degreeReq" &&
            [...majorDegreeRequirements, ...minorDegreeRequirements].map((degreeRequirements) => (
              <RequirementCard key={degreeRequirements._id}>
                <ProgramRequirements programRequirements={degreeRequirements} />
              </RequirementCard>
            ))}
          {view === "admissionReq" &&
            [...majorAdmissionRequirements, ...minorAdmissionRequirements].map(
              (admissionRequirements) => (
                <RequirementCard key={admissionRequirements._id}>
                  <ProgramRequirements programRequirements={admissionRequirements} />
                </RequirementCard>
              ),
            )}
        </>
      ) : (
        <div className="flex grow items-center justify-center text-sm italic">
          Add planned majors or minors to view requirements.
        </div>
      )}
    </div>
  );
}
