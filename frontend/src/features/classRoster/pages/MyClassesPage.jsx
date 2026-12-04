import { useQuery } from "@tanstack/react-query";
import { getInstructorClasses } from "../api/getInstructorClasses";
import ClassCards from "../components/ClassCard";
import { TermContext } from "../../../contexts/TermContext";
import { useContext, useState } from "react";

export default function MyClassesPage() {
  const { currentTerm } = useContext(TermContext);
  const [selectedTerm, setSelectedTerm] = useState({
    semester: currentTerm.semester,
    year: currentTerm.year,
  });

  const termOptions = [
    { semester: "Fall", year: 2025 },
    { semester: "Spring", year: 2026 },
  ];

  const { data } = useQuery({
    queryKey: ["instructor-classes", selectedTerm],
    queryFn: () => getInstructorClasses(selectedTerm),
  });

  console.log(data);

  const classes = data?.classesQuery || [];

  return (
    <div className="mr-8 ml-15 w-full">
      <div className="mt-10 flex items-center border-b text-xs">
        <div className="text-[15px]">MY CLASSES</div>
        <select
          name="dropdown"
          id="dropdown"
          className="ml-5 w-[130px] rounded-full bg-[#6b000d] text-center text-[12px] text-white"
          onChange={(e) => {
            const [semester, year] = e.target.value.split("-");
            setSelectedTerm({ semester, year: Number(year) });
          }}
        >
          {termOptions.map((term) => (
            <option
              key={`${term.semester}-${term.year}`}
              value={`${term.semester}-${term.year}`}
              className="bg-white text-black"
            >
              {term.semester} {term.year}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6 grid grid-cols-[1fr_1.25fr_3.25fr_1fr_2fr_2fr_1.25fr_1.5fr] gap-3 border-b text-[13px]">
        <div className="text-center">NUM.</div>
        <div className="text-center">CLASS</div>
        <div className="text-center">TITLE</div>
        <div className="text-center">ENROLLED</div>
        <div className="text-center">TIME</div>
        <div className="text-center">LOCATION</div>
        <div className="text-center">MEETING DATES</div>
      </div>

      {classes.map((cls) => (
        <ClassCards key={cls._id} cls={cls} />
      ))}
    </div>
  );
}
