/**
 * Converts ISO timestamp to "Month DD, YYYY HH:MM AM/PM" (e.g., "OCTOBER 22, 2025 12:00 PM").
 *
 * @param {String} isoTimestamp
 */
export function formatDate(isoTimestamp) {
  const date = new Date(isoTimestamp);

  const parts = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(date);

  const month = parts.find((p) => p.type === "month").value.toUpperCase();
  const day = parts.find((p) => p.type === "day").value;
  const year = parts.find((p) => p.type === "year").value;
  const hour = parts.find((p) => p.type === "hour").value;
  const minute = parts.find((p) => p.type === "minute").value;
  const dayPeriod = parts.find((p) => p.type === "dayPeriod").value.toUpperCase();

  // e.g., "OCTOBER 22, 2025 12:00 PM"
  return `${month} ${day}, ${year} ${hour}:${minute} ${dayPeriod}`;
}
