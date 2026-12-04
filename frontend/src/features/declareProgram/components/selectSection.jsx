export default function SelectSection({ selectType, setSelectType }) {
  return (
    <>
      <div className="rounded-full bg-[#6B000d] text-[14px] p-1 pl-2 mb-2 text-white">
        <p className="ml-2">What would you like to add/drop?</p>
      </div>

      <fieldset className="space-y-4 ml-[2%]">
        <legend className="sr-only">Add/Drop options</legend>

        <label className="flex cursor-pointer items-center">
          <input
            type="radio"
            name="adddrop"
            className="h-4 w-4 shrink-0 rounded-full border-2 border-gray-300 accent-[#6B000d] checked:border-[#6B000d]"
            checked={selectType === 1}
            onChange={() => setSelectType(1)}
          />
          <span className="ml-3 block text-sm text-gray-900">Add a major</span>
        </label>

        <label className="flex cursor-pointer items-center">
          <input
            type="radio"
            name="adddrop"
            className="h-4 w-4 shrink-0 rounded-full border-2 border-gray-300 accent-[#6B000d] checked:border-[#6B000d]"
            checked={selectType === 3}
            onChange={() => setSelectType(3)}
          />
          <span className="ml-3 block text-sm text-gray-900">Drop a major</span>
        </label>

        <label className="flex cursor-pointer items-center">
          <input
            type="radio"
            name="adddrop"
            className="h-4 w-4 shrink-0 rounded-full border-2 border-gray-300 accent-[#6B000d] checked:border-[#6B000d]"
            checked={selectType === 2}
            onChange={() => setSelectType(2)}
          />
          <span className="ml-3 block text-sm text-gray-900">Add a minor</span>
        </label>

        <label className="flex cursor-pointer items-center">
          <input
            type="radio"
            name="adddrop"
            className="h-4 w-4 shrink-0 rounded-full border-2 border-gray-300 accent-[#6B000d] checked:border-[#6B000d]"
            checked={selectType === 4}
            onChange={() => setSelectType(4)}
          />
          <span className="ml-3 block text-sm text-gray-900">Drop a minor</span>
        </label>
      </fieldset>
    </>
  );
}