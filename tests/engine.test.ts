import { describe, expect, it } from "vitest";
import { check } from "../src/lib/engine";
import { SAMPLES, sampleInput } from "../src/lib/samples";
import { isVerbatim } from "../src/lib/text";
import type { Kind } from "../src/lib/types";

const run = (kind: Kind, pitch: string, papers: string) => check({ kind, pitch, papers, received: "2026-12-10" });
const map = (r: ReturnType<typeof check>) => Object.fromEntries(r.findings.map((f) => [f.id, f.status]));

describe("sample cases", () => {
  it("finds the policy differences", () => {
    expect(map(check(sampleInput(SAMPLES[0]!)))).toEqual({ fd: "different", guarantee: "different", payterm: "different", exit: "different", tax: "check", premium: "matches", cover: "matches" });
  });
  it("finds the loan differences and add-ons", () => {
    const r = check(sampleInput(SAMPLES[1]!));
    expect(map(r)).toEqual({ compulsory: "different", fee: "different", closure: "different", disbursed: "different", rate: "matches", emi: "matches" });
    expect(r.addOns.map((a) => [a.name, a.amount, a.mentioned])).toEqual([["Loan Shield insurance premium", 24500, true], ["Wellness membership", 2999, false]]);
  });
  it("raises no false alarm on an honest sale", () => {
    expect(Object.values(map(check(sampleInput(SAMPLES[2]!))))).toEqual(["matches", "matches", "matches"]);
  });
  it("only shows quotes that exist in the source", () => {
    for (const s of SAMPLES) for (const f of check(sampleInput(s)).findings) {
      expect(isVerbatim(f.said.text, s.data.pitch)).toBe(true);
      if (f.sold) expect(isVerbatim(f.sold.text, s.data.papers)).toBe(true);
    }
  });
});

describe("different wording", () => {
  it("reads a plain note and a table-style policy", () => {
    const r = run("insurance", "The manager said it is as safe as a fixed deposit. I only have to pay premiums for five years. After 7 years I get the whole amount back. There is no lock-in.",
      "Product: Unit Linked Insurance Plan\nPolicy Term\n15 years\nPremium Payment Term\n10 years\nThe policy has a lock-in period of 5 years.\nThe investment risk is borne by the policyholder.\nFund management charge: 1.35% per annum");
    expect(map(r)).toEqual({ fd: "different", payterm: "different", maturity: "different", exit: "different" });
    expect(r.untold.map((u) => u.title)).toEqual(["Some benefits are not guaranteed", "Charges are deducted"]);
  });
  it("reads a loan email with other phrases", () => {
    const r = run("loan", "Dear customer, your home loan at 8.4% is approved. You must take the property protection policy. No foreclosure charges. Processing fee waived.",
      "Interest Rate: 8.75% p.a.\nProcessing charges: Nil\nPrepayment charges: Nil\nProperty Protect Policy premium INR 61,200\nPurchase of insurance is voluntary.");
    expect(map(r)).toEqual({ rate: "different", compulsory: "different", closure: "matches", fee: "matches" });
    expect(r.addOns).toHaveLength(1);
  });
  it("says missing when the papers are silent", () => {
    expect(map(run("insurance", "Guaranteed returns of 8%. You get life cover of 20 lakh.", "Welcome letter\nThank you for choosing us."))).toEqual({ guarantee: "missing", cover: "missing" });
  });
  it("handles a part guarantee and an unwritten rate", () => {
    expect(map(run("insurance", "Guaranteed return.", "Guaranteed maturity benefit: Rs. 5,00,000\nBonuses are not guaranteed."))).toEqual({ guarantee: "check" });
    expect(map(run("insurance", "Guaranteed 9% return.", "Guaranteed maturity benefit: Rs. 5,00,000"))).toEqual({ guarantee: "check" });
  });
  it("ignores questions, the buyer's lines and honest warnings", () => {
    expect(run("insurance", "Me: So it is like an FD.\nAgent: Is it like an FD?\nAgent: Returns are not guaranteed.", "This is an insurance plan. Returns are not guaranteed.").findings).toEqual([]);
  });
  it("compares monthly and yearly premiums", () => {
    expect(map(run("insurance", "Just Rs 5,000 per month.", "Annual premium: Rs. 60,000"))).toEqual({ premium: "matches" });
    expect(map(run("insurance", "Just Rs 5,000 per month.", "Annual premium: Rs. 75,000"))).toEqual({ premium: "different" });
  });
  it("does not crash on junk", () => {
    for (const j of ["", "\n\n", "(((((", "₹", "%%%%", "a".repeat(100_000), "9".repeat(5000)]) for (const k of ["insurance", "loan"] as const) expect(() => run(k, j, j)).not.toThrow();
  });
});
