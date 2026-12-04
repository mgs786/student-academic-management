import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CiSearch } from "react-icons/ci";
import Select from "react-select";
import { sbcs } from "../utils/sbcs";
import { days } from "../utils/days";
import { getClasses } from "../api/getClasses";
import ClassCard from "../components/ClassCard";
import Pagination from "@mui/material/Pagination";
import Legend from "../components/Legend";
import api from "../../../api/axios";
import { AuthContext } from "../../../contexts/AuthContext";
import { TermContext } from "../../../contexts/TermContext";
import { useContext } from "react";

export default function ClassSearchPage() {
  const { authUser } = useContext(AuthContext);
  const { currentTerm } = useContext(TermContext);

  console.log(currentTerm);

  const filterConfigs = [
    { name: "classNum", label: "CLASS NUMBER", type: "input" },
    { name: "subject", label: "SUBJECT", type: "input" },
    { name: "courseNum", label: "COURSE NUMBER", type: "input" },
    {
      name: "sbcs",
      label: "SBCS",
      type: "multiSelect",
      isMulti: true,
      options: sbcs.map((sbc) => ({ value: sbc, label: sbc })),
      placeholder: "Select SBCs...",
    },
    {
      name: "days",
      label: "DAYS",
      type: "multiSelect",
      isMulti: true,
      options: days.map((day) => ({ value: day.toLowerCase(), label: day })),
      placeholder: "Select days...",
    },
    { name: "instructor", label: "INSTRUCTOR", type: "input" },
    { name: "keyword", label: "KEYWORD", type: "input" },
  ];

  const [page, setPage] = useState(1);
  const [selectedTerm, setSelectedTerm] = useState({
    semester: currentTerm.semester,
    year: currentTerm.year,
  });

  const termOptions = [
    { semester: "Fall", year: 2025 },
    { semester: "Spring", year: 2026 },
  ];

  const initialFilters = Object.fromEntries(
    filterConfigs.map((filterConfig) =>
      filterConfig.type === "multiSelect" ? [filterConfig.name, []] : [filterConfig.name, ""],
    ),
  );
  // Map of filter name to filter value
  const [filters, setFilters] = useState(initialFilters);
  const [searchFilters, setSearchFilters] = useState(initialFilters);

  const handleFilterValueChange = (name, value) => {
    setFilters((filter) => ({ ...filter, [name]: value }));
  };

  const { data, isFetching, refetch } = useQuery({
    queryKey: ["classSearch", JSON.stringify(searchFilters), selectedTerm, page],
    queryFn: async () => getClasses(searchFilters, selectedTerm, page),
  });

  console.log(data);

  const handleSearch = async () => {
    setPage(1);
    setSearchFilters(filters);
    refetch();
  };

  async function handleUpdateCapacity(id, capacity) {
    console.log(id, capacity);
    await api.put(`/api/edit/class/${id}/capacity`, {
      newCapacity: capacity,
    });
  }

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearch();
    }
  };

  return (
    <div className={` ${authUser.role !== "student" && "mr-8 ml-15"} w-full`}>
      <div
        className={` ${authUser.role !== "student" && "mt-10"} mb-3 flex items-center justify-between border-b text-xs`}
      >
        <div className="flex items-center">
          <p className="text-[15px]">CLASS SEARCH</p>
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
        <Legend />
      </div>
      <div>
        <p className="mb-0.5 text-[9px] text-[#4b4b4b]">FILTERS</p>
        <div className="mb-8 flex items-center space-x-3 gap-y-2.5" onKeyDown={handleKeyDown}>
          {filterConfigs.map((filterConfig) =>
            filterConfig.type === "multiSelect" ? (
              <div key={filterConfig.name}>
                <p className="text-xs">{filterConfig.label}:</p>
                <Select
                  key={filterConfig.name}
                  className={"w-60 text-xs"}
                  label={filterConfig.label}
                  placeholder={filterConfig.placeholder}
                  options={filterConfig.options}
                  value={filters[filterConfig.name]}
                  isMulti={filterConfig.isMulti}
                  onChange={(value) => handleFilterValueChange(filterConfig.name, value)}
                  styles={{
                    control: (base) => ({
                      ...base,
                      minHeight: "26px", // sets a consistent height
                      height: "26px", // fixes height
                      overflow: "hidden", // hides vertical overflow
                    }),
                    valueContainer: (base) => ({
                      ...base,
                      height: "26px",
                      padding: "0 6px",
                      display: "flex",
                      flexWrap: "nowrap",
                      overflowX: "auto",
                      scrollbarWidth: "none",
                    }),
                    multiValue: (base) => ({
                      ...base,
                      height: "20px",
                      flex: "0 0 auto",
                      alignItems: "center",
                      margin: "2px 2px",
                    }),
                    indicatorsContainer: (base) => ({
                      ...base,
                      height: "26px",
                    }),
                  }}
                />
              </div>
            ) : (
              <div key={filterConfig.name}>
                <p className="text-xs">{filterConfig.label}:</p>
                <input
                  type="text"
                  className="h-[26px] w-[110px] rounded-md border p-1.5 text-[12px]"
                  value={filters[filterConfig.name]}
                  onChange={(e) => handleFilterValueChange(filterConfig.name, e.target.value)}
                />
              </div>
            ),
          )}
          <button
            className="flex h-[26px] w-[26px] cursor-pointer items-center justify-center self-end"
            onClick={handleSearch}
          >
            <CiSearch className="h-[20px] w-[20px]" />
          </button>
        </div>
      </div>

      {isFetching ? (
        <div className="flex h-[50vh] w-full items-center justify-center text-[13px] text-[#6b000d]">
          Loading...
        </div>
      ) : data?.classes?.length > 0 ? (
        <>
          <div className="mb-2 grid grid-cols-[0.5fr_1fr_1fr_1fr_2fr_3fr_3fr_2fr_1.25fr_1.25fr_1.5fr] gap-3 border-b px-2 text-xs">
            <div className="text-center"></div>
            <div className="text-center">NUM.</div>
            <div className="text-center">SEC.</div>
            <div className="text-center">CMP.</div>
            <div className="text-center">TIME</div>
            <div className="text-center">LOCATION</div>
            <div className="text-center">INSTRUCTOR</div>
            <div className="text-center">MEETING DATES</div>
            <div className="text-center">CREDITS</div>
            <div className="text-center">STATUS</div>
            <div className="text-center"></div>
          </div>

          <div className="overflow-auto-y flex flex-col gap-y-1.5">
            {data?.classes?.map((sbuClass) => (
              <>
                <div className="rounded-full bg-[#6b000d] pl-2 text-xs text-white">
                  {sbuClass.subject} {sbuClass.courseNum}
                </div>

                {sbuClass.sections?.map((section) => (
                  <>
                    <ClassCard
                      sbuClass={section}
                      onUpdateCapacity={handleUpdateCapacity}
                      units={sbuClass.units}
                    />
                  </>
                ))}
              </>
            ))}
            <Pagination
              count={data?.totalPages ?? 1}
              page={page}
              onChange={(event, value) => {
                setPage(value);
              }}
              className="mt-5 mb-5 flex justify-center"
            />
          </div>
        </>
      ) : (
        <div className="flex h-[50vh] w-full items-center justify-center text-[13px] text-[#6b000d]">
          No Class(es) Found
        </div>
      )}
    </div>
  );
}
