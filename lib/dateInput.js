// Value for an <input type="date">. A Postgres DATE arrives as a Date set to midnight in the
// server's own time zone. On a UTC server (Vercel) that is 00:00 UTC, so the UTC day is the stored
// one wherever the admin's browser is. On a server east of UTC (a local machine in UK summer time)
// it is an evening UTC time on the previous day, so the local day is the stored one. Getting this
// wrong moves the date back a day every time the form is saved.
export function toDateInputValue(value) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const utcMidnight = date.getUTCHours() === 0 && date.getUTCMinutes() === 0 && date.getUTCSeconds() === 0;
  if (utcMidnight) return date.toISOString().slice(0, 10);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
