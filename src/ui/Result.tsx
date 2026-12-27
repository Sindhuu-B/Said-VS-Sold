import { Bookmark, BookmarkCheck, CalendarPlus, FileText, ListChecks, Mail, Network, Pencil, Printer } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { merge } from "../lib/ai";
import { calendarFile } from "../lib/calendar";
import { deadline, nice } from "../lib/deadlines";
import { FAIR_PROMPT, toIrysBoard } from "../lib/irys";
import { letter, type LetterType } from "../lib/letter";
import { SAMPLES } from "../lib/samples";
import { mask, rupees, toLines } from "../lib/text";
import type { CaseInput, Finding, Report, Status } from "../lib/types";
import { Copy, ICON, LABEL, PREVIEW, Save, Tag } from "./shared";

type Tab = "promises" | "next" | "letter" | "evidence";
interface Props { input: CaseInput; report: Report; setReport: (r: Report) => void; edit: () => void; saved: boolean; save: () => string }
const ALL: Status[] = ["different", "missing", "check", "matches"];

function headline(f: Finding[]) {
  const n = f.filter((x) => x.status === "different").length;
  if (n) return `${n} ${n === 1 ? "promise doesn't" : "promises don't"} match your papers`;
  if (!f.length) return "We found no promises we could check";
  if (f.some((x) => x.status !== "matches")) return "Some promises need a closer look";
  return f.length === 1 ? "The promise matches your papers" : `All ${f.length} promises match your papers`;
}

export function Result({ input, report, setReport, edit, saved, save }: Props) {
  const [tab, setTab] = useState<Tab>("promises");
  const [skip, setSkip] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const d = deadline(input.kind, input.received);
  const total = report.addOns.reduce((n, a) => n + a.amount, 0);
  const TABS = [["promises", "Promises", FileText], ["next", "What to do", ListChecks], ["letter", "Letter", Mail], ["evidence", "Evidence", Network]] as const;
  const keys = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const t = TABS[(TABS.findIndex((x) => x[0] === tab) + step + TABS.length) % TABS.length]![0];
    setTab(t); document.getElementById(`tab-${t}`)?.focus();
  };
  const used = Math.min(30, Math.max(0, 30 - d.left));
  return (
    <main>
      <div className="top"><div className="wrap">
        <div className="topline"><h1>{headline(report.findings)}</h1>
          <div className="acts"><button className="onDark" onClick={edit}><Pencil size={17} aria-hidden />Edit</button>
            <button className="onDark" disabled={saved} onClick={() => setMsg(save())}>{saved ? <BookmarkCheck size={17} aria-hidden /> : <Bookmark size={17} aria-hidden />}{saved ? "Saved" : "Save case"}</button></div></div>
        <p role="status" className="saveMsg">{msg}</p>
        <div className="figures">
          <div><p>{d.open ? <><b>{d.left}</b> {d.left === 1 ? "day" : "days"} left {d.title}</> : <><b>0</b> days left. It ended on {nice(d.last)}</>}</p>
            <div className="track" aria-hidden><i style={{ width: `${(used / 30) * 100}%` }} /></div></div>
          {report.findings.length > 0 && <div><p><b>{report.findings.length}</b> {report.findings.length === 1 ? "promise" : "promises"} checked</p>
            <div className="split-bar" aria-hidden>{ALL.map((s) => { const n = report.findings.filter((f) => f.status === s).length; return n ? <i key={s} className={s} style={{ flex: n }} /> : null; })}</div></div>}
          {total > 0 && <div><p><b>{rupees(total)}</b> in loan add-ons</p></div>}
        </div>
      </div></div>
      <div className="wrap">
        <div className="tabs" role="tablist" aria-label="Result" onKeyDown={keys}>{TABS.map(([t, n, I]) => <button key={t} id={`tab-${t}`} role="tab" aria-selected={tab === t} aria-controls="panel" tabIndex={tab === t ? 0 : -1} onClick={() => setTab(t)}><I size={18} aria-hidden />{n}</button>)}</div>
        <div className="res enter" key={tab} id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {tab === "promises" && <Promises input={input} report={report} setReport={setReport} skip={skip} setSkip={setSkip} />}
          {tab === "next" && <Next input={input} report={report} toLetter={() => { setTab("letter"); scrollTo(0, 0); }} />}
          {tab === "letter" && <Letter input={input} report={report} skip={skip} />}
          {tab === "evidence" && <Evidence input={input} report={report} />}
        </div>
      </div>
    </main>
  );
}

function Promises({ input, report, setReport, skip, setSkip }: Pick<Props, "input" | "report" | "setReport"> & { skip: string[]; setSkip: (s: string[]) => void }) {
  const [show, setShow] = useState<Status | "all">("all");
  const [active, setActive] = useState(report.findings.find((f) => f.sold)?.id ?? "");
  const list = report.findings.filter((f) => show === "all" || f.status === show);
  const doc = useRef<HTMLDivElement>(null);
  const lines = useMemo(() => toLines(input.papers), [input.papers]);
  const hit = (text: string) => report.findings.filter((f) => f.sold && (f.sold.text === text || (f.by === "ai" && text.includes(f.sold.text)) || f.sold.text.startsWith(text + " ")));
  const open = (id: string, jump: boolean) => {
    setActive(id);
    requestAnimationFrame(() => {
      const box = doc.current, el = box?.querySelector<HTMLElement>(`[data-ids~="${id}"]`);
      if (!box || !el) return;
      box.scrollTo({ top: el.offsetTop - box.clientHeight / 3, behavior: "smooth" });
      if (jump && box.getBoundingClientRect().top > innerHeight * 0.7) box.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  };
  return (
    <>
      {report.findings.length > 1 && <div className="filters" role="group" aria-label="Show">
        <button aria-pressed={show === "all"} onClick={() => setShow("all")}>All {report.findings.length}</button>
        {ALL.map((s) => { const n = report.findings.filter((f) => f.status === s).length; return n ? <button key={s} aria-pressed={show === s} onClick={() => setShow(s)}>{LABEL[s]} {n}</button> : null; })}
      </div>}
      <div className="desk">
        <div className="list">
          {!report.findings.length && <div className="item"><p>Add more of what the seller said, such as how long you pay, the returns, or the charges. Questions and your own messages are skipped.</p></div>}
          {list.map((f) => (
            <article className={`item ${active === f.id ? "on" : ""}`} key={f.id}>
              <header><h2>{f.title}</h2><Tag status={f.status} /></header>
              <div className="quotes"><div><small>You were told</small><p>“{f.said.text}”</p></div>
                <div><small>Your papers say{f.sold ? ` (${f.sold.where.toLowerCase()})` : ""}</small><p>{f.sold ? `“${f.sold.text}”` : "Nothing we could find"}</p></div></div>
              <p className="why">{f.why}</p>
              <div className="row">{f.sold && <button className="link" onClick={() => open(f.id, true)}>Show in my papers</button>}
                {f.status !== "matches" && <label className="pick"><input type="checkbox" checked={!skip.includes(f.id)} onChange={(e) => setSkip(e.target.checked ? skip.filter((x) => x !== f.id) : [...skip, f.id])} />Include in letter</label>}</div>
              {f.by === "ai" && <p className="note">Found by the AI check. Both quotes were confirmed in your text.</p>}
            </article>))}
        </div>
        <aside className="viewer"><h2>Your papers</h2>
          <div className="doc" ref={doc} tabIndex={0} aria-label="Text of your papers">{lines.slice(0, 3000).map((l) => { const h = hit(l.text); return h.length
            ? <button key={l.n} data-ids={h.map((f) => f.id).join(" ")} className={`mk ${h[0]!.status} ${h.some((f) => f.id === active) ? "on" : ""}`} onClick={() => { setShow("all"); setActive(h[0]!.id); }}>{l.text}</button>
            : <p key={l.n}>{l.text}</p>; })}</div>
          <p className="note">{lines.length > 3000 ? "Showing the first 3,000 lines. " : ""}Highlighted lines relate to a promise.</p></aside>
      </div>
      {report.addOns.length > 0 && <section className="item"><h2>Add-ons in your loan papers</h2>
        <ul className="lines">{report.addOns.map((a) => <li key={a.quote.where + a.name}><div>{a.name}<small>{a.quote.where}. {a.mentioned ? "Mentioned in what you added." : "Not mentioned in what you added."}</small></div><b className="n">{rupees(a.amount)}</b></li>)}</ul>
        <p className="note">From 1 January 2027, RBI rules say banks can't make you buy another company's product to get theirs.</p></section>}
      {report.untold.length > 0 && <section className="item"><h2>In your papers, but not in what you were told</h2>
        <ul className="lines">{report.untold.map((u) => <li key={u.title}><div><b>{u.title}</b><br />“{u.quote.text}”<small>{u.quote.where}</small></div></li>)}</ul></section>}
      <AiCheck input={input} report={report} setReport={setReport} />
    </>
  );
}

function AiCheck({ input, report, setReport }: Pick<Props, "input" | "report" | "setReport">) {
  const [on, setOn] = useState(false);
  const [state, setState] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!PREVIEW) fetch("/api/analyze").then((r) => r.json()).then((j: { ai?: boolean }) => setOn(j.ai === true)).catch(() => {}); }, []);
  if (!on) return null;
  async function ask() {
    setBusy(true); setState("");
    try {
      const r = await fetch("/api/analyze", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: input.kind, pitch: mask(input.pitch), papers: mask(input.papers) }) });
      const j = (await r.json()) as { findings?: Finding[]; error?: string };
      if (!r.ok || !j.findings) throw new Error(j.error ?? "The AI check is not available right now.");
      const clean = { ...report, findings: report.findings.filter((f) => f.by !== "ai") };
      const next = merge(clean, j.findings), added = next.findings.length - clean.findings.length;
      setReport(next);
      setState(added ? `Added ${added} more ${added === 1 ? "point" : "points"} above.` : "The AI check found nothing new.");
    } catch (e) { setState(e instanceof Error ? e.message : "The AI check is not available right now."); }
    setBusy(false);
  }
  return <section className="item"><h2>Look for more with AI</h2>
    <p>This sends your text to Google Gemini. We hide phone numbers, emails, PAN, Aadhaar and long account numbers first. Names may still be included.</p>
    <div className="acts"><button onClick={ask} disabled={busy}>{busy ? "Checking…" : "Send and check"}</button><span role="status">{state}</span></div></section>;
}

function Next({ input, report, toLetter }: { input: CaseInput; report: Report; toLetter: () => void }) {
  const d = deadline(input.kind, input.received), ins = input.kind === "insurance";
  const asks = report.findings.filter((f) => f.status !== "matches");
  const link = (u: string) => <a href={`https://${u}`} target="_blank" rel="noopener noreferrer">{u}</a>;
  return (
    <div className="desk even">
      <section className="item"><h2>What to do</h2>
        <ol className="timeline">
          <li><b>Save your proof today</b><p>Keep the chat, brochure and signed papers. Take screenshots that show dates.</p></li>
          <li><b>{d.open ? `Send your letter by ${nice(d.last)}` : "Send your complaint"}</b><p>{ins && d.open ? "To cancel, write to the insurance company before this date." : "Write to the bank or company."} Ask for a dated receipt.</p></li>
          {ins && <li><b>If the insurer doesn't fix it</b><p>Complain on IRDAI's Bima Bharosa site: {link("bimabharosa.irdai.gov.in")}</p></li>}
          <li><b>If a bank sold it and doesn't fix it in 30 days</b><p>Go to the RBI Ombudsman: {link("cms.rbi.org.in")}</p></li>
        </ol>
        <div className="acts"><button className="main" onClick={toLetter}>Write my letter</button>
          {d.open && !PREVIEW && <Save name="last-date.ics" type="text/calendar" text={calendarFile(d.last, ins ? "Last day to cancel my policy" : "Last day to complain about my loan")}><CalendarPlus size={18} aria-hidden />Add last date to calendar</Save>}</div>
      </section>
      <div className="list">
        <section className="item"><h2>Your time limit</h2><p>{d.note}</p><p>{d.rbi}</p></section>
        {asks.length > 0 && <section className="item"><h2>Ask for answers in writing</h2><ul className="dots">{asks.map((f) => <li key={f.id}>{f.ask}</li>)}</ul></section>}
      </div>
    </div>
  );
}

function Letter({ input, report, skip }: { input: CaseInput; report: Report; skip: string[] }) {
  const d = deadline(input.kind, input.received), canCancel = input.kind === "insurance" && d.open;
  const points = useMemo(() => report.findings.filter((f) => f.status !== "matches" && !skip.includes(f.id)), [report, skip]);
  const [type, setType] = useState<LetterType>(points.some((f) => f.status === "different") ? (canCancel ? "cancel" : "complain") : "ask");
  const [f, setF] = useState({ name: "", ref: "", seller: "" });
  const [edited, setEdited] = useState<string | null>(null);
  const text = edited ?? letter(type, input.kind, f, input.received, points, report.addOns);
  const TYPES: [LetterType, string][] = [...(canCancel ? [["cancel", "Cancel the policy"] as [LetterType, string]] : []), ["complain", "Make a complaint"], ["ask", "Ask questions"]];
  const field = (k: keyof typeof f, l: string) => <div className="field"><label htmlFor={`l-${k}`}>{l}</label><input id={`l-${k}`} autoComplete="off" maxLength={100} value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setEdited(null); }} /></div>;
  return (
    <div className="writer">
      <div className="item"><fieldset><legend>I want to</legend><div className="filters">{TYPES.map(([t, n]) => <button key={t} aria-pressed={type === t} onClick={() => { setType(t); setEdited(null); }}>{n}</button>)}</div></fieldset>
        {field("name", "Your name")}{field("ref", input.kind === "insurance" ? "Policy number" : "Loan account number")}{field("seller", type === "cancel" ? "Insurance company" : "Bank or company")}
        <p className="note">Changing these resets any edits you made to the letter.</p></div>
      <div className="list"><label htmlFor="letter" className="sr">Your letter</label>
        <textarea id="letter" className="letter" value={text} onChange={(e) => setEdited(e.target.value)} />
        <pre className="print" aria-hidden>{text}</pre>
        <div className="acts"><Copy text={text} main>Copy letter</Copy>{!PREVIEW && <button onClick={() => print()}><Printer size={18} aria-hidden />Print or save as PDF</button>}<Save text={text} name="letter.txt" /></div></div>
    </div>
  );
}

function Evidence({ input, report }: { input: CaseInput; report: Report }) {
  const json = useMemo(() => JSON.stringify(toIrysBoard({ ...input, pitch: mask(input.pitch), papers: mask(input.papers) }, report), null, 2), [input, report]);
  const sample = SAMPLES.find((s) => s.data.pitch === input.pitch && s.data.papers === input.papers);
  const LINK: Record<Status, string> = { different: "conflicts with", matches: "agrees with", check: "depends on", missing: "has no match" };
  return (
    <>
      <section className="item"><h2>Evidence map</h2><p>How each promise connects to a clause. This is the same structure we load into Irys.</p>
        <div className="map">{report.findings.map((f) => { const I = ICON[f.status]; return <div key={f.id} className={f.status}><div className="node">{f.said.text}</div><div className="wire"><span><I size={14} aria-hidden />{LINK[f.status]}</span></div><div className={`node ${f.sold ? "" : "gap"}`}>{f.sold ? f.sold.text : "No clause found"}</div></div>; })}</div></section>
      <div className="desk even">
        <section className="item"><h2>Irys Blackboard</h2><p>Irys is an AI platform for long documents. Its open-source Blackboard keeps every fact with its source, so another person or AI can check the reasoning.</p>
          {sample && !PREVIEW ? <a className="btn" href={`/irys/${sample.id}.html`} target="_blank" rel="noopener noreferrer">Open the Irys map</a> : <p>To see your own case as an Irys map, download the file and follow IRYS-GUIDE.md in the project.</p>}
          <div className="acts"><Copy text={json}>Copy evidence file</Copy><Save text={json} name="irys-evidence.json" type="application/json" /></div><p className="note">Phone numbers, emails and ID numbers are hidden in this file. Names are not.</p></section>
        <section className="item"><h2>Get a second opinion from Irys</h2><p>Start a new matter in Irys, add your two documents and paste this question. Ask other AI tools the same question to compare them fairly.</p>
          <details><summary>See the question</summary><p className="note pre">{FAIR_PROMPT}</p></details><div className="acts"><Copy text={FAIR_PROMPT}>Copy question</Copy></div></section>
      </div>
    </>
  );
}
