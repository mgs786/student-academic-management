import Select from "react-select";

export default function TermDropdown({ value, onChange }) {
  const terms = ["Fall 2025", "Winter 2025", "Spring 2026"];
  const termOptions = terms.map((term) => {
    const termSplit = term.split(" ");

    return {
      value: { semester: termSplit[0].toLowerCase(), year: Number(termSplit[1]) },
      label: term,
    };
  });

  return (
    <>
      <div>
        <Select
          options={termOptions}
          value={value}
          onChange={onChange}
          className="mb-4 text-[12px]"
          placeholder="Select term..."
        ></Select>
      </div>
    </>
  );
}
