export default function Header({ showPreviousSemesters, setShowPreviousSemesters }) {
  return (
    <>
      <h2 className="text-[15px]">CLASS SCHEDULE PLANNING</h2>
      <div className="flex items-center gap-4">
        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            className="sr-only peer"
            aria-label="Show previous semesters"
            checked={showPreviousSemesters}
            onChange={(e) => setShowPreviousSemesters(e.target.checked)}
          />
          <span
            className="relative h-[18px] w-[32px] rounded-full transition-colors
            bg-gray-300 peer-checked:bg-[#6B000d]
            after:absolute after:left-0.5 after:top-0.5 after:h-[14px] after:w-[14px]
            after:rounded-full after:bg-white after:shadow
            after:transition-transform after:duration-200
            peer-checked:after:translate-x-[14px]">
          </span>
        </label>
        <h2 className="text-[12px]">Show Previous Semesters</h2>
      </div>
    </>
  );
}
