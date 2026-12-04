import { useMemo, useCallback } from "react";

const SEMESTER_ORDER = ["Spring", "SummerI", "SummerII", "Fall"];
const orderIndex = (s) => SEMESTER_ORDER.indexOf(s);

const serialize = (t) => `${t.semester}-${t.year}`;
const parse = (v) => {
  const [semester, yearStr] = v.split("-");
  return { semester, year: Number(yearStr) };
};
const label = (t) => `${t.semester} ${t.year}`;

const compareTerms = (a, b) => {
  if (a.year !== b.year) return a.year - b.year;
  return orderIndex(a.semester) - orderIndex(b.semester);
};

function generateFutureSemesters(currentTerm, numSemesters = 18) {
  if (!currentTerm) return [];
  const out = [];
  let { semester, year } = currentTerm;
  let i = orderIndex(semester);
  if (i === -1 && semester === "Summer") 
    i = orderIndex("SummerI");
  for (let k = 0; k < numSemesters; k++) {
    out.push({ semester: SEMESTER_ORDER[i], year });
    i = (i + 1) % SEMESTER_ORDER.length;
    if (i === 0) year += 1;
  }
  return out;
}

export default function StudentInfo({
  studentInfo,
  currentTerm,
  graduationTerm,
  setGraduationTerm,
  handleAutoPlanner,
  handleValidatePlan,
}) {
  const options = useMemo(() => {
    const all = [
      ...generateFutureSemesters(currentTerm),
      ...(graduationTerm ? [graduationTerm] : []),
    ];
    const map = new Map();
    for (const t of all) map.set(serialize(t), t);
    return Array.from(map.values()).sort(compareTerms);
  }, [currentTerm, graduationTerm]);

  const onChange = useCallback(
    (e) => setGraduationTerm(parse(e.target.value)),
    [setGraduationTerm]
  );

  const selectedValue = graduationTerm ? serialize(graduationTerm) : "";

  const listNames = (arr, key) => Array.isArray(arr) && arr.length
    ? arr.map((x) => x?.[key]).filter(Boolean).join(", ")
    : "—";

  return (
    <div className="flex w-full items-start justify-between gap-6">
      <div className="min-w-[200px]">
        <label htmlFor="grad-term" className="block text-[14px] font-medium">
          Planned Graduation
        </label>
        <select
          id="grad-term"
          className="mt-1 w-[180px] rounded border border-gray-300 bg-white px-2 py-1 text-[13px] focus:outline-none"
          value={selectedValue}
          onChange={onChange}
        >
          {options.map((t) => (
            <option key={serialize(t)} value={serialize(t)}>
              {label(t)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-x-8 gap-y-1">
        <h2 className="text-[14px]">
          <b>Major</b>: {listNames(studentInfo?.majors, "majorName")}
        </h2>
        <h2 className="text-[14px]">
          <b>Minor</b>: {listNames(studentInfo?.minors, "minorName")}
        </h2>
        <h2 className="text-[14px]">
          <b>Planned Major</b>: {listNames(studentInfo?.plannedMajors, "majorName")}
        </h2>
        <h2 className="text-[14px]">
          <b>Planned Minor</b>: {listNames(studentInfo?.plannedMinors, "minorName")}
        </h2>
      </div>

      <div className="flex flex-col">
        <button
          className="rounded bg-[#D9D9D9] px-4 py-2 text-[14px] text-black hover:bg-[#BEBEBE] focus:outline-none hover:cursor-pointer"
          onClick={handleAutoPlanner}
          type="button"
        >
          AUTO-PLANNER
        </button>
        <button
          className="mt-2 rounded bg-[#D9D9D9] px-4 py-2 text-[14px] text-black hover:bg-[#BEBEBE] focus:outline-none hover:cursor-pointer"
          onClick={handleValidatePlan}
          type="button"
        >
          VALIDATE PLAN
        </button>
      </div>
    </div>
  );
}
