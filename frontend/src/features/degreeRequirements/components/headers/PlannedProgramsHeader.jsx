import Select from "react-select";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMutation } from "@tanstack/react-query";
import { useContext } from "react";
import { AuthContext } from "../../../../contexts/AuthContext";
import { getPrograms } from "../../api/getPrograms";
import { setPlannedMajors } from "../../api/setPlannedMajors";
import { setPlannedMinors } from "../../api/setPlannedMinors";
import StaticProgramList from "../StaticProgramList";

export default function PlannedProgramsHeader({ plannedMajors, plannedMinors }) {
  const { authUser } = useContext(AuthContext);

  // List of offered programs in SAM
  const { data } = useQuery({
    queryKey: ["degreeAdmissionRequirements", "programs"],
    queryFn: getPrograms,
    enabled: authUser.role === "student",
  });

  const offeredMajors = data?.majors ?? [];
  const offeredMinors = data?.minors ?? [];

  return (
    <div className="mr-3 grid grid-cols-2 items-start gap-5 text-sm">
      <div>
        <div className="font-bold">Planned Majors</div>
        {authUser.role === "student" ? (
          <ModifiableProgramList
            type="major"
            plannedPrograms={plannedMajors}
            offeredPrograms={offeredMajors}
          />
        ) : (
          <StaticProgramList type="major" programs={plannedMajors} />
        )}
      </div>
      <div>
        <div className="font-bold">Planned Minors</div>
        {authUser.role === "student" ? (
          <ModifiableProgramList
            type="minor"
            plannedPrograms={plannedMinors}
            offeredPrograms={offeredMinors}
          />
        ) : (
          <StaticProgramList type="minor" programs={plannedMinors} />
        )}
      </div>
    </div>
  );
}

/**
 * @param {{
 *  type: "major" | "minor";
 *  plannedPrograms: [{
 *    label: String;
 *    code: String;
 *    degree?: String;
 *  }];
 * }} props
 */
function ModifiableProgramList({ type, plannedPrograms, offeredPrograms }) {
  const programOptions = convertToOptionObjs(
    type,
    offeredPrograms.length > 0
      ? // Filter programs in `offeredPrograms` by programs that are not in `plannedPrograms`
        offeredPrograms.filter((offeredProgram) => {
          if (type === "major") {
            return !plannedPrograms.some(
              (plannedProgram) =>
                plannedProgram.code === offeredProgram.code &&
                plannedProgram.degree === offeredProgram.degree,
            );
          } else {
            return !plannedPrograms.some(
              (plannedProgram) => plannedProgram.code === offeredProgram.code,
            );
          }
        })
      : plannedPrograms,
  );
  const plannedProgramOptions = convertToOptionObjs(type, plannedPrograms);

  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ type, programs }) =>
      type === "major" ? setPlannedMajors(programs) : setPlannedMinors(programs),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["degreeAdmissionRequirements", undefined] }),
  });

  const handleOptionChange = (selectedOptions) => {
    const selectedPrograms = selectedOptions.map((option) =>
      type === "major"
        ? { code: option.value.code, degree: option.value.degree }
        : { code: option.value.code },
    );

    mutation.mutate({ type, programs: selectedPrograms });
  };

  return (
    <Select
      options={programOptions}
      value={plannedProgramOptions}
      styles={{
        control: (base) => ({
          ...base,
          borderColor: "#000000",
          boxShadow: "none",
          "&:hover": {
            borderColor: "#000000",
          },
        }),
        multiValue: (base) => ({
          ...base,
          paddingRight: 0,
          borderRadius: "3px",
        }),
        multiValueLabel: (base) => ({
          ...base,
          paddingLeft: 8,
          paddingRight: 8,
        }),
        menu: (base) => ({
          ...base,
          border: "1px solid #000000",
        }),
      }}
      isMulti
      placeholder="N/A"
      onChange={handleOptionChange}
    />
  );
}

/**
 * Converts the programs to option objects for the React Select component.
 *
 * @param {"major" | "minor"} type
 * @param {[{
 *  label: String;
 *  code: String;
 *  degree?: String;
 * }]} programs
 */
function convertToOptionObjs(type, programs) {
  if (type === "major") {
    return programs.map((major) => ({
      label: major.label,
      value: {
        code: major.code,
        degree: major.degree,
      },
    }));
  } else {
    return programs.map((minor) => ({
      label: minor.label,
      value: {
        code: minor.code,
      },
    }));
  }
}
