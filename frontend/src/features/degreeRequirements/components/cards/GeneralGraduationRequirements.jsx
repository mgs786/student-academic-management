import RequirementCard from "../RequirementCard";
import StatusIcon from "../StatusIcon";

export default function GeneralGraduationRequirements({
  generalRequirements,
  programRequirements,
}) {
  const statusReqList = [
    generalRequirements.gpaRequirement.status,
    generalRequirements.creditRequirement.status,
    generalRequirements.upperDivisionCreditRequirement.status,
    generalRequirements.sbcRequirements.status,
    ...programRequirements.map((programRequirement) => programRequirement.status),
  ];

  const numSatisfiedReqs = statusReqList.filter((status) => status === "satisfied").length;
  const numInProgressReqs = statusReqList.filter((status) => status === "pending").length;

  let overallStatus; // Overall status of general requirements
  if (numSatisfiedReqs === statusReqList.length) {
    overallStatus = "satisfied";
  } else if (numSatisfiedReqs + numInProgressReqs === statusReqList.length) {
    overallStatus = "pending";
  } else {
    overallStatus = "unsatisfied";
  }

  return (
    <RequirementCard>
      <div className="mb-9 flex items-center gap-3">
        <h2 className="text-xl font-bold">General Graduation Requirements</h2>
        <div
          className={`border px-2.5 py-0.5 text-xs ${
            overallStatus === "unsatisfied"
              ? "text-red-700"
              : overallStatus === "pending"
                ? "text-blue-500"
                : "text-green-700"
          }`}
        >
          {generalRequirements.sbcRequirements.status.toUpperCase()}
        </div>
      </div>
      <div className="flex gap-2 border-t border-gray-400 px-5 py-3.5">
        <StatusIcon
          className="mt-0.5 shrink-0 text-base"
          status={generalRequirements.gpaRequirement.status}
        />
        <div className="grow">
          <div className="text-sm">Minimum GPA Requirement</div>
          <div className="grid grid-cols-[0.175fr_0.175fr] text-xs text-gray-600">
            <div>{`GPA Required: ${generalRequirements.gpaRequirement.minGpa.toFixed(2)}`}</div>
            <div>{`Current GPA: ${generalRequirements.gpaRequirement.cumGpa.toFixed(2)}`}</div>
          </div>
        </div>
      </div>
      <div className="flex gap-2 border-t border-gray-400 px-5 py-3.5">
        <StatusIcon
          className="mt-0.5 shrink-0 text-base"
          status={generalRequirements.creditRequirement.status}
        />
        <div className="grow">
          <div className="text-sm">Minimum Credit Requirement</div>
          <div className="grid grid-cols-[0.175fr_0.175fr] text-xs text-gray-600">
            <div>{`Credits Required: ${generalRequirements.creditRequirement.minCredits}`}</div>
            <div>{`Credits Applied: ${generalRequirements.creditRequirement.cumCredits}`}</div>
          </div>
        </div>
      </div>
      <div className="flex gap-2 border-t border-gray-400 px-5 py-3.5">
        <StatusIcon
          className="mt-0.5 shrink-0 text-base"
          status={generalRequirements.upperDivisionCreditRequirement.status}
        />
        <div className="grow">
          <div className="text-sm">Upper Division Credit Requirement</div>
          <div className="grid grid-cols-[0.175fr_0.175fr] text-xs text-gray-600">
            <div>{`Credits Required: ${generalRequirements.upperDivisionCreditRequirement.minUpperDivisionCredits}`}</div>
            <div>{`Credits Applied: ${generalRequirements.upperDivisionCreditRequirement.upperDivisionCredits}`}</div>
          </div>
        </div>
      </div>
      <div className="flex gap-2 border-t border-gray-400 px-5 py-3.5">
        <StatusIcon
          className="mt-0.5 shrink-0 text-base"
          status={generalRequirements.sbcRequirements.status}
        />
        <div className="grow text-sm">Stony Brook Curriculum Requirements</div>
      </div>
      {programRequirements.map((programRequirement) => (
        <div
          key={programRequirement._id}
          className="flex gap-2 border-t border-gray-400 px-5 py-3.5"
        >
          <StatusIcon className="mt-0.5 shrink-0 text-base" status={programRequirement.status} />
          <div className="grow text-sm">
            {["majorDegreeRequirements", "unknownMajorDegreeRequirements"].includes(
              programRequirement.type,
            )
              ? `Major in ${programRequirement.major.label}`
              : `Minor in ${programRequirement.minor.label}`}
          </div>
        </div>
      ))}
      <div className="border-t border-gray-400"></div>
    </RequirementCard>
  );
}
