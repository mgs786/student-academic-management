import Select from "react-select";

export default function SelectFilter({ label, options, value, onChange, placeholder }) {
  return (
    <div>
      <p className="text-[12px]">{label}:</p>
      <Select
        options={options}
        className="w-[140px] text-[12px]"
        placeholder={placeholder}
        value={value}
        onChange={(selectedOption) => onChange(selectedOption)}
        isClearable
        styles={{
          control: (base) => ({
            ...base,
            height: 26,
            minHeight: 26,
          }),
          valueContainer: (base) => ({
            ...base,
            height: "26px",
            padding: "0 6px",
          }),
          indicatorsContainer: (base) => ({
            ...base,
            height: "26px",
          }),
          placeholder: (base) => ({
            ...base,
            whiteSpace: "nowrap",
            overflow: "hidden",
            maxWidth: "100%",
          }),
        }}
      ></Select>
    </div>
  );
}
