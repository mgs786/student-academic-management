export default function StudentInfo({ student }) {
  return (
    <div className="flex w-[60%] flex-col">
      <div className="mt-10 mb-3 flex border-b">
        <h2 className="text-[15px]">INFORMATION</h2>
      </div>

      <div className="text-[15px]">
        <p className="text-[12px]">
          Entry: {student.universityEntry.semester} {student.universityEntry.year}
        </p>
        <p>
          <span className="font-bold">Name:</span> {student.name.first} {student.name.last}
        </p>

        <p>
          <span className="font-bold">ID:</span> {student.sbuId}
        </p>

        <p>
          <span className="font-bold">Standing: </span>
          {student.classStanding}
        </p>

        {student.collegeAcronym && (
          <p>
            <span className="font-bold">College:</span> {student.collegeAcronym}
          </p>
        )}

        {student.aoi && (
          <p>
            <span className="font-bold">AOI:</span> {student.aoi}
          </p>
        )}

        {student.majors.length > 0 && (
          <p>
            <span className="font-bold">Major:</span>{" "}
            {student.majors.map((major) => `${major.majorName} (${major.degree})`).join(", ")}
          </p>
        )}

        {student.minors.length > 0 && (
          <p>
            <span className="font-bold">Minor: </span>{" "}
            {student.minors.map((minor) => `${minor.minorName}`).join(", ")}
          </p>
        )}

        {student.plannedMajors.length > 0 && (
          <p>
            <span className="font-bold">Planned Major: </span>
            {student.plannedMajors
              .map((plannedMajor) => `${plannedMajor.majorName} (${plannedMajor.degree})`)
              .join(", ")}
          </p>
        )}

        {student.plannedMinors.length > 0 && (
          <p>
            <span className="font-bold">Planned Minor: </span>
            {student.plannedMinors.map((plannedMinor) => `${plannedMinor.minorName}`).join(", ")}
          </p>
        )}

        <p>
          <span className="font-bold">GPA:</span> {student.cumGpa.toFixed(2)}
        </p>
      </div>
    </div>
  );
}
