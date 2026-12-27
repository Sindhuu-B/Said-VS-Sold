import type { Line, Quote } from "./types.js";

/** Joins wrapped lines so a clause split across two lines is read as one. */
export function toLines(raw: string): Line[] {
  const out: Line[] = [];
  let page: number | undefined;
  for (const piece of raw.replace(/\r/g, "").replace(/\u00a0/g, " ").split("\n")) {
    const text = piece.replace(/[ \t]+/g, " ").trim();
    if (!text) continue;
    const mark = /^\[\[page (\d+)\]\]$/.exec(text);
    if (mark) { page = Number(mark[1]); continue; }
    const last = out[out.length - 1];
    if (last && /^[a-z(]/.test(text) && !/[.:;]$/.test(last.text) && !/^\([a-z0-9]+\)/.test(text)) {
      last.text += " " + text;
    } else {
      out.push({ text, n: out.length + 1, page });
    }
  }
  return out;
}

const STAMP = /^\[?\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4},?\s+\d{1,2}[:.]\d{2}(?:[:.]\d{2})?\s*(?:[ap]\.?m\.?)?\]?\s*(?:-\s*)?/i;
const BUYER = /^(me|you|i|customer|buyer|myself)$/i;

/** Splits a pasted chat or note into the seller's statements. Questions and the buyer's own lines are skipped. */
export function toStatements(raw: string): Quote[] {
  const out: Quote[] = [];
  for (const { text } of toLines(raw)) {
    let body = text.replace(STAMP, "");
    let who = "";
    const m = /^([A-Za-z][\w .()&'-]{0,40}?):\s+(.+)$/.exec(body);
    if (m) { who = m[1]!.trim(); body = m[2]!; }
    if (BUYER.test(who)) continue;
    const parts = body
      .replace(/\b(Rs|No|Mr|Mrs|Ms|Dr|approx)\.\s*/gi, "$1\u0001")
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.replace(/(Rs|No|Mr|Mrs|Ms|Dr|approx)\u0001/gi, "$1. ").trim());
    for (const p of parts) if (p && !p.endsWith("?")) out.push({ text: p, where: who || "What you were told" });
  }
  return out;
}

export function where(l: Line): string {
  const clause = /^(?:clause |section )?(\d+(?:\.\d+)*)[.)]?\s/i.exec(l.text);
  const spot = clause ? `Clause ${clause[1]}` : `Line ${l.n}`;
  return l.page ? `Page ${l.page}, ${spot.toLowerCase()}` : spot;
}

const UNIT: Record<string, number> = { k: 1e3, thousand: 1e3, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, crore: 1e7, crores: 1e7, cr: 1e7 };

export function moneys(s: string): number[] {
  const out: number[] = [];
  const re = /(₹|\brs\.?|\binr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(lakhs?|lacs?|crores?|cr|thousand|k)?\b/gi;
  for (const m of s.matchAll(re)) {
    if (!m[1] && !m[3] && !/^\d{1,3}(,\d{2,3})+$/.test(m[2]!)) continue;
    out.push(Number(m[2]!.replace(/,/g, "")) * (m[3] ? UNIT[m[3].toLowerCase()]! : 1));
  }
  return out;
}

export function percents(s: string): number[] {
  return [...s.matchAll(/(\d+(?:\.\d+)?)\s*(?:%|per ?cent\b)/gi)].map((m) => Number(m[1]));
}

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
export function years(s: string): number[] {
  return [...s.matchAll(/\b(\d{1,2}|[a-z]+)[\s-]*(?:years?|yrs?|saal)\b/gi)]
    .map((m) => (/^\d/.test(m[1]!) ? Number(m[1]) : WORDS.indexOf(m[1]!.toLowerCase())))
    .filter((n) => n > 0);
}

export const rupees = (n: number) => "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);

/** Hides identity details before any text leaves the device. */
export function mask(s: string): string {
  return s
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email hidden]")
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, "[PAN hidden]")
    .replace(/(?<![\d,.])(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?![\d,])/g, "[phone hidden]")
    .replace(/(?<![\d,.])\d{4}[\s-]?\d{4}[\s-]?\d{4}(?:[\s-]?\d{4})?(?![\d,])/g, "[number hidden]")
    .replace(/(?<![\d,.])\d{9,18}(?![\d,])/g, "[number hidden]");
}

const flat = (s: string) => s.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim();
/** True only when the quote really appears in the source. */
export const isVerbatim = (quote: string, source: string) => flat(quote).length >= 6 && flat(source).includes(flat(quote));
