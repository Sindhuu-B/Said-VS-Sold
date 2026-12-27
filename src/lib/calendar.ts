import { addDays } from "./deadlines.js";

/** A calendar file with an all-day event on the last date, and an alert three days before. */
export function calendarFile(last: string, what: string, stamp = new Date()): string {
  const d = (s: string) => s.replace(/-/g, "");
  const safe = what.replace(/[\\;,]/g, (c) => "\\" + c).replace(/\r?\n/g, " ");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Said vs Sold//EN", "BEGIN:VEVENT", `UID:${d(last)}-${stamp.getTime()}@said-vs-sold`,
    `DTSTAMP:${stamp.toISOString().replace(/[-:]|\.\d{3}/g, "")}`, `DTSTART;VALUE=DATE:${d(last)}`, `DTEND;VALUE=DATE:${d(addDays(last, 1))}`, `SUMMARY:${safe}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${safe}`, "TRIGGER:-P3D", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
