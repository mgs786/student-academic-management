import DeclaredProgramsHeader from "../headers/DeclaredProgramsHeader";
import SecondaryHeader from "../headers/SecondaryHeader";
import GeneralGraduationRequirements from "../cards/GeneralGraduationRequirements";
import SbcRequirements from "../cards/SbcRequirements";
import ProgramRequirements from "../cards/ProgramRequirements";
import RequirementCard from "../RequirementCard";
import { useState } from "react";

export default function DeclaredProgramsDegreeRequirementsSection({
  majors,
  minors,
  generalRequirements,
  majorDegreeRequirements,
  minorDegreeRequirements,
  majorAdmissionRequirements,
  minorAdmissionRequirements,
}) {
  const [view, setView] = useState("degreeReq");

  return (
    <div className="ml-1 flex grow flex-col gap-5 overflow-y-auto py-6">
      <DeclaredProgramsHeader majors={majors} minors={minors} />
      <SecondaryHeader view={view} setView={setView} sectionType={"declared"} />
      {view === "degreeReq" && (
        <>
          <GeneralGraduationRequirements
            generalRequirements={generalRequirements}
            programRequirements={[...majorDegreeRequirements, ...minorDegreeRequirements]}
          />
          <SbcRequirements generalRequirements={generalRequirements} />
          {[...majorDegreeRequirements, ...minorDegreeRequirements].map((degreeRequirements) => (
            <RequirementCard key={degreeRequirements._id}>
              <ProgramRequirements programRequirements={degreeRequirements} />
            </RequirementCard>
          ))}
        </>
      )}
      {view === "admissionReq" &&
        [...majorAdmissionRequirements, ...minorAdmissionRequirements].map(
          (admissionRequirements) => (
            <RequirementCard key={admissionRequirements._id}>
              <ProgramRequirements programRequirements={admissionRequirements} />
            </RequirementCard>
          ),
        )}
    </div>
  );
}
