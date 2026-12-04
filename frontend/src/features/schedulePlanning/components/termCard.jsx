import { useState } from "react";

function parseCourseText(text) {
  const trimmed = text.trim();
  if (!trimmed) return null;

  // Accept forms like: "CSE 114", "CSE114", "CSE-114"
  const match = trimmed.match(
    /^([A-Za-z]{2,6})\s*-?\s*([0-9]{2,3}[A-Za-z]?)$/
  );
  if (!match) return null;

  const [, subjectRaw, numRaw] = match;
  return {
    subject: subjectRaw.toUpperCase(),
    courseNum: numRaw,
  };
}

export default function TermCard({
  plannedTerm,
  readOnly = false,
  onAddCourse,
  onRemoveCourse,
  onChangeCourseWorkload,
  onChangeWorkloadLimit,
}) {
  const { term, workloadLimit, plannedCourses = [] } = plannedTerm || {};

  const [adding, setAdding] = useState(false);
  const [newCourseText, setNewCourseText] = useState("");
  const [newWorkload, setNewWorkload] = useState("");

  const confirmAdd = () => {
    if (readOnly || !onAddCourse) return;

    const parsed = parseCourseText(newCourseText);
    const wlNum = Number(newWorkload);

    if (!parsed || Number.isNaN(wlNum)) return;

    onAddCourse({
      ...parsed,
      workload: newWorkload.trim(),
    });

    setAdding(false);
    setNewCourseText("");
    setNewWorkload("");
  };

  const cancelAdd = () => {
    setAdding(false);
    setNewCourseText("");
    setNewWorkload("");
  };

  const totals = plannedCourses.reduce(
    (acc, c) => {
      const unitsRaw = c.units ?? c.workload ?? 0;
      const wlRaw = c.workload ?? unitsRaw;

      const unitsNum = Number(unitsRaw);
      const wlNum = Number(wlRaw);

      acc.units += Number.isFinite(unitsNum) ? unitsNum : 0;
      acc.workload += Number.isFinite(wlNum) ? wlNum : 0;
      return acc;
    },
    { units: 0, workload: 0 }
  );

  if (!term) return null;

  return (
    <div className="ml-1 mr-1 text-[13px]">
      <div className="rounded-full bg-[#6B000d] p-1 pl-2 mb-2 uppercase text-white">
        {term.semester} {term.year}
      </div>

      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => !readOnly && setAdding((v) => !v)}
          disabled={readOnly}
          className={`mb-2 inline-flex items-center gap-2 rounded-md border border-dashed border-gray-400 p-3 font-medium text-[#990000] hover:bg-gray-50 hover:cursor-pointer ${
            readOnly ? "opacity-60 cursor-not-allowed hover:cursor-default" : ""
          }`}
        >
          + Add Course
        </button>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[11px] tracking-wide text-gray-600">
            WORKLOAD LIMIT:
          </span>
          <input
            value={workloadLimit ?? ""}
            onChange={(e) => {
              if (readOnly || !onChangeWorkloadLimit) return;
              onChangeWorkloadLimit(e.target.value);
            }}
            readOnly={readOnly}
            className="w-12 rounded-md bg-gray-200 px-2 py-1 text-center text-[12px] font-semibold text-gray-700"
          />
        </div>
      </div>

      {adding && !readOnly && (
        <div className="mb-2 grid grid-cols-[1fr_auto_auto_auto] items-center gap-2 border-b border-gray-200 pb-2">
          <input
            value={newCourseText}
            onChange={(e) => setNewCourseText(e.target.value)}
            className="rounded border px-2 py-1 text-[12px] font-medium"
          />
          <div className="w-14 text-center text-[12px]">0</div>
          <input
            placeholder="0"
            value={newWorkload}
            onChange={(e) => setNewWorkload(e.target.value)}
            className="w-20 rounded-full bg-gray-200 px-3 py-1 text-center text-[12px] font-semibold text-gray-800"
          />
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={confirmAdd}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-gray-700 hover:bg-gray-100 hover:cursor-pointer"
              aria-label="Confirm add"
              title="Add"
            >
              ✓
            </button>
            <button
              type="button"
              onClick={cancelAdd}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-gray-700 hover:bg-gray-100 hover:cursor-pointer"
              aria-label="Cancel add"
              title="Cancel"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <div className="mb-1 grid grid-cols-[1fr_auto_auto_auto] items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-gray-700">
        <div>Course</div>
        <div className="w-14 text-center">Units</div>
        <div className="w-20 text-center">Workload</div>
        <div className="w-8" />
      </div>

      <div className="space-y-2">
        {plannedCourses.length ? (
          plannedCourses.map((c, idx) => {
            const unitsRaw = c.units ?? c.workload ?? 0;
            const wlRaw = c.workload ?? unitsRaw;
            const unitsDisplay = unitsRaw ?? "";

            return (
              <div
                key={`${c.subject}-${c.courseNum}-${idx}`}
                className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2 border-b border-gray-200 pb-2"
              >
                {/* Course name + requirement icon */}
                <div className="flex items-center text-[12px] font-medium">
                  {c.subject} {c.courseNum}

                  {/* Required */}
                  {c.requiredValue === 1 && (
                    <span
                      className="ml-1 inline-flex items-center justify-center rounded-full bg-green-100 text-green-700 text-[10px] font-bold h-[16px] w-[16px]"
                      title="Required for your major/minor"
                    >
                      ✓
                    </span>
                  )}

                  {/* Not required */}
                  {c.requiredValue === -1 && (
                    <span
											className="ml-1 inline-flex items-center justify-center rounded-full bg-yellow-200 text-yellow-700 text-[10px] font-bold h-[16px] w-[16px]"
											title="This course is NOT required for your major/minor"
                    >
                      △
                    </span>
                	)}

									{/* Not satisfied */}
									{c.requiredValue === -2 && (
                    <span
                      className="ml-1 inline-flex items-center justify-center rounded-full bg-red-100 text-red-600 text-[10px] font-bold h-[16px] w-[16px]"
                      title="Prerequisites not satisfied"
                    >
                      !
                    </span>
                  )}
                </div>

                <div className="w-14 text-center text-[12px]">
                  {unitsDisplay}
                </div>

                <input
                  value={wlRaw ?? ""}
                  onChange={(e) =>
                    !readOnly &&
                    onChangeCourseWorkload &&
                    onChangeCourseWorkload(idx, e.target.value)
                  }
                  readOnly={readOnly}
                  className="w-20 rounded-full bg-gray-200 px-3 py-1 text-center text-[12px] font-semibold text-gray-800"
                  title="Change workload"
                />

                <button
                  type="button"
                  onClick={() =>
                    !readOnly && onRemoveCourse && onRemoveCourse(idx)
                  }
                  disabled={readOnly}
                  className={`ml-auto inline-flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-gray-700 hover:bg-gray-100 hover:cursor-pointer ${
                    readOnly
                      ? "opacity-60 cursor-not-allowed hover:cursor-default"
                      : ""
                  }`}
                  aria-label="Remove course"
                  title="Remove"
                >
                  ×
                </button>
              </div>
            );
          })
        ) : (
          <div className="rounded-md bg-gray-50 p-3 text-sm text-gray-500">
            No courses planned yet.
          </div>
        )}
      </div>

      <div className="mt-2 mr-10 flex items-center justify-end border-t border-gray-300 pt-2 text-[13px]">
        <span className="mr-4 font-semibold">Total:</span>
        <div className="mr-3 w-14 text-center">{totals.units}</div>
        <div className="w-18 text-center">{totals.workload}</div>
      </div>
    </div>
  );
}
