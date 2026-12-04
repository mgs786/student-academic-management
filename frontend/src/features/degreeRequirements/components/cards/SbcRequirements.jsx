import { Fragment } from "react";
import RequirementCard from "../RequirementCard";
import StatusIcon from "../StatusIcon";
import Bold from "../Bold";
import { getSbcFullName } from "../../utils/getSbcFullName";

export default function SbcRequirements({ generalRequirements }) {
  return (
    <RequirementCard>
      <div className="mb-6 flex items-center gap-3">
        <h2 className="text-xl font-bold">Stony Brook Curriculum Requirements</h2>
        <div
          className={`border px-2.5 py-0.5 text-xs ${
            generalRequirements.sbcRequirements.status === "unsatisfied"
              ? "text-red-700"
              : generalRequirements.sbcRequirements.status === "pending"
                ? "text-blue-500"
                : "text-green-700"
          }`}
        >
          {generalRequirements.sbcRequirements.status.toUpperCase()}
        </div>
      </div>
      <div className="grid grid-cols-[2.5fr_1.2fr_1.75fr_0.6fr_0.6fr_0.8fr] text-sm">
        <h3 className="px-4 py-3.5 font-bold"></h3>
        <h3 className="px-4 py-3.5 font-bold">Course</h3>
        <h3 className="px-4 py-3.5 font-bold">Title</h3>
        <h3 className="px-4 py-3.5 font-bold">Grade</h3>
        <h3 className="px-4 py-3.5 font-bold">Credits</h3>
        <h3 className="px-4 py-3.5 font-bold">Term</h3>

        {generalRequirements.sbcRequirements.requirements.map((requirement) => {
          if (requirement.type === "sbc") {
            return <SbcRequirement key={requirement.sbc} requirement={requirement} />;
          }

          if (requirement.type === "sbcPlusSet") {
            const satisfiedAndInProgressRequirements = [
              ...requirement.satisfiedRequirements,
              ...requirement.inProgressRequirements,
            ];

            return (
              <Fragment key={"sbcPlusSet"}>
                <div
                  className={`flex gap-4 border-t border-gray-400 px-4 py-3.5 ${
                    requirement.status !== "unsatisfied" ? "col-span-6" : ""
                  }`}
                >
                  <StatusIcon className="mt-0.5 shrink-0 text-base" status={requirement.status} />
                  <h3>{`Pursue Deeper Understanding: Complete 3 of 4 Categories`}</h3>
                </div>
                {requirement.status === "unsatisfied" && (
                  <>
                    <div className="border-t border-gray-400 px-4 py-3.5 font-bold">
                      Still Needed:
                    </div>
                    <div className="col-span-4 border-t border-gray-400 px-4 py-3.5">
                      Choose From <Bold>{3 - satisfiedAndInProgressRequirements.length}</Bold> of
                      the Following:
                    </div>
                  </>
                )}
                {requirement.status === "satisfied" || requirement.status === "pending"
                  ? satisfiedAndInProgressRequirements.map((sbcPlusRequirement) => (
                      <SbcRequirement
                        key={sbcPlusRequirement.sbc}
                        requirement={sbcPlusRequirement}
                      />
                    ))
                  : requirement.sbcPlusRequirements.map((sbcPlusRequirement) => (
                      <SbcRequirement
                        key={sbcPlusRequirement.sbc}
                        requirement={sbcPlusRequirement}
                      />
                    ))}
              </Fragment>
            );
          }
        })}
        <div className="col-span-6 border-t border-gray-400"></div>
      </div>
    </RequirementCard>
  );
}

/**
 * A React component displaying the status of the specified SBC/SBC+ requirement.
 *
 * @param {{requirement: any}}
 */
function SbcRequirement({ requirement }) {
  const satisfiedAndInProgressClasses = [
    ...requirement.satisfiedClasses,
    ...requirement.inProgressClasses,
  ];

  return (
    <>
      <div
        className={`flex gap-4 border-t border-gray-400 ${
          requirement.type === "sbc" ? "px-4" : "pr-4 pl-11"
        } py-3.5 ${
          // May be necessary to span SBC header cell to the next row
          satisfiedAndInProgressClasses.length === 2 ||
          (satisfiedAndInProgressClasses.length === 1 && requirement.status === "unsatisfied")
            ? "row-span-2"
            : ""
        }`}
      >
        <StatusIcon className="mt-0.5 shrink-0 text-base" status={requirement.status} />
        <h3>{`${requirement.sbc}: ${getSbcFullName(requirement.sbc)}`}</h3>
      </div>
      {satisfiedAndInProgressClasses.map((cls) => (
        <Fragment key={cls._id}>
          <div className="border-t border-gray-400 px-4 py-3.5">
            <div>{`${cls.course.subject} ${cls.course.courseNum}`}</div>
            {cls.type === "transferCourse" ? (
              <div className="text-xs text-gray-600">
                ({cls.universityClass} @ {cls.university})
              </div>
            ) : null}
          </div>
          <div className="border-t border-gray-400 px-4 py-3.5">{cls.course.title}</div>
          <div className="border-t border-gray-400 px-4 py-3.5">{cls.grade}</div>
          <div className="border-t border-gray-400 px-4 py-3.5">
            {cls.grade ? `${cls.credits}` : `(${cls.credits})`}
          </div>
          <div className="border-t border-gray-400 px-4 py-3.5">
            {cls.type === "sbuClass" ? `${cls.term.semester} ${cls.term.year}` : ""}
          </div>
        </Fragment>
      ))}
      {requirement.status === "unsatisfied" && (
        <>
          <div className="border-t border-gray-400 px-4 py-3.5 font-bold">
            {requirement.type === "sbc" ? "Still Needed:" : null}
          </div>
          <div
            className={`col-span-4 border-t border-gray-400 py-3.5 ${
              requirement.type === "sbc" ? "px-4" : "pr-4 pl-9"
            }`}
          >
            {satisfiedAndInProgressClasses.length === 1 ? (
              <>
                <Bold>1</Bold> Class in <Bold>{requirement.sbc}</Bold> or <Bold>1</Bold> Class That
                Partially Fulfills <Bold>{requirement.sbc}</Bold>
              </>
            ) : (
              <>
                <Bold>1</Bold> Class in <Bold>{requirement.sbc}</Bold> or <Bold>2</Bold> Classes
                That Partially Fulfill <Bold>{requirement.sbc}</Bold>
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}
