import { Fragment } from "react";
import StatusIcon from "../StatusIcon";
import Bold from "../Bold";
import RequirementCard from "../RequirementCard";
import { FaCircleInfo } from "react-icons/fa6";
import * as Popover from "@radix-ui/react-popover";

/**
 * A React component displaying the status of either the specified program's degree requirements or
 * admission requirements.
 *
 * @param {{ programRequirements }}
 */
export default function ProgramRequirements({ programRequirements }) {
  return (
    <>
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold">
            {[
              "majorDegreeRequirements",
              "unknownMajorDegreeRequirements",
              "majorAdmissionRequirements",
              "unknownMajorAdmissionRequirements",
            ].includes(programRequirements.type)
              ? `Major in ${programRequirements.major.label}`
              : `Minor in ${programRequirements.minor.label}`}
          </h2>
          {[
            "majorDegreeRequirements",
            "minorDegreeRequirements",
            "majorAdmissionRequirements",
            "minorAdmissionRequirements",
          ].includes(programRequirements.type) &&
            programRequirements.requirements.length > 0 && (
              <div
                className={`border px-2.5 py-0.5 text-xs ${
                  programRequirements.status === "unsatisfied"
                    ? "text-red-700"
                    : programRequirements.status === "pending"
                      ? "text-blue-500"
                      : "text-green-700"
                }`}
              >
                {programRequirements.status.toUpperCase()}
              </div>
            )}
        </div>
        <div className="text-sm text-gray-600">
          {[
            "majorDegreeRequirements",
            "unknownMajorDegreeRequirements",
            "minorDegreeRequirements",
            "unknownMinorDegreeRequirements",
          ].includes(programRequirements.type)
            ? "Degree Requirements"
            : "Admission Requirements"}
        </div>
        {[
          "majorDegreeRequirements",
          "majorAdmissionRequirements",
          "unknownMajorDegreeRequirements",
          "minorDegreeRequirements",
          "minorAdmissionRequirements",
          "unknownMinorDegreeRequirements",
        ].includes(programRequirements.type) && (
          <div className="text-sm text-gray-600">
            Version: {programRequirements.version.semester} {programRequirements.version.year}
          </div>
        )}
      </div>
      {[
        "majorDegreeRequirements",
        "majorAdmissionRequirements",
        "minorDegreeRequirements",
        "minorAdmissionRequirements",
      ].includes(programRequirements.type) && programRequirements.requirements.length > 0 ? (
        <div className="grid grid-cols-[2.5fr_1.2fr_1.75fr_0.6fr_0.6fr_0.8fr] text-sm">
          <h3 className="px-4 py-3.5 font-bold"></h3>
          <h3 className="px-4 py-3.5 font-bold">Course</h3>
          <h3 className="px-4 py-3.5 font-bold">Title</h3>
          <h3 className="px-4 py-3.5 font-bold">Grade</h3>
          <h3 className="px-4 py-3.5 font-bold">Credits</h3>
          <h3 className="px-4 py-3.5 font-bold">Term</h3>

          {programRequirements.requirements.map((requirement) =>
            ["courseSet", "courseSetCreditFulfillment", "courseSetGpaFulfillment"].includes(
              requirement.type,
            ) ? (
              <CourseSet key={requirement._id} requirement={requirement} nestedLevel={0} />
            ) : requirement.type === "courseSetCollection" ? (
              <CourseSetCollection
                key={requirement._id}
                requirement={requirement}
                nestedLevel={0}
              />
            ) : requirement.type === "courseSetCollectionGroup" ? (
              <CourseSetCollectionGroup key={requirement._id} requirement={requirement} />
            ) : requirement.type === "minorRequirement" ? (
              <MinorRequirement key={requirement._id} requirement={requirement} />
            ) : requirement.type === "cumGpaRequirement" ? (
              <CumGpaRequirement key={requirement._id} requirement={requirement} />
            ) : null,
          )}
          <div className="col-span-6 border-t border-gray-400"></div>
        </div>
      ) : (
        <div className="text-center text-sm text-gray-600 italic">
          {["unknownMajorDegreeRequirements", "unknownMinorDegreeRequirements"].includes(
            programRequirements.type,
          )
            ? "Error. Degree requirements for this program were not found."
            : "There are no additional admission requirements for this program."}
        </div>
      )}
    </>
  );
}

/**
 * A React component displaying the status of the provided requirement that is of either type
 * "courseSet", "courseSetCreditFulfillment", or "courseSetGpaFulfillment".
 *
 * @param {{
 *  requirement: any;
 *  nestedLevel: Number;
 * }}
 */
function CourseSet({ requirement, nestedLevel }) {
  const satisfiedAndInProgressClasses = [
    ...requirement.satisfiedClasses,
    ...(requirement.inProgressClasses ?? []), // courseSetGpaFulfillment does not have `inProgressClasses`
  ];

  // Group course numbers by subject in `requirement.courses`
  const subjectToCourseNumsMap = {};
  for (const course of requirement.courses) {
    if (!(course.subject in subjectToCourseNumsMap)) {
      subjectToCourseNumsMap[course.subject] = [];
    }
    subjectToCourseNumsMap[course.subject].push(course.courseNum);
  }

  // Build components that display a string of included courses, such as "CSE 312 or 316 or 416"
  const courseSubjectAndNumbersComponents = [];
  for (const [subject, courseNums] of Object.entries(subjectToCourseNumsMap)) {
    courseSubjectAndNumbersComponents.push(
      <>
        <Bold>{subject}</Bold> {courseNums.join(" or ")}
      </>,
    );
  }

  // Group course numbers by subject in `requirement.excludedCourses`
  const excludedSubjectToCourseNumsMap = {};
  for (const course of requirement.excludedCourses) {
    if (!(course.subject in excludedSubjectToCourseNumsMap)) {
      excludedSubjectToCourseNumsMap[course.subject] = [];
    }
    excludedSubjectToCourseNumsMap[course.subject].push(course.courseNum);
  }

  // Build components that display a string of excluded courses (e.g., "CSE 312 and 316 and 416")
  const excludedCourseSubjectAndNumbersComponents = [];
  for (const [subject, courseNums] of Object.entries(excludedSubjectToCourseNumsMap)) {
    excludedCourseSubjectAndNumbersComponents.push(
      <>
        <Bold>{subject}</Bold> {courseNums.join(" and ")}
      </>,
    );
  }

  // May be necessary to span header cell to the next row
  let rowSpanNum;
  if (requirement.type === "courseSetGpaFulfillment") {
    rowSpanNum = Math.max(1, satisfiedAndInProgressClasses.length);
  } else {
    rowSpanNum =
      requirement.status === "unsatisfied"
        ? satisfiedAndInProgressClasses.length + 1
        : satisfiedAndInProgressClasses.length;
  }

  let numClassesLeft;
  if (requirement.type === "courseSet") {
    numClassesLeft = requirement.numCoursesRequired - satisfiedAndInProgressClasses.length;
  }

  let numCreditsLeft;
  if (requirement.type === "courseSetCreditFulfillment") {
    numCreditsLeft =
      requirement.numCreditsRequired -
      satisfiedAndInProgressClasses.reduce((totalCredits, cls) => totalCredits + cls.credits, 0);
  }

  return (
    <>
      <div
        className={`flex gap-4 border-t border-gray-400 py-3.5 ${
          nestedLevel === 0
            ? "px-4"
            : nestedLevel === 1
              ? "pr-4 pl-11"
              : nestedLevel === 2
                ? "pr-4 pl-18"
                : ""
        } ${requirement.type === "courseSetGpaFulfillment" && satisfiedAndInProgressClasses.length === 0 ? "col-span-6" : ""}`}
        style={{ gridRow: `span ${rowSpanNum}` }}
      >
        <StatusIcon className="mt-0.5 shrink-0 text-base" status={requirement.status} />
        <div className="grow">
          <div className="flex gap-1.5">
            {requirement.note !== null && (
              <Popover.Root>
                <Popover.Trigger asChild>
                  <FaCircleInfo className="mt-0.5 cursor-pointer text-base text-blue-500" />
                </Popover.Trigger>

                <Popover.Portal>
                  <Popover.Content
                    side="bottom"
                    align="center"
                    className="m-1.5 w-3xs rounded-md border bg-white p-3 text-xs shadow-lg focus:ring-0 focus:outline-none"
                  >
                    <p>{requirement.note}</p>
                  </Popover.Content>
                </Popover.Portal>
              </Popover.Root>
            )}
            <h3>{requirement.name}</h3>
          </div>
          {requirement.type === "courseSetGpaFulfillment" && (
            <div className="flex gap-10 text-xs text-gray-600">
              <div>GPA Required: {requirement.minGpaRequired.toFixed(2)}</div>
              <div>Current GPA: {requirement.calculatedGpa.toFixed(2)}</div>
            </div>
          )}
        </div>
      </div>
      {satisfiedAndInProgressClasses.map((cls) => (
        <Fragment key={cls._id}>
          <div className="border-t border-gray-400 px-4 py-3.5">
            <div>{`${cls.course.subject} ${cls.course.courseNum}`}</div>
            {cls.type === "transferCourse" ? (
              <div className="text-xs text-gray-600">
                ({cls.universityClass} @ {cls.university})
              </div>
            ) : cls.type === "degreeRequirementWaiver" ? (
              <div className="text-xs font-semibold text-red-900">Waived</div>
            ) : null}
          </div>
          <div className="border-t border-gray-400 px-4 py-3.5">{cls.course.title}</div>
          <div className="border-t border-gray-400 px-4 py-3.5">{cls.grade}</div>
          <div className="border-t border-gray-400 px-4 py-3.5">
            {cls.type === "degreeRequirementWaiver" || cls.grade
              ? `${cls.credits}`
              : `(${cls.credits})`}
          </div>
          <div className="border-t border-gray-400 px-4 py-3.5">
            {cls.type === "sbuClass" || cls.type === "degreeRequirementWaiver"
              ? `${cls.term.semester} ${cls.term.year}`
              : ""}
          </div>
        </Fragment>
      ))}
      {requirement.status === "unsatisfied" &&
        ["courseSet", "courseSetCreditFulfillment"].includes(requirement.type) && (
          <>
            <div className="border-t border-gray-400 px-4 py-3.5 font-bold">
              {nestedLevel === 0 ? "Still Needed:" : ""}
            </div>
            <div
              className={`col-span-4 border-t border-gray-400 py-3.5 ${
                nestedLevel === 0
                  ? "px-4"
                  : nestedLevel === 1
                    ? "pr-4 pl-9"
                    : nestedLevel === 2
                      ? "pr-4 pl-14"
                      : ""
              }`}
            >
              <Bold>{requirement.type === "courseSet" ? numClassesLeft : numCreditsLeft}</Bold>{" "}
              {requirement.type === "courseSet"
                ? numClassesLeft > 1
                  ? "Classes"
                  : "Class"
                : numCreditsLeft > 1
                  ? "Credits"
                  : "Credit"}{" "}
              in{" "}
              {requirement.courseRanges.map((courseRange, i) => (
                <Fragment key={i}>
                  <Bold>{courseRange.subject}</Bold> {courseRange.courseNumRange[0]}:
                  {courseRange.courseNumRange[1]}{" "}
                  {(i < requirement.courseRanges.length - 1 ||
                    (i === requirement.courseRanges.length - 1 &&
                      courseSubjectAndNumbersComponents.length > 0)) &&
                    " or "}
                </Fragment>
              ))}
              {courseSubjectAndNumbersComponents.map((component, i) => (
                <Fragment key={i}>
                  {component} {i < courseSubjectAndNumbersComponents.length - 1 && " or "}
                </Fragment>
              ))}
              {requirement.excludedCourses.length > 0 && "Except "}
              {excludedCourseSubjectAndNumbersComponents.map((component, i) => (
                <Fragment key={i}>
                  {component} {i < excludedCourseSubjectAndNumbersComponents.length - 1 && " and "}
                </Fragment>
              ))}
            </div>
          </>
        )}
    </>
  );
}

/**
 * A React component displaying the status of the courseSetCollection requirement.
 *
 * @param {{
 *  requirement: any;
 *  nestedLevel: Number;
 * }}
 */
function CourseSetCollection({ requirement, nestedLevel }) {
  const satisfiedAndInProgressCourseSets = [
    ...requirement.satisfiedCourseSets,
    ...requirement.inProgressCourseSets,
  ];

  const numCourseSetsLeft =
    requirement.numCourseSetsRequired - satisfiedAndInProgressCourseSets.length;

  return (
    <>
      <div
        className={`flex gap-4 border-t border-gray-400 py-3.5 ${
          nestedLevel === 0 ? "px-4" : nestedLevel === 1 ? "pr-4 pl-11" : ""
        } ${["satisfied", "pending"].includes(requirement.status) ? "col-span-6" : ""}`}
      >
        <StatusIcon className="mt-0.5 shrink-0 text-base" status={requirement.status} />
        <h3>{requirement.name}</h3>
      </div>
      {requirement.status === "unsatisfied" && (
        <>
          <div className="border-t border-gray-400 px-4 py-3.5 font-bold">
            {nestedLevel === 0 ? "Still Needed:" : ""}
          </div>
          <div
            className={`col-span-4 border-t border-gray-400 py-3.5 ${
              nestedLevel === 0 ? "px-4" : nestedLevel === 1 ? "pr-4 pl-9" : ""
            }`}
          >
            Choose From <Bold>{numCourseSetsLeft}</Bold> of the Following:
          </div>
        </>
      )}
      {["satisfied", "pending"].includes(requirement.status)
        ? satisfiedAndInProgressCourseSets.map((courseSet) => (
            <CourseSet key={courseSet._id} requirement={courseSet} nestedLevel={nestedLevel + 1} />
          ))
        : requirement.courseSets.map((courseSet) => (
            <CourseSet key={courseSet._id} requirement={courseSet} nestedLevel={nestedLevel + 1} />
          ))}
    </>
  );
}

/**
 * A React component displaying the status of the courseSetCollectionGroup requirement.
 *
 * @param {{
 *  requirement: any;
 * }}
 */
function CourseSetCollectionGroup({ requirement }) {
  const satisfiedAndInProgressCourseSetCollections = [
    ...requirement.satisfiedCourseSetCollections,
    ...requirement.inProgressCourseSetCollections,
  ];

  const numCourseSetCollectionsLeft =
    requirement.numCourseSetCollectionsRequired - satisfiedAndInProgressCourseSetCollections.length;

  return (
    <>
      <div
        className={`flex gap-4 border-t border-gray-400 px-4 py-3.5 ${
          ["satisfied", "pending"].includes(requirement.status) ? "col-span-6" : ""
        }`}
      >
        <StatusIcon className="mt-0.5 shrink-0 text-base" status={requirement.status} />
        <h3>{requirement.name}</h3>
      </div>
      {requirement.status === "unsatisfied" && (
        <>
          <div className="border-t border-gray-400 px-4 py-3.5 font-bold">Still Needed:</div>
          <div className={`col-span-4 border-t border-gray-400 px-4 py-3.5`}>
            Choose From <Bold>{numCourseSetCollectionsLeft}</Bold> of the Following:
          </div>
        </>
      )}
      {["satisfied", "pending"].includes(requirement.status)
        ? satisfiedAndInProgressCourseSetCollections.map((courseSetCollection) => (
            <CourseSetCollection
              key={courseSetCollection._id}
              requirement={courseSetCollection}
              nestedLevel={1}
            />
          ))
        : requirement.courseSetCollections.map((courseSetCollection) => (
            <CourseSetCollection
              key={courseSetCollection._id}
              requirement={courseSetCollection}
              nestedLevel={1}
            />
          ))}
    </>
  );
}

/**
 * A React component displaying the status of the cumulative GPA requirement.
 *
 * @param {{
 *  requirement: {
 *    _id: String;
 *    name: String;
 *    type: "cumGpaRequirement";
 *    minCumGpaRequired: Number;
 *    currentCumGpa: Number;
 *    status: "satisfied" | "pending" | "unsatisfied";
 *  };
 * }}
 */
function CumGpaRequirement({ requirement }) {
  return (
    <div className="col-span-6 flex gap-4 border-t border-gray-400 px-4 py-3.5">
      <StatusIcon className="mt-0.5 shrink-0 text-base" status={requirement.status} />
      <div className="grow">
        <h3>{`Minimum Cumulative GPA Requirement`}</h3>
        <div className="flex gap-10 text-xs text-gray-600">
          <div>GPA Required: {requirement.minCumGpaRequired.toFixed(2)}</div>
          <div>Current GPA: {requirement.currentCumGpa.toFixed(2)}</div>
        </div>
      </div>
    </div>
  );
}

/**
 * A React component displaying the status of the minor requirement.
 *
 * @param {{
 *  requirement: {
 *    _id: String;
 *    name: String;
 *    type: "minorRequirement";
 *    applicableMinor: String;
 *    status: "satisfied" | "pending" | "unsatisfied";
 *  };
 * }}
 */
function MinorRequirement({ requirement }) {
  return (
    <div className="col-span-6 flex gap-4 border-t border-gray-400 px-4 py-3.5">
      <StatusIcon className="mt-0.5 shrink-0 text-base" status={requirement.status} />
      <div className="grow">
        <h3>{requirement.name}</h3>
        <div className="flex gap-10 text-xs text-gray-600">
          Current Minor in CAS: {requirement.applicableMinor ?? "N/A"}
        </div>
      </div>
    </div>
  );
}
