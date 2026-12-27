import { useEffect, useRef, useState } from "react";
import { loadCases, MAX_CASES, storeCases, type SavedCase } from "./lib/cases";
import { today } from "./lib/deadlines";
import { check } from "./lib/engine";
import type { CaseInput, Report } from "./lib/types";
import { Cases } from "./ui/Cases";
import { Checker } from "./ui/Checker";
import { Home } from "./ui/Home";
import { How } from "./ui/How";
import { Result } from "./ui/Result";
import type { View } from "./ui/shared";

const EMPTY: CaseInput = { kind: "insurance", pitch: "", papers: "", received: "" };
const VIEWS: View[] = ["home", "check", "result", "cases", "how"];
interface Kept { view: View; input: CaseInput; report: Report | null; caseId: string }
interface Hot { ready?: (f: (d: Partial<Kept>) => void) => void; snapshot?: (f: () => Kept) => void }

export function App() {
  const [view, setView] = useState<View>("home");
  const [input, setInput] = useState<CaseInput>(EMPTY);
  const [report, setReport] = useState<Report | null>(null);
  const [caseId, setCaseId] = useState("");
  const [cases, setCases] = useState<SavedCase[]>(loadCases);
  const kept = useRef<Kept>({ view, input, report, caseId });
  kept.current = { view, input, report, caseId };

  useEffect(() => {
    const show = () => { const v = location.hash.slice(1) as View; setView(VIEWS.includes(v) && (v !== "result" || kept.current.report) ? v : "home"); };
    addEventListener("hashchange", show); show();
    const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;
    hot?.snapshot?.(() => kept.current);
    hot?.ready?.((d) => { if (d?.input) { setInput(d.input); setReport(d.report ?? null); setCaseId(d.caseId ?? ""); setView(d.view ?? "home"); } });
    return () => removeEventListener("hashchange", show);
  }, []);

  const go = (v: View) => { setView(v); if (location.hash.slice(1) !== v) location.hash = v; scrollTo(0, 0); };
  const run = (c: CaseInput) => { const r = check(c); setInput(c); setReport(r); setCaseId(""); kept.current.report = r; go("result"); };
  const change = (l: SavedCase[]) => { setCases(l); return storeCases(l); };
  const start = () => { setInput(EMPTY); go("check"); };

  function save(): string {
    if (!report) return "";
    if (cases.length >= MAX_CASES) return `You can save up to ${MAX_CASES} cases. Delete one first.`;
    const id = crypto.randomUUID();
    const c: SavedCase = { id, name: `${input.kind === "loan" ? "Loan" : "Insurance policy"} ${cases.length + 1}`, input, report, stage: 0, savedAt: today(), notes: "" };
    if (!storeCases([...cases, c])) return "This browser would not save the case. Copy your letter instead.";
    setCases([...cases, c]); setCaseId(id);
    return "Saved in this browser. Find it under My cases.";
  }
  const update = (r: Report) => { setReport(r); if (caseId) change(cases.map((c) => (c.id === caseId ? { ...c, report: r } : c))); };
  const nav = (v: View, label: string) => <button className="nav" aria-current={view === v ? "page" : undefined} onClick={() => go(v)}>{label}</button>;
  return (
    <>
      <header className="bar"><div className="wrap"><button className="logo" onClick={() => go("home")} aria-label="Said vs Sold, home">Said vs <i>Sold</i></button>
        <nav aria-label="Main">{nav("cases", cases.length ? `My cases (${cases.length})` : "My cases")}{nav("how", "How it works")}</nav></div></header>
      {view === "home" && <Home start={start} run={run} />}
      {view === "check" && <Checker input={input} setInput={setInput} run={run} />}
      {view === "result" && report && <Result key={input.pitch + input.papers} input={input} report={report} setReport={update} edit={() => go("check")} saved={cases.some((c) => c.id === caseId)} save={save} />}
      {view === "cases" && <Cases list={cases} change={change} start={start} open={(c) => { setInput(c.input); setReport(c.report); setCaseId(c.id); kept.current.report = c.report; go("result"); }} />}
      {view === "how" && <How start={start} />}
      <footer><div className="wrap"><p className="note">Said vs Sold compares text. It can miss things and it is not legal or financial advice. Read your papers before you act.</p></div></footer>
    </>
  );
}
