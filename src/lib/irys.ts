import type { CaseInput, Report } from "./types.js";

/** Shapes accepted by bb_add_entries and bb_add_signal in Irys Blackboard MCP 0.2.x. */
export interface IrysEntry {
  key: string;
  type: "observation" | "analysis" | "gap";
  label: string;
  content: string;
  source?: { document: "promises" | "papers"; section: string; evidence: string };
  confidence: number;
  tags: string[];
  contradicts?: string[];
  supports?: string[];
}
export interface IrysBoard {
  task: string;
  documents: { key: "promises" | "papers"; name: string; text: string }[];
  entries: IrysEntry[];
  signals: { type: "question" | "contradiction_resolution" | "source_gap"; content: string; priority: "medium" | "high"; origin: string }[];
}

/** Turns a report into Irys evidence: each promise and clause is a sourced entry, linked by supports or contradicts. */
export function toIrysBoard(input: CaseInput, report: Report): IrysBoard {
  const entries: IrysEntry[] = [];
  const signals: IrysBoard["signals"] = [];
  for (const f of report.findings) {
    const said = `said-${f.id}`, sold = `sold-${f.id}`;
    entries.push({ key: said, type: "observation", label: `Told: ${f.title}`, content: f.said.text, source: { document: "promises", section: f.said.where, evidence: f.said.text }, confidence: 1, tags: ["promise", f.status] });
    if (f.sold) {
      entries.push({
        key: sold, type: "observation", label: `Papers: ${f.title}`, content: f.sold.text,
        source: { document: "papers", section: f.sold.where, evidence: f.sold.text }, confidence: 1, tags: ["clause", f.status],
        ...(f.status === "different" ? { contradicts: [said] } : f.status === "matches" ? { supports: [said] } : {}),
      });
      entries.push({ key: `why-${f.id}`, type: "analysis", label: f.title, content: f.why, confidence: f.status === "check" ? 0.6 : 0.85, tags: [f.status], supports: [sold] });
    } else {
      entries.push({ key: `gap-${f.id}`, type: "gap", label: `Missing: ${f.title}`, content: f.why, confidence: 0.7, tags: ["missing"] });
    }
    if (f.status !== "matches") signals.push({ type: f.status === "missing" ? "source_gap" : f.status === "different" ? "contradiction_resolution" : "question", content: f.ask, priority: f.status === "different" ? "high" : "medium", origin: said });
  }
  for (const [i, a] of report.addOns.entries()) entries.push({ key: `addon-${i}`, type: "observation", label: `Add-on: ${a.name}`, content: a.quote.text, source: { document: "papers", section: a.quote.where, evidence: a.quote.text }, confidence: 1, tags: ["add-on", a.mentioned ? "mentioned" : "not-mentioned"] });
  return {
    task: `Compare what the buyer was told with the ${input.kind === "loan" ? "loan papers" : "policy papers"}. Every conclusion must cite both sources.`,
    documents: [{ key: "promises", name: "What the buyer was told", text: input.pitch }, { key: "papers", name: "What the buyer signed", text: input.papers }],
    entries, signals,
  };
}

/** The same question for every AI tool, so a comparison is fair. */
export const FAIR_PROMPT = `You have two documents. "Promises" is what a seller told a buyer. "Papers" is what the buyer signed.
List every promise. For each one give: the exact quote, the exact clause it relates to with its clause number, and one label: different, matches, missing, or check.
Do not guess. If the papers do not cover a promise, label it missing.`;
