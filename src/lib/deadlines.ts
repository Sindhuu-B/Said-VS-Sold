import type { Kind } from "./types.js";

export const RBI_START = "2027-01-01";
const DAY = 86_400_000;
const utc = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return Date.UTC(y!, m! - 1, d!); };
export const addDays = (iso: string, n: number) => new Date(utc(iso) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / DAY);
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
export const nice = (iso: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(utc(iso));
export const validDate = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso) && !Number.isNaN(utc(iso)) && new Date(utc(iso)).toISOString().slice(0, 10) === iso;

export interface Deadline { last: string; left: number; open: boolean; title: string; note: string; rbi: string }

/** Insurance: IRDAI free-look, 30 days from receipt. Loan: RBI default complaint window, 30 days from receiving signed terms. */
export function deadline(kind: Kind, received: string, now = today()): Deadline {
  const last = addDays(received, 30);
  const left = daysBetween(now, last);
  const newRules = received >= RBI_START;
  return {
    last, left, open: left >= 0,
    title: kind === "insurance" ? "to cancel the policy" : "to complain to the bank",
    note: kind === "insurance"
      ? "Insurance rules give you 30 days from receiving the policy to cancel. The insurer can deduct the cost of cover for the days used, medical tests and stamp duty."
      : "RBI's new rules let you complain within 30 days of getting the signed papers, unless another regulator sets a different limit.",
    rbi: newRules
      ? "RBI's mis-selling rules for banks apply from 1 January 2027. If the bank finds you were mis-sold, it must refund the full amount."
      : "RBI's new mis-selling rules start on 1 January 2027. You got your papers before that, so the refund rule may not cover you. You can still complain.",
  };
}
