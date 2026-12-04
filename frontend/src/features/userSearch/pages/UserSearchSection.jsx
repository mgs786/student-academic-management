import { useQuery } from "@tanstack/react-query";
import { CiSearch } from "react-icons/ci";
import SearchInput from "../components/SearchInput";
import SelectFilter from "../components/SelectFilter";
import UserCard from "../components/UserCard";
import { getUsers } from "../api/getUsers";

import Pagination from "@mui/material/Pagination";

export default function UserSearchSection({
  role,
  filterConfigs,
  filters,
  onFilterChange,
  activeFilters,
  onActiveFiltersChange,
  page,
  onPageChange,
}) {
  const handleFilterChange = (name, newValue) => {
    onFilterChange({
      ...filters,
      [name]: newValue,
    });
  };

  const handlePageChange = (event, value) => {
    onPageChange(value);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearch();
    }
  };

  const { data, isFetching } = useQuery({
    queryKey: ["userSearch", role, JSON.stringify(activeFilters), page],
    queryFn: () => {
      // Select-type filters have the shape: { label: String, value: String } | null
      // Make sure to take in only the value of select-type filters
      const transformedFilters = { ...activeFilters };
      for (const filterConfig of filterConfigs) {
        if (filterConfig.type === "select" && transformedFilters[filterConfig.name] !== null) {
          transformedFilters[filterConfig.name] = transformedFilters[filterConfig.name].value;
        }
      }

      return getUsers(role, transformedFilters, page);
    },
  });

  console.log(data);

  let users;
  switch (role) {
    case "students":
      users = data?.students;
      break;
    case "instructors":
      users = data?.instructors;
      break;
    case "academic-advisors":
      users = data?.academicAdvisors;
      break;
    default:
      users = data?.registrars;
  }
  const totalEntries = data?.totalEntries;
  const totalPages = data?.totalPages;

  const handleSearch = () => {
    // Reset page back to page 1 for this tab
    onPageChange(1);

    // Replace active filters for this tab (deep copy)
    const newActiveFilters = JSON.parse(JSON.stringify(filters));
    onActiveFiltersChange(newActiveFilters);
  };

  const roleDisplayLabel = role === "academic-advisors" ? "academic advisors" : role;

  return (
    <>
      <p className="mb-0.5 text-[9px] text-[#4b4b4b]">FILTERS</p>
      <div className="mb-5 flex space-x-3" onKeyDown={handleKeyDown}>
        {filterConfigs.map((filterConfig) =>
          filterConfig.type === "select" ? (
            <SelectFilter
              key={filterConfig.name}
              label={filterConfig.label}
              options={filterConfig.options}
              placeholder={filterConfig.placeholder}
              value={filters[filterConfig.name]}
              onChange={(value) => handleFilterChange(filterConfig.name, value)}
            />
          ) : (
            <SearchInput
              key={filterConfig.name}
              label={filterConfig.label}
              value={filters[filterConfig.name]}
              onChange={(value) => handleFilterChange(filterConfig.name, value)}
            />
          ),
        )}

        <button
          className="flex h-[26px] w-[26px] cursor-pointer items-center justify-center self-end"
          onClick={handleSearch}
        >
          <CiSearch className="h-[20px] w-[20px]" />
        </button>
      </div>

      <h2 className="mb-1 w-full text-[12px] font-light text-[#4b4b4b] italic">
        {data && totalPages > 1 ? (
          <>
            Showing <span className="font-bold">{users.length}</span> of{" "}
            <span className="font-bold">{totalEntries}</span> {roleDisplayLabel}{" "}
            {`(Page ${page} of ${totalPages})`}
          </>
        ) : data && totalPages === 1 ? (
          <>
            Showing <span className="font-bold">{users.length}</span> {roleDisplayLabel}
          </>
        ) : (
          <>
            Showing <span className="font-bold">0</span> {roleDisplayLabel}
          </>
        )}
      </h2>

      {isFetching ? (
        <p>Loading...</p>
      ) : (
        <div className="overflow-y-auto pr-3">
          {users?.map((user) => (
            <UserCard key={user._id} user={user} role={role} />
          ))}
          {/* pagination */}
          {totalPages > 1 && (
            <Pagination
              count={totalPages}
              page={page}
              onChange={handlePageChange}
              className="mt-5 flex justify-center"
            />
          )}
        </div>
      )}
    </>
  );
}
