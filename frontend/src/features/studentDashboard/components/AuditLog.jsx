export default function AuditLog({ auditLog }) {
  // format date and time
  function formatDateTime(dateTimeString) {
    const dateObj = new Date(dateTimeString);

    const date = { year: "numeric", month: "long", day: "numeric", timeZone: "America/New_York" };

    const rawDate = dateObj.toLocaleDateString("en-US", date);

    const day = dateObj.toLocaleString("en-US", { day: "numeric", timeZone: "America/New_York" });
    const getOrdinal = (n) => {
      const s = ["th", "st", "nd", "rd"];
      const v = n % 100;
      return n + (s[(v - 20) % 10] || s[v] || s[0]);
    };

    const formattedDate = rawDate.replace(day, getOrdinal(Number(day)));

    const time = {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "America/New_York",
    };
    const formattedTime = dateObj.toLocaleTimeString("en-US", time);

    return { formattedDate, formattedTime };
  }

  // top 10 most recent entries displayed in dashboard
  const recentEntries = auditLog.slice(0, 10);

  return (
    <div>
      <div className="mt-10 border-b">
        <h2 className="text-[15px]">AUDIT LOG</h2>
      </div>

      <div className="h-[27vh] overflow-y-auto">
        {auditLog.length > 0 ? (
          recentEntries.map((entry) => {
            const { formattedDate, formattedTime } = formatDateTime(entry.createdAt);
            return (
              <div className="mt-2 rounded-md border px-3 py-2">
                <p className="text-[11px] text-[#6B000D]">
                  {formattedDate.toUpperCase()} {formattedTime} • {entry.placedBy.toUpperCase()}
                </p>
                <p className="pt-0.5 text-[14px]">{entry.actionDescription}</p>
              </div>
            );
          })
        ) : (
          <div className="flex h-[25vh] items-center justify-center text-[13px] text-[#6b000d]">
            No Entries
          </div>
        )}
      </div>
    </div>
  );
}
