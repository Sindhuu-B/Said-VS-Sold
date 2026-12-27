import type { AddOn, CaseInput, Finding, Kind, Line, Quote, Report, Status, Untold } from "./types.js";
import { moneys, percents, rupees, toLines, toStatements, where, years } from "./text.js";

interface Verdict { status: Status; line?: Line; why: string }
interface Rule {
  id: string;
  title: string;
  kinds: Kind[];
  said: (s: string) => boolean;
  judge: (s: string, lines: Line[]) => Verdict;
  ask: string;
}

const find = (lines: Line[], re: RegExp, not?: RegExp) => lines.find((l) => re.test(l.text) && !(not && not.test(l.text)));

/** Finds a value on the matching line, or on the next line when a table puts it there. */
function value(lines: Line[], re: RegExp, get: (s: string) => number[], not?: RegExp): { line: Line; v: number } | null {
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]!;
    const hit = re.exec(l.text);
    if (!hit || (not && not.test(l.text))) continue;
    const after = get(l.text.slice(hit.index));
    if (after.length) return { line: l, v: after[0]! };
    const next = lines[i + 1];
    if (next && next.text.length < 40) {
      const v = get(next.text);
      if (v.length) return { line: { ...l, text: `${l.text} ${next.text}` }, v: v[0]! };
    }
  }
  return null;
}

const none = (what: string): Verdict => ({ status: "missing", why: `We could not find ${what} in the papers you added. Ask for it in writing.` });
const close = (a: number, b: number, slack = 0.01) => Math.abs(a - b) <= Math.max(a, b) * slack;
const NIL = /\b(nil|zero|waived|no charges?|not applicable|rs\.? ?0\b|₹ ?0\b|0%)/i;
const ADDON = /insurance|insured|\bcover\b|policy|protect|shield|suraksha|kavach/i;

const RULES: Rule[] = [
  {
    id: "fd", title: "Same as a fixed deposit", kinds: ["insurance"],
    said: (s) => /\b(fd|fixed deposit|bank deposit|rd|recurring deposit)\b/i.test(s) && !/\bnot (an?|like|the same as) /i.test(s),
    judge: (_s, d) => {
      const l = find(d, /not an? (bank |fixed )*(deposit|fd)/i) ?? find(d, /unit[- ]linked|life insurance|insurance (plan|policy|product|contract)|endowment/i);
      return l ? { status: "different", line: l, why: "Your papers describe an insurance contract. It has different exit rules and risks from a fixed deposit." } : none("what kind of product this is");
    },
    ask: "Please confirm in writing whether this is a deposit or an insurance policy.",
  },
  {
    id: "guarantee", title: "Guaranteed returns", kinds: ["insurance"],
    said: (s) => /guarante|assured returns?|fixed returns?|risk[- ]?free|no risk/i.test(s) && !/(not|non|no)[ -]+guarante/i.test(s),
    judge: (s, d) => {
      const no = find(d, /(not|non|never)[ -]+(be )?guarante|no guarantee|subject to market|market[- ]linked|investment risk|depends? (up)?on .{0,40}(performance|bonus|surplus)/i);
      const yes = find(d, /guarante/i, /(not|non|no|never)[ -]+(be )?guarante/i);
      const pct = percents(s)[0];
      if (no && yes) return { status: "check", line: no, why: "Only part of the benefit is guaranteed. The rest can change." };
      if (no) return { status: "different", line: no, why: "Your papers say the return is not guaranteed." };
      if (yes && pct !== undefined && !d.some((l) => percents(l.text).includes(pct))) return { status: "check", line: yes, why: `A guarantee is mentioned, but the ${pct}% you were told is not written anywhere in the papers.` };
      if (yes) return { status: "matches", line: yes, why: "Your papers also use the word guaranteed for this benefit." };
      return none("any guarantee");
    },
    ask: "Please state in writing which amount is guaranteed and which is not.",
  },
  {
    id: "payterm", title: "How long you pay", kinds: ["insurance"],
    said: (s) => years(s).length > 0 && /\b(pay|paying|premiums?|invest|deposit|put in)\b/i.test(s),
    judge: (s, d) => {
      const m = /\b(pay|paying|premiums?|invest|deposit|put in)\b/i.exec(s)!;
      const told = years(s.slice(m.index))[0] ?? years(s)[0]!;
      const v = value(d, /premium[- ]pay(ing|ment)[- ](term|period)|pay (the )?premiums? for|premiums? (are|is) payable for|\bPPT\b/i, years);
      if (!v) return none("the number of years you must pay");
      return v.v === told
        ? { status: "matches", line: v.line, why: `Both say ${told} years.` }
        : { status: "different", line: v.line, why: `You were told ${told} years. Your papers say ${v.v} years.` };
    },
    ask: "Please confirm the total number of years I must pay.",
  },
  {
    id: "single", title: "One-time payment", kinds: ["insurance"],
    said: (s) => /one[- ]?time|single (premium|payment)|pay (only )?once|ek baar/i.test(s) && !/not (a )?(one|single)/i.test(s),
    judge: (_s, d) => {
      const no = find(d, /premium (payment )?(mode|frequency).{0,20}(annual|year|month|quarter)|(annual|yearly|monthly|regular) premium|premium[- ]pay(ing|ment)[- ](term|period).{0,12}\b([2-9]|\d\d)\b/i);
      if (no) return { status: "different", line: no, why: "Your papers ask for repeated payments, not one." };
      const yes = find(d, /single premium|one[- ]time premium/i);
      return yes ? { status: "matches", line: yes, why: "Your papers also show a single payment." } : none("how often you must pay");
    },
    ask: "Please confirm whether any further payment is due after the first.",
  },
  {
    id: "maturity", title: "When you get your money", kinds: ["insurance"],
    said: (s) => years(s).length > 0 && /(after|in|within|at the end of) (just |only )?(\d+|[a-z]+)[\s-]*(years?|yrs?)|matur/i.test(s) && /matur|\bback\b|double|withdraw|receive|take (it |out)|lump/i.test(s),
    judge: (s, d) => {
      const m = /(?:after|in|within|at the end of) (?:just |only )?((?:\d+|[a-z]+)[\s-]*(?:years?|yrs?))|matur.*/i.exec(s)!;
      const told = years(m[1] ?? m[0])[0] ?? years(s)[0]!;
      const v = value(d, /policy term|maturity (date|period|benefit|value)|term of the policy|benefit term/i, years);
      if (!v) return none("the date your money is due");
      return v.v === told
        ? { status: "matches", line: v.line, why: `Both say ${told} years.` }
        : { status: "different", line: v.line, why: `You were told ${told} years. Your papers say ${v.v} years.` };
    },
    ask: "Please confirm the exact date on which the full amount is payable to me.",
  },
  {
    id: "exit", title: "Taking money out early", kinds: ["insurance"],
    said: (s) => (/any ?time|whenever|no lock|kabhi bhi/i.test(s) && /withdraw|exit|take|close|break|surrender|money|lock|nikal|cancel/i.test(s)) || /no lock[- ]?in|fully liquid/i.test(s),
    judge: (_s, d) => {
      const l = find(d, /lock[- ]?in|surrender.{0,90}(only|after|less|lower|charge|deduct|loss|not|no |%)|(no|not).{0,40}(surrender|payable|refund).{0,60}(year|premium)/i, /no lock[- ]?in/i) ?? find(d, /surrender/i);
      if (l) return { status: "different", line: l, why: "Your papers limit early exit. You may wait, or get back less than you paid." };
      const yes = find(d, /no lock[- ]?in|withdraw(n|al)? at any time/i);
      return yes ? { status: "matches", line: yes, why: "Your papers also allow this." } : none("the rules for leaving early");
    },
    ask: "Please give me a year-by-year table of what I get back if I exit early.",
  },
  {
    id: "premium", title: "How much you pay", kinds: ["insurance"],
    said: (s) => moneys(s).length > 0 && /per (year|month|annum)|(a|every|each) (year|month)|yearly|monthly|annual|premium|har saal/i.test(s) && !/cover|sum assured/i.test(s),
    judge: (s, d) => {
      const told = moneys(s)[0]!;
      const v = value(d, /(annual(i[sz]ed)?|yearly|monthly|instal?lment|total|modal|regular|single)( \w+)? premium|premium (amount|payable)/i, moneys);
      if (!v) return none("the premium amount");
      const m1 = /month/i.test(s), m2 = /month/i.test(v.line.text);
      const a = m1 ? told * 12 : told, b = m2 ? v.v * 12 : v.v;
      if (close(a, b, 0.05)) return { status: "matches", line: v.line, why: a === b ? "The amounts match." : "The amounts are close. Tax can explain a small gap." };
      return { status: "different", line: v.line, why: `You were told ${rupees(told)}${m1 ? " a month" : ""}. Your papers show ${rupees(v.v)}${m2 ? " a month" : ""}.` };
    },
    ask: "Please confirm the exact amount due each time, including tax.",
  },
  {
    id: "cover", title: "Life cover amount", kinds: ["insurance"],
    said: (s) => moneys(s).length > 0 && /cover|sum assured|life insurance of|family (will )?gets?/i.test(s),
    judge: (s, d) => {
      const m = /cover|sum assured|life insurance of|family/i.exec(s)!;
      const all = moneys(s);
      const told = all.length === 1 ? all[0]! : moneys(s.slice(Math.max(0, m.index - 16)))[0] ?? all[0]!;
      const v = value(d, /sum assured|death benefit|life cover/i, moneys);
      if (!v) return none("the cover amount");
      return close(told, v.v) ? { status: "matches", line: v.line, why: `Both say ${rupees(told)}.` } : { status: "different", line: v.line, why: `You were told ${rupees(told)}. Your papers say ${rupees(v.v)}.` };
    },
    ask: "Please confirm the amount my family would receive.",
  },
  {
    id: "tax", title: "Tax-free money", kinds: ["insurance"],
    said: (s) => /tax[- ]?free|no tax|without tax/i.test(s),
    judge: (_s, d) => {
      const l = find(d, /\btax/i, /gst|goods and services|premium/i) ?? find(d, /tax (benefit|law|exempt)/i);
      if (!l) return none("anything about tax on your payout");
      return /subject to|prevailing|may change|as per|if|conditions?/i.test(l.text) || !/tax[- ]?free|exempt/i.test(l.text)
        ? { status: "check", line: l, why: "Tax treatment depends on conditions. It is not a flat promise." }
        : { status: "matches", line: l, why: "Your papers also say this." };
    },
    ask: "Please state the conditions for the payout to be tax-free.",
  },
  {
    id: "charges", title: "No charges", kinds: ["insurance"],
    said: (s) => /\b(no|zero|nil|without)\b.{0,20}\b(charges?|fees?|deductions?)\b/i.test(s),
    judge: (_s, d) => {
      const l = find(d, /(allocation|administration|mortality|management|surrender|discontinuance|switching)( \w+)? charges?/i, NIL);
      if (l) return { status: "different", line: l, why: "Your papers list charges taken from your money." };
      const yes = find(d, /charges?/i);
      return yes && NIL.test(yes.text) ? { status: "matches", line: yes, why: "Your papers also show no charge." } : none("a list of charges");
    },
    ask: "Please list every charge deducted from my money.",
  },
  {
    id: "compulsory", title: "Insurance is compulsory for the loan", kinds: ["loan"],
    said: (s) => ADDON.test(s) && /mandatory|compulsory|zaroori|\bmust\b|have to|required|need to (take|buy)|necessary|without .{0,60}(not|reject|won'?t|can'?t|cannot|delay)|(not|won'?t|can'?t|cannot) .{0,50}without/i.test(s) && !/not (mandatory|compulsory|required|necessary)/i.test(s),
    judge: (_s, d) => {
      const l = d.find((x) => ADDON.test(x.text) && /optional|voluntary|not (a |an )?(mandatory|compulsory|condition|pre-?condition|required)|own (choice|will)/i.test(x.text));
      if (l) return { status: "different", line: l, why: "You were told it was required. Your papers say it was your choice." };
      const yes = d.find((x) => ADDON.test(x.text) && /mandatory|compulsory|condition of|shall (take|obtain|maintain)/i.test(x.text));
      return yes ? { status: "check", line: yes, why: "Your papers also require it. Ask whether you may buy the cover from any company." } : none("any rule that makes the insurance compulsory");
    },
    ask: "Please show me the written rule that makes this insurance compulsory, or cancel it and refund the premium.",
  },
  {
    id: "rate", title: "Interest rate", kinds: ["loan"],
    said: (s) => percents(s).length > 0 && /interest|\brate\b|\broi\b|p\.?a\.?|loan at|per annum/i.test(s),
    judge: (s, d) => {
      const told = percents(s)[0]!;
      const v = value(d, /rate of interest|interest rate|\bROI\b|interest .{0,20}(at|@)/i, percents, /penal|overdue|default/i);
      if (!v) return none("the interest rate");
      return v.v === told ? { status: "matches", line: v.line, why: `Both say ${told}%.` } : { status: "different", line: v.line, why: `You were told ${told}%. Your papers say ${v.v}%.` };
    },
    ask: "Please confirm the interest rate and the annual percentage rate (APR) including all fees.",
  },
  {
    id: "fee", title: "No processing fee", kinds: ["loan"],
    said: (s) => /\b(no|zero|nil|free|waived?|without)\b.{0,25}\b(processing|file charge|fees?)\b|processing.{0,25}(free|waived?|zero|nil)/i.test(s) && !/foreclos|prepay|pre-?clos/i.test(s),
    judge: (_s, d) => {
      const l = find(d, /processing (fee|charge)s?/i);
      if (!l) return none("the processing fee");
      if (NIL.test(l.text)) return { status: "matches", line: l, why: "Your papers also show no processing fee." };
      const v = value(d, /processing (fee|charge)s?/i, (t) => [...moneys(t), ...percents(t)]);
      return v ? { status: "different", line: v.line, why: "Your papers show a processing fee." } : { status: "check", line: l, why: "A processing fee is mentioned without a clear amount." };
    },
    ask: "Please reverse the processing fee, as I was told there would be none.",
  },
  {
    id: "closure", title: "Closing the loan early", kinds: ["loan"],
    said: (s) => /clos|prepay|pre-?pay|foreclos|pay ?off|part[- ]?pay/i.test(s) && /any ?time|no |zero|free|without|nil/i.test(s),
    judge: (_s, d) => {
      const l = find(d, /foreclos|pre-?pay|pre-?clos/i);
      if (!l) return none("the rules for closing the loan early");
      if (NIL.test(l.text)) return { status: "matches", line: l, why: "Your papers also show no charge." };
      return percents(l.text).length || moneys(l.text).length || /not (be )?(allowed|permitted)|only after/i.test(l.text)
        ? { status: "different", line: l, why: "Your papers add a charge or a waiting period." }
        : { status: "check", line: l, why: "Early closure is mentioned. Check the conditions." };
    },
    ask: "Please confirm in writing what it costs to close the loan early.",
  },
  {
    id: "emi", title: "Monthly EMI", kinds: ["loan"],
    said: (s) => /\bemi\b/i.test(s) && moneys(s.slice(s.search(/\bemi\b/i))).length > 0,
    judge: (s, d) => {
      const told = moneys(s.slice(s.search(/\bemi\b/i)))[0]!;
      const v = value(d, /\bEMI\b|equated monthly|monthly instal/i, moneys);
      if (!v) return none("the EMI");
      return close(told, v.v) ? { status: "matches", line: v.line, why: "The amounts match." } : { status: "different", line: v.line, why: `You were told ${rupees(told)}. Your papers say ${rupees(v.v)}.` };
    },
    ask: "Please send me the full repayment schedule.",
  },
  {
    id: "disbursed", title: "Full loan amount in your account", kinds: ["loan"],
    said: (s) => /(full|entire|whole|complete) (\S+ ){0,3}(amount|loan|lakhs?|money)|no deductions?/i.test(s),
    judge: (_s, d) => {
      const net = value(d, /net (amount )?disburs\w*|amount (credited|disbursed|paid to)|disbursed to/i, moneys);
      const loan = value(d, /loan amount|sanctioned amount|amount sanctioned/i, moneys);
      if (!net) return none("the amount actually paid to you");
      if (!loan) return { status: "check", line: net.line, why: "Compare this with the loan you agreed to." };
      return net.v < loan.v
        ? { status: "different", line: net.line, why: `${rupees(loan.v - net.v)} was taken out before the money reached you. You pay interest on it.` }
        : { status: "matches", line: net.line, why: "The full amount was paid out." };
    },
    ask: "Please itemise every amount deducted before the loan was paid to me.",
  },
];

export function check(input: CaseInput): Report {
  const statements = toStatements(input.pitch);
  const lines = toLines(input.papers);
  const findings: Finding[] = [];
  for (const r of RULES) {
    if (!r.kinds.includes(input.kind)) continue;
    const said = statements.find((s) => r.said(s.text));
    if (!said) continue;
    const v = r.judge(said.text, lines);
    findings.push({ id: r.id, title: r.title, status: v.status, said, sold: v.line ? { text: v.line.text, where: where(v.line) } : null, why: v.why, ask: r.ask, by: "rules" });
  }
  return { findings: sortFindings(findings), addOns: input.kind === "loan" ? addOns(lines, statements) : [], untold: untold(input.kind, lines, findings) };
}

const ORDER: Status[] = ["different", "missing", "check", "matches"];
export const sortFindings = (f: Finding[]) => [...f].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));

function addOns(lines: Line[], statements: Quote[]): AddOn[] {
  const pitch = statements.map((s) => s.text).join(" ");
  const out: AddOn[] = [];
  for (const l of lines) {
    if (!/insurance|protect|shield|suraksha|kavach|wellness|health (card|plan)|membership|roadside|assistance|advisory|care plan/i.test(l.text)) continue;
    if (/sum (assured|insured)|cover(age)? amount/i.test(l.text)) continue;
    const amount = moneys(l.text)[0];
    if (!amount) continue;
    const name = l.text.replace(/^\d+(\.\d+)*[.)]?\s*/, "").split(/[:₹]|\brs\b|\bINR\b| - |\.\s/i)[0]!.trim().slice(0, 60);
    out.push({ name, amount, quote: { text: l.text, where: where(l) }, mentioned: /insurance|cover\b/i.test(l.text) ? ADDON.test(pitch) : pitch.toLowerCase().includes(name.toLowerCase()) });
  }
  return out;
}

const UNTOLD: { kind: Kind; topic: string; title: string; re: RegExp; not?: RegExp; why: string }[] = [
  { kind: "insurance", topic: "exit", title: "Leaving early can cost you", re: /lock[- ]?in|surrender.{0,90}(only|after|less|charge|not|no |%)/i, not: /no lock[- ]?in/i, why: "Nothing you pasted mentions this." },
  { kind: "insurance", topic: "guarantee", title: "Some benefits are not guaranteed", re: /(not|non)[ -]+guarante|subject to market|investment risk/i, why: "Nothing you pasted mentions this." },
  { kind: "insurance", topic: "charges", title: "Charges are deducted", re: /(allocation|administration|mortality|management)( \w+)? charges?/i, not: NIL, why: "Nothing you pasted mentions this." },
  { kind: "loan", topic: "closure", title: "Early closure has a charge", re: /(foreclos|pre-?pay|pre-?clos).{0,80}(\d%|\d per ?cent|₹|rs)/i, not: NIL, why: "Nothing you pasted mentions this." },
  { kind: "loan", topic: "fee", title: "A processing fee was charged", re: /processing (fee|charge)s?.{0,40}(\d%|₹|rs)/i, not: NIL, why: "Nothing you pasted mentions this." },
];
function untold(kind: Kind, lines: Line[], findings: Finding[]): Untold[] {
  const seen = new Set(findings.map((f) => f.id));
  return UNTOLD.flatMap((u) => {
    if (u.kind !== kind || seen.has(u.topic)) return [];
    const l = find(lines, u.re, u.not);
    return l && !findings.some((f) => f.sold?.text === l.text) ? [{ title: u.title, quote: { text: l.text, where: where(l) }, why: u.why }] : [];
  });
}
