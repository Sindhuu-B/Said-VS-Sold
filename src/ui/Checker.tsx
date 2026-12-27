import { ArrowLeft, ArrowRight, Banknote, Camera, CheckCircle2, FileUp, Plus, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LIMITS } from "../lib/ai";
import { CHIPS } from "../lib/chips";
import { today, validDate } from "../lib/deadlines";
import { check } from "../lib/engine";
import { toLines, toStatements } from "../lib/text";
import type { CaseInput } from "../lib/types";
import { PREVIEW } from "./shared";

const STEPS = ["What you bought", "What you were told", "What you signed"];
const ACCEPT = PREVIEW ? ".pdf,.txt,.md,application/pdf,text/plain" : ".pdf,.txt,.md,.jpg,.jpeg,.png,.webp,application/pdf,text/plain,image/*";

/** True when most of the text read from a photo is real words or numbers. Pictures of people or things give random characters. */
function looksReadable(text: string): boolean {
  const parts = text.split(/\s+/).filter(Boolean);
  const real = parts.filter((p) => {
    const w = p.replace(/^[^A-Za-z0-9₹]+|[^A-Za-z0-9%]+$/g, "");
    return (/^[A-Za-z][a-z'’-]{2,}$|^[A-Z]{3,}$/.test(w) && /[aeiouy]/i.test(w)) || /^(is|it|an|am|as|at|be|by|do|go|he|if|in|me|my|no|of|on|or|rs|so|to|up|us|we|fd)$/i.test(w) || /^[₹]?\d[\d,.:/-]+%?$|^\d%$/.test(w);
  });
  const size = (list: string[]) => list.reduce((n, p) => n + p.length, 0);
  return real.length >= 3 && size(real) / Math.max(1, size(parts)) >= 0.6;
}

export function Checker({ input, setInput, run }: { input: CaseInput; setInput: (c: CaseInput) => void; run: (c: CaseInput) => void }) {
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [file, setFile] = useState("");
  const [notice, setNotice] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const message = useRef<HTMLDivElement>(null);
  const latest = useRef(input);
  latest.current = input;
  useEffect(() => { title.current?.focus(); }, [step]);
  useEffect(() => { if (error || notice) message.current?.scrollIntoView({ block: "center" }); }, [error, notice]);
  const set = (p: Partial<CaseInput>) => { setInput({ ...latest.current, ...p }); setError(""); };
  const typed = (p: Partial<CaseInput>) => { set(p); setNotice(""); };
  const loan = input.kind === "loan";
  const heard = toStatements(input.pitch).length;
  const lines = toLines(input.papers).length;

  async function pick(f: File | undefined, to: "pitch" | "papers") {
    if (!f) return;
    setError(""); setNotice(""); setBusy("Reading your file…");
    try {
      const { readFile } = await import("../lib/files");
      const text = await readFile(f, setBusy);
      if (f.type.startsWith("image/") && !looksReadable(text)) throw new Error("This doesn't look like a chat or document. Please upload a clear screenshot or photo with readable English text.");
      if (to === "pitch" && !check({ kind: latest.current.kind, pitch: text, papers: "", received: "" }).findings.length) setNotice("We read this, but found no promises about money, time or charges. Check the text, or add what you were told.");
      if (to === "pitch") set({ pitch: `${latest.current.pitch}${latest.current.pitch ? "\n" : ""}${text}`.slice(0, LIMITS.pitch) });
      else if (text.length > 600_000) throw new Error("This file is too long. Add only the key pages.");
      else { set({ papers: text }); setFile(f.name); }
    } catch (e) { setError(e instanceof Error ? e.message : "We couldn't read that file."); }
    setBusy("");
  }
  function next() {
    if (step === 1 && !input.pitch.trim()) return setError("Add what you were told.");
    if (step === 2) {
      if (!input.papers.trim()) return setError("Add your papers.");
      if (!validDate(input.received)) return setError("Add the date you got the papers.");
      if (input.received > today()) return setError("That date is in the future. Please check it.");
      return run(input);
    }
    setError(""); setNotice(""); setStep(step + 1);
  }
  return (
    <main className="wrap flow">
      <ol className="progress">{STEPS.map((s, i) => <li key={s} className={i < step ? "done" : i === step ? "now" : ""} aria-current={i === step ? "step" : undefined}><span>{s}</span></li>)}</ol>
      <div className="card enter" key={step}>
        <h1 ref={title} tabIndex={-1}>{["What did you buy?", "What were you told?", "What did you sign?"][step]}</h1>
        {step === 0 && <div className="choice">
          <button aria-pressed={!loan} onClick={() => set({ kind: "insurance" })}><ShieldCheck size={34} aria-hidden /><b>Insurance policy</b><span>Life insurance, savings plan, ULIP or term plan</span></button>
          <button aria-pressed={loan} onClick={() => set({ kind: "loan" })}><Banknote size={34} aria-hidden /><b>Loan</b><span>Personal, home or other loan, with or without insurance added</span></button>
        </div>}
        {step === 1 && <>
          <p className="hint" id="h-pitch">Paste the WhatsApp chat, email or brochure text, or write what you remember. Add only what you were really told.</p>
          <div className="chips">{CHIPS[input.kind].map((c) => <button key={c} disabled={input.pitch.includes(c)} onClick={() => typed({ pitch: input.pitch.trimEnd() + (input.pitch.trim() ? "\n" : "") + c })}><Plus size={16} aria-hidden />{c.replace(/\.$/, "")}</button>)}</div>
          <textarea id="pitch" aria-label="What were you told?" aria-describedby="h-pitch" maxLength={LIMITS.pitch} rows={9} value={input.pitch} onChange={(e) => typed({ pitch: e.target.value })} placeholder={loan ? "The interest rate is 10.5%. Your EMI will be Rs. 10,747…" : "Pay for only 5 years. You get 9% every year…"} />
          <div className="under"><span>{heard ? `${heard} ${heard === 1 ? "statement" : "statements"} to check` : "Nothing added yet"}</span>
            {!PREVIEW && <label className="mini"><Camera size={18} aria-hidden />Add a chat screenshot<input type="file" accept="image/*" disabled={!!busy} onChange={(e) => { void pick(e.target.files?.[0], "pitch"); e.target.value = ""; }} /></label>}</div>
          {!PREVIEW && <p className="note">After adding a screenshot, delete any messages that you sent yourself.</p>}
        </>}
        {step === 2 && <>
          <label className={`drop ${file ? "ok" : ""}`} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void pick(e.dataTransfer.files[0], "papers"); }}>
            {file ? <CheckCircle2 size={34} aria-hidden /> : <FileUp size={34} aria-hidden />}
            <b>{file || `Add your ${loan ? "loan agreement or sanction letter" : "policy document"}`}</b>
            <span>{file ? `${lines} lines read. Choose again to replace it.` : PREVIEW ? "PDF or text file, up to 15 MB" : "PDF, photo, scan or text file, up to 15 MB"}</span>
            <input id="papers-file" aria-label="Choose your papers" type="file" accept={ACCEPT} disabled={!!busy} onChange={(e) => { void pick(e.target.files?.[0], "papers"); e.target.value = ""; }} />
          </label>
          <div className="field"><label htmlFor="papers">{file ? "Check the text we read" : "Or paste the text"}</label>
            <textarea id="papers" rows={6} value={input.papers} onChange={(e) => { set({ papers: e.target.value }); if (!e.target.value) setFile(""); }} /></div>
          <div className="field date"><label htmlFor="received">When did you get the papers?</label><input id="received" type="date" max={today()} value={input.received} onChange={(e) => set({ received: e.target.value })} /></div>
        </>}
        <div ref={message}><p role="alert" className="bad">{error}</p><p role="status" className={notice && !busy ? "why" : "hint"}>{busy || notice}</p></div>
        <div className="foot">
          {step > 0 ? <button onClick={() => { setError(""); setNotice(""); setStep(step - 1); }}><ArrowLeft size={18} aria-hidden />Back</button> : <span />}
          <button className="main" onClick={next} disabled={!!busy}>{step === 2 ? "Compare" : "Next"}<ArrowRight size={20} aria-hidden /></button>
        </div>
      </div>
    </main>
  );
}