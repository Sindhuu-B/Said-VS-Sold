import { LIMITS, parseInput, SCHEMA, SYSTEM, verify } from "../src/lib/ai.js";
import { mask } from "../src/lib/text.js";

const MAX_BYTES = (LIMITS.pitch + LIMITS.papers) * 4;
const WINDOW = 10 * 60_000;
const PER_WINDOW = 8;
const hits = new Map<string, number[]>();

const reply = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff", ...extra } });

/** Per-instance limit. It slows casual abuse; set a spending cap on the AI key as well. */
function limited(ip: string, now = Date.now()): boolean {
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1]! > WINDOW) hits.delete(k);
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (recent.length >= PER_WINDOW) { hits.set(ip, recent); return true; }
  hits.set(ip, [...recent, now]);
  return false;
}

/** Tells the page whether the optional AI check is switched on. Never reveals the key. */
export function GET(): Response {
  return reply(200, { ai: Boolean(process.env.GEMINI_API_KEY) });
}

export async function POST(req: Request): Promise<Response> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return reply(503, { error: "The AI check is not switched on." });

  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host;
  let sameSite = false;
  try { sameSite = !!origin && new URL(origin).host === host; } catch { /* bad origin stays blocked */ }
  if (!sameSite) return reply(403, { error: "Request blocked." });
  if (!req.headers.get("content-type")?.startsWith("application/json")) return reply(415, { error: "Send JSON." });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) return reply(413, { error: "That is too long." });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return reply(429, { error: "Too many checks. Try again in 10 minutes." }, { "retry-after": "600" });

  let body: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BYTES) return reply(413, { error: "That is too long." });
    body = JSON.parse(text);
  } catch { return reply(400, { error: "We could not read that request." }); }
  const input = parseInput(body);
  if (typeof input === "string") return reply(400, { error: input });

  // Mask again here, even though the browser already did.
  const pitch = mask(input.pitch), papers = mask(input.papers);
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      signal: AbortSignal.timeout(45_000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: JSON.stringify({ TYPE: input.kind, PROMISES: pitch, PAPERS: papers }) }] }],
        generationConfig: { responseMimeType: "application/json", responseSchema: SCHEMA },
      }),
    });
    if (!res.ok) { console.error("AI provider status", res.status); return reply(502, { error: "The AI check is not available right now." }); }
    const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const out = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    return reply(200, verify(JSON.parse(out), pitch, papers));
  } catch (e) {
    // Log the error type only, never the user's text.
    console.error("AI check failed", e instanceof Error ? e.name : "unknown");
    return reply(502, { error: "The AI check is not available right now." });
  }
}
