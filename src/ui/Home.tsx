import { ArrowRight, Banknote, CalendarClock, FileSearch, HandCoins, Landmark, LockKeyhole, MailCheck, Percent, ShieldCheck, Undo2 } from "lucide-react";
import { SAMPLES, sampleInput } from "../lib/samples";
import type { CaseInput } from "../lib/types";

const FINDS = [
  { i: Landmark, t: "“Just like an FD”", d: "Insurance described as a deposit" },
  { i: Percent, t: "“Guaranteed returns”", d: "Returns the policy doesn't promise" },
  { i: CalendarClock, t: "“Only 5 years”", d: "More years of payments than you were told" },
  { i: Undo2, t: "“Withdraw anytime”", d: "Lock-ins and losses for leaving early" },
  { i: ShieldCheck, t: "“Insurance is compulsory”", d: "Optional cover pushed with a loan" },
  { i: HandCoins, t: "“No charges”", d: "Fees and add-ons inside the papers" },
];

export function Home({ start, run }: { start: () => void; run: (c: CaseInput) => void }) {
  return (
    <main>
      <section className="hero"><div className="wrap">
        <div className="lead">
          <h1>Check what you were told against what you signed</h1>
          <p>Bought insurance or a loan in India? See each promise next to the exact clause, and how long you have to act.</p>
          <div className="acts"><button className="main" onClick={start}>Check my papers <ArrowRight size={20} aria-hidden /></button><button className="onDark" onClick={() => run(sampleInput(SAMPLES[0]!))}>See an example</button></div>
          <p className="safe"><LockKeyhole size={17} aria-hidden /> Your papers stay on your device</p>
        </div>
        <div className="scene" role="img" aria-label="A chat says pay for only 5 years. The policy says 12 years.">
          <div className="paper"><b>Policy schedule</b><i style={{ width: "72%" }} /><i style={{ width: "88%" }} /><p>You pay for<br /><mark>12 years</mark></p><i style={{ width: "64%" }} /><p>Bonuses are<br /><mark>not guaranteed</mark></p><i style={{ width: "92%" }} /><i style={{ width: "50%" }} /></div>
          <div className="phone"><span>Relationship manager</span><p>This is just like an FD, ma'am</p><p className="hot">Pay for only 5 years</p><p className="hot">Guaranteed 9% returns</p><p className="me">Sounds good</p></div>
        </div>
      </div></section>

      <section className="wrap band">
        <h2>What it looks for</h2>
        <div className="finds">{FINDS.map(({ i: I, t, d }) => <div key={t}><I size={26} aria-hidden /><h3>{t}</h3><p>{d}</p></div>)}</div>
      </section>

      <section className="stat"><div className="wrap">
        <div className="big">26,667</div>
        <div><h2>complaints about unfair selling of life insurance in one year</h2><p>That is about 1 in 5 of all complaints against life insurers in 2024-25, up 14% from the year before. Source: IRDAI Annual Report 2024-25, as reported in the press.</p></div>
      </div></section>

      <section className="wrap band">
        <h2>From doubt to a letter in three steps</h2>
        <ol className="three">
          <li><FileSearch size={28} aria-hidden /><h3>Add both sides</h3><p>Paste the chat and add your policy or loan papers.</p></li>
          <li><Banknote size={28} aria-hidden /><h3>See the differences</h3><p>Each promise appears beside the clause it relates to.</p></li>
          <li><MailCheck size={28} aria-hidden /><h3>Act in time</h3><p>Get your last date, the steps, and a letter to send.</p></li>
        </ol>
      </section>

      <section className="wrap band try">
        <h2>Try a made-up case</h2>
        <div className="cards">{SAMPLES.map((s) => <button key={s.id} onClick={() => run(sampleInput(s))}><b>{s.name}</b><span>{s.note}</span><ArrowRight size={20} aria-hidden /></button>)}</div>
      </section>
    </main>
  );
}
