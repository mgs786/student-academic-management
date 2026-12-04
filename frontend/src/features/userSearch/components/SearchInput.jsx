export default function SearchInput({ label, value, onChange }) {
  return (
    <div>
      <p className="text-[12px]">{label}:</p>
      <input
        type="text"
        className="h-[26px] w-[110px] rounded-md border p-1.5 text-[12px]"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
