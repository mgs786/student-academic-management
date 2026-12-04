export default function AcademicCalendar({ calendar }) {
  function formatEventName(name) {
    let newName = name.replaceAll("_", " ");
    newName = newName.replace(/\b\w/g, (c) => c.toUpperCase());
    return newName;
  }

  function formatDate(dateValue) {
    const date = new Date(dateValue);

    const month = date.toLocaleString("default", { month: "long" }).toUpperCase();
    const day = date.getDate().toString().padStart(2, "0");
    const year = date.getFullYear();

    return `${month} ${day}, ${year}`;
  }

  return (
    <>
      <div className="flex w-[30%] flex-col">
        <div className="mt-10 border-b">
          <h2 className="text-[15px]">ACADEMIC CALENDAR</h2>
        </div>

        <div className="overflow-y-auto">
          {Object.entries(calendar).map(([event, date]) => (
            <div key={event} className="mt-3 rounded-md border p-3">
              <p className="text-[11px] font-semibold text-[#6B000D]">{formatDate(date)}</p>
              <p className="text-[15px]">{formatEventName(event)}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
