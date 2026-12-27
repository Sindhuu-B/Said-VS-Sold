import { validDate } from "./deadlines.js";
import type { CaseInput, Report } from "./types.js";

export const STAGES = ["Checked", "Letter sent", "Reply received", "Taken further", "Closed"] as const;
export interface SavedCase { id: string; name: string; input: CaseInput; report: Report; stage: number; savedAt: string; notes: string }

const KEY = "said-vs-sold:cases:v1";
export const MAX_CASES = 20;

const isCase = (c: SavedCase) =>
  !!c && typeof c.id === "string" && typeof c.name === "string" && typeof c.notes === "string" && Number.isInteger(c.stage) && c.stage >= 0 && c.stage < STAGES.length &&
  !!c.input && (c.input.kind === "insurance" || c.input.kind === "loan") && typeof c.input.pitch === "string" && typeof c.input.papers === "string" && validDate(c.input.received) &&
  Array.isArray(c.report?.findings) && Array.isArray(c.report.addOns) && Array.isArray(c.report.untold);

/** Reads saved cases. Damaged entries are ignored instead of breaking the page. */
export function loadCases(store: Pick<Storage, "getItem"> = localStorage): SavedCase[] {
  try {
    const list: unknown = JSON.parse(store.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? (list as SavedCase[]).filter(isCase).slice(0, MAX_CASES) : [];
  } catch { return []; }
}
/** Returns false when the browser refuses, for example in private mode or when storage is full. */
export function storeCases(list: SavedCase[], store: Pick<Storage, "setItem" | "removeItem"> = localStorage): boolean {
  try { if (list.length) store.setItem(KEY, JSON.stringify(list.slice(0, MAX_CASES))); else store.removeItem(KEY); return true; } catch { return false; }
}
