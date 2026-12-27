import { describe, expect, it } from "vitest";
import { calendarFile } from "../src/lib/calendar";
import { loadCases, storeCases, type SavedCase } from "../src/lib/cases";
import { CHIPS } from "../src/lib/chips";
import { check } from "../src/lib/engine";
import { SAMPLES, sampleInput } from "../src/lib/samples";

const memory = (v: string | null = null) => ({ v, getItem() { return this.v; }, setItem(_k: string, s: string) { this.v = s; }, removeItem() { this.v = null; } });
const input = sampleInput(SAMPLES[0]!);
const saved: SavedCase = { id: "a", name: "Test", input, report: check(input), stage: 1, savedAt: "2026-12-23", notes: "" };

describe("saved cases", () => {
  it("saves, reloads and deletes", () => {
    const m = memory();
    expect(storeCases([saved], m)).toBe(true);
    expect(loadCases(m)).toEqual([saved]);
    storeCases([], m);
    expect(m.v).toBeNull();
  });
  it("ignores damaged data and refused storage", () => {
    for (const bad of ["{", "5", "null", "[null]", JSON.stringify([{ ...saved, stage: 99 }]), JSON.stringify([{ ...saved, report: {} }])]) expect(loadCases(memory(bad))).toEqual([]);
    expect(storeCases([saved], { setItem() { throw new Error("full"); }, removeItem() {} })).toBe(false);
  });
});
it("writes a valid all-day reminder", () => {
  const f = calendarFile("2026-12-31", "Last day; cancel, policy");
  expect(f).toContain("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101");
  expect(f).toContain("SUMMARY:Last day\\; cancel\\, policy");
});
it("recognises every tap-to-add promise", () => {
  for (const kind of ["insurance", "loan"] as const) for (const c of CHIPS[kind]) expect(check({ kind, pitch: c, papers: "Welcome", received: "2026-12-01" }).findings, c).toHaveLength(1);
});
