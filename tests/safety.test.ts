import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "../api/analyze";
import { verify } from "../src/lib/ai";
import { addDays, deadline } from "../src/lib/deadlines";
import { check } from "../src/lib/engine";
import { toIrysBoard } from "../src/lib/irys";
import { letter } from "../src/lib/letter";
import { SAMPLES, sampleInput } from "../src/lib/samples";
import { mask } from "../src/lib/text";

let ip = 0;
const good = { kind: "insurance", pitch: "It is just like an FD. Call 98765 43210.", papers: "This is an insurance plan. PAN ABCDE1234F." };
const post = (body: unknown, h: Record<string, string> = {}) => POST(new Request("https://app.test/api/analyze", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers: { origin: "https://app.test", host: "app.test", "content-type": "application/json", "x-forwarded-for": `10.0.0.${++ip}`, ...h } }));
const aiSays = (findings: unknown) => vi.fn(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ findings }) }] } }] })));

beforeEach(() => { process.env.GEMINI_API_KEY = "secret-test-key"; vi.spyOn(console, "error").mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); delete process.env.GEMINI_API_KEY; });

describe("masking", () => {
  it("hides identity details and keeps money and dates", () => {
    const m = mask("PAN ABCDE1234F Aadhaar 1234 5678 9012 phone +91 98765 43210 mail a.b@c.in acct 123456789012 card 4111 1111 1111 1111");
    expect(m).not.toMatch(/\d{4}|@|ABCDE/);
    const keep = "Rs. 1,00,00,000 and Rs. 10,00,000 on 12/12/2026 for 20 years at 10.5%";
    expect(mask(keep)).toBe(keep);
  });
});

describe("server", () => {
  it("never reveals the key", async () => {
    expect(await GET().json()).toEqual({ ai: true });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("secret-test-key"); }));
    const r = await post(good);
    expect(r.status).toBe(502);
    expect(await r.text()).not.toContain("secret");
  });
  it("blocks other sites, wrong types, bad and huge input", async () => {
    vi.stubGlobal("fetch", aiSays([]));
    expect((await post(good, { origin: "https://evil.test" })).status).toBe(403);
    expect((await post(good, { origin: "null" })).status).toBe(403);
    expect((await post(good, { "content-type": "text/plain" })).status).toBe(415);
    expect((await post("{bad")).status).toBe(400);
    expect((await post({ ...good, kind: "x" })).status).toBe(400);
    expect((await post({ ...good, papers: "a".repeat(120_001) })).status).toBe(400);
    expect((await post("a".repeat(600_000))).status).toBe(413);
  });
  it("limits repeat use", async () => {
    vi.stubGlobal("fetch", aiSays([]));
    const codes: number[] = [];
    for (let i = 0; i < 9; i++) codes.push((await post(good, { "x-forwarded-for": "9.9.9.9" })).status);
    expect(codes).toEqual([...Array(8).fill(200), 429]);
  });
  it("masks before sending and is off without a key", async () => {
    const f = aiSays([]); vi.stubGlobal("fetch", f);
    await post(good);
    const sent = String((f.mock.calls as unknown as [string, RequestInit][])[0]![1].body);
    expect(sent).not.toMatch(/43210|ABCDE1234F/);
    delete process.env.GEMINI_API_KEY;
    expect((await post(good)).status).toBe(503);
  });
});

describe("AI answers", () => {
  it("drops invented quotes", () => {
    const base = { title: "T", status: "different", why: "w", ask: "a" };
    const r = verify({ findings: [
      { ...base, said: "It is just like an FD.", sold: "This is an insurance plan." },
      { ...base, said: "It is just like an FD.", sold: "Clause 99: you lose everything." },
      { ...base, said: "We will double your money.", sold: "This is an insurance plan." },
      { ...base, status: "fraud", said: "It is just like an FD.", sold: "This is an insurance plan." }, null,
    ] }, good.pitch, good.papers);
    expect(r.findings).toHaveLength(1);
    expect(r.dropped).toBe(4);
  });
});

describe("dates", () => {
  it("counts 30 days across month, year and leap day", () => {
    expect(addDays("2026-12-11", 30)).toBe("2027-01-10");
    expect(addDays("2028-02-10", 30)).toBe("2028-03-11");
    expect(deadline("insurance", "2026-12-11", "2026-12-23")).toMatchObject({ last: "2027-01-10", left: 18, open: true });
    expect(deadline("loan", "2026-11-22", "2026-12-23").open).toBe(false);
  });
  it("changes the RBI note on 1 January 2027", () => {
    expect(deadline("loan", "2026-12-31").rbi).toMatch(/may not cover/);
    expect(deadline("loan", "2027-01-01").rbi).toMatch(/must refund/);
  });
});

describe("letter and Irys board", () => {
  const input = sampleInput(SAMPLES[1]!), r = check(input);
  it("quotes both sides and avoids accusations", () => {
    const t = letter("complain", "loan", { name: "", ref: "", seller: "" }, input.received, r.findings.filter((f) => f.status !== "matches"), r.addOns);
    expect(t).toContain("Insurance cover is optional");
    expect(t).toContain("[Your name]");
    expect(t).not.toMatch(/fraud|cheat|scam|illegal/i);
  });
  it("links contradictions to existing entries", () => {
    const b = toIrysBoard(input, r), keys = new Set(b.entries.map((e) => e.key));
    expect(b.entries.filter((e) => e.contradicts).length).toBe(4);
    for (const e of b.entries) for (const k of [...(e.contradicts ?? []), ...(e.supports ?? [])]) expect(keys.has(k)).toBe(true);
  });
});
