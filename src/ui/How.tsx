import { PREVIEW } from "./shared";
const QA: [string, string][] = [
  ["Do you upload my papers?", "No. The comparison runs in your browser. If the site owner turns on the AI check, text is sent only when you press that button, with ID, phone and account numbers hidden first."],
  ["What do you save?", "Nothing, unless you choose Save case. Saved cases stay in this browser and you can delete them at any time."],
  ["Does it use AI to decide?", "The main check uses written rules, so the same papers always give the same answer. The optional AI check can only add a point if both of its quotes are found word for word in your text."],
  ["Can it be wrong?", "Yes. It compares text and can miss unusual wording. It can't tell who is right or prove what was said on a call. Read the clause before you act."],
  ["Can it read photos and scans?", PREVIEW ? "The full app can. This preview reads PDFs with text, text files and pasted text." : "Yes, in English. Use a sharp, straight photo and check the text it reads. Scanned PDFs can have up to 10 pages."],
  ["What does Irys do here?", "Irys Blackboard keeps each promise and clause as linked evidence. Irys Stateful Swarms can study a long case from a ready-made folder. Irys on the web gives a second opinion to compare with other AI tools."],
  ["Which rules does it use?", "IRDAI's 2024 policyholder rules give 30 days from receiving a policy to cancel it. RBI's 2026 rules on responsible selling by banks apply from 1 January 2027."],
];
export function How({ start }: { start: () => void }) {
  return <main className="wrap band how"><div><h1>How it works</h1><p>We pick out claims about money, time, risk and conditions. Then we look for the matching line in your papers and show you both.</p><button className="main" onClick={start}>Check my papers</button></div>
    <div>{QA.map(([q, a], i) => <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}</div></main>;
}
