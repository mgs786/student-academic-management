import { useEffect, useState } from "react";
import { getPrograms } from "../api/getPrograms";
import { getStudentPrograms } from "../api/getStudentPrograms";

export function usePrograms(mode) {
  const [programs, setPrograms] = useState([]);
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [selectedDegree, setSelectedDegree] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      setLoading(true);
      setSelectedProgram(null);
      setSelectedDegree(null);

      const isAdd = mode.startsWith("add");
      const isMajor = mode.endsWith("major");

      const type = isMajor ? "major" : "minor";
      const data = isAdd ? await getPrograms(type) : await getStudentPrograms(type);

      if (mounted) {
        const programsData = Array.isArray(data?.programs) ? data.programs : [];
        
        if (isAdd) {
          // For adding, we get full program objects with name, degree, etc.
          setPrograms(programsData);
        } else {
          // For dropping, we get student's current programs
          const programNames = programsData.map((program) => 
            type === "major" ? `${program.majorName} (${program.degree})` : program.minorName
          );
          setPrograms(programNames);
        }
        setLoading(false);
      }
    };

    run();
    return () => {
      mounted = false;
    };
  }, [mode]);

  return { programs, selectedProgram, setSelectedProgram, selectedDegree, setSelectedDegree, loading };
}