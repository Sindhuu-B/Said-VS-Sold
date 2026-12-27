import { FolderOpen, Trash2 } from "lucide-react";
import { useState } from "react";
import { STAGES, type SavedCase } from "../lib/cases";
import { deadline, nice } from "../lib/deadlines";

export function Cases({ list, change, open, start }: { list: SavedCase[]; change: (l: SavedCase[]) => void; open: (c: SavedCase) => void; start: () => void }) {
  const [sure, setSure] = useState("");
  const edit = (id: string, p: Partial<SavedCase>) => change(list.map((c) => (c.id === id ? { ...c, ...p } : c)));
  const sorted = [...list].sort((a, b) => Number(a.stage === 4) - Number(b.stage === 4) || a.input.received.localeCompare(b.input.received));
  return (
    <main className="wrap band cases">
      <h1>My cases</h1>
      {!list.length ? <div className="empty"><FolderOpen size={44} aria-hidden /><h2>No saved cases yet</h2><p>After a check, choose Save case to track your letter and time limit here.</p><button className="main" onClick={start}>Check my papers</button></div> : <>
        <p className="hint">Saved only in this browser. Anyone who uses this device can see them.</p>
        {sorted.map((c) => { const d = deadline(c.input.kind, c.input.received), n = c.report.findings.filter((f) => f.status === "different").length; return (
          <article className="item" key={c.id}>
            <header><div className="field grow"><label className="sr" htmlFor={`n-${c.id}`}>Case name</label><input id={`n-${c.id}`} className="name" maxLength={80} value={c.name} onChange={(e) => edit(c.id, { name: e.target.value })} /></div>
              <p className={c.stage < 4 && d.open && d.left <= 7 ? "bad" : "hint"}>{c.stage === 4 ? "Closed" : d.open ? `${d.left} ${d.left === 1 ? "day" : "days"} left, until ${nice(d.last)}` : `Time limit ended ${nice(d.last)}`}</p></header>
            <div className="stages" role="group" aria-label="Progress">{STAGES.map((s, i) => <button key={s} aria-pressed={c.stage === i} className={i <= c.stage ? "past" : ""} onClick={() => edit(c.id, { stage: i })}>{s}</button>)}</div>
            <div className="field"><label htmlFor={`t-${c.id}`}>Notes</label><textarea id={`t-${c.id}`} className="short" rows={2} maxLength={2000} value={c.notes} onChange={(e) => edit(c.id, { notes: e.target.value })} placeholder="Complaint number, who you spoke to, dates" /></div>
            <div className="acts"><button onClick={() => open(c)}>Open result</button><span className="hint grow">{n} {n === 1 ? "difference" : "differences"} found</span>
              {sure === c.id ? <><button className="danger" onClick={() => change(list.filter((x) => x.id !== c.id))}>Delete for good</button><button onClick={() => setSure("")}>Keep</button></> : <button className="link" onClick={() => setSure(c.id)}><Trash2 size={17} aria-hidden />Delete</button>}</div>
          </article>); })}
        {list.length > 1 && <div className="acts">{sure === "all" ? <><button className="danger" onClick={() => { change([]); setSure(""); }}>Delete all {list.length} cases</button><button onClick={() => setSure("")}>Keep</button></> : <button className="link" onClick={() => setSure("all")}>Delete all cases</button>}</div>}
      </>}
    </main>
  );
}
