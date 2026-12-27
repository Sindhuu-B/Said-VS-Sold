/**
 * Loads cases into the real Irys Blackboard and exports its interactive maps.
 *   npm run irys                       the three sample cases, shown inside the app
 *   npm run irys -- irys-evidence.json your own case, downloaded from the app
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { check } from "../src/lib/engine.js";
import { toIrysBoard, type IrysBoard } from "../src/lib/irys.js";
import { SAMPLES, sampleInput } from "../src/lib/samples.js";

const SAMPLE = "[Sample] ";
const store = resolve(".blackboard");
const file = process.argv[2];

// Replace old copies of the samples only. Your own cases are never touched.
if (!file && existsSync(store)) for (const id of readdirSync(store)) {
  const state = resolve(store, id, "state.json");
  if (existsSync(state) && readFileSync(state, "utf8").includes(SAMPLE)) rmSync(resolve(store, id), { recursive: true });
}

const client = new Client({ name: "said-vs-sold", version: "1.0.0" });
await client.connect(new StdioClientTransport({ command: process.execPath, args: [resolve("node_modules/@iqidis/blackboard-mcp/dist/index.js")], cwd: process.cwd(), stderr: "ignore", env: { PATH: process.env.PATH ?? "", BLACKBOARD_MCP_OUTPUT: "json" } }));

type Json = Record<string, any>;
async function call(name: string, args: Json): Promise<Json> {
  const r = (await client.callTool({ name, arguments: args })) as Json;
  const texts: string[] = (r.content ?? []).map((c: Json) => c.text ?? "");
  if (r.isError) throw new Error(`${name}: ${texts.join(" ")}`);
  const data = JSON.parse(texts[0] ?? "{}") as Json;
  if (data.error) throw new Error(`${name}: ${data.error}`);
  return data;
}

async function load(name: string, path: string, board: IrysBoard) {
  const bb = await call("bb_create", { task: `${name}: ${board.task}` });
  const blackboard_id: string = bb.blackboard_id ?? bb.id;
  const docs: Record<string, string> = {}, ids: Record<string, string> = {};
  for (const d of board.documents) {
    const r = await call("bb_add_document", { blackboard_id, name: d.name, text: d.text });
    docs[d.key] = r.document_id ?? r.doc_id ?? r.document?.id ?? r.id;
  }
  for (const e of board.entries) {
    const r = await call("bb_add_entries", { blackboard_id, worker_id: "said-vs-sold", entries: [{
      type: e.type, label: e.label, content: e.content, confidence: e.confidence, tags: e.tags,
      ...(e.source ? { source: { ...e.source, document: docs[e.source.document] } } : {}),
      contradicts_entries: (e.contradicts ?? []).map((k) => ids[k]!), supports_entries: (e.supports ?? []).map((k) => ids[k]!),
    }] });
    ids[e.key] = r.created_entries[0].id;
  }
  for (const s of board.signals) await call("bb_add_signal", { blackboard_id, signal_type: s.type, content: s.content, priority: s.priority, origin_entry: ids[s.origin] });
  for (const d of Object.values(docs)) await call("bb_mark_read", { blackboard_id, doc_id: d });
  const x = await call("bb_export", { blackboard_id, path: resolve(path) });
  console.log(`${name}\n  Blackboard ID ${blackboard_id}: ${x.nodes} findings, ${x.edges} links\n  Map saved to ${path}`);
}

if (file) {
  let board: IrysBoard;
  try { board = JSON.parse(readFileSync(file, "utf8")) as IrysBoard; if (!Array.isArray(board.entries)) throw new Error(); }
  catch { console.error(`Could not read ${file}. Download it from the app: Evidence, then Download.`); process.exit(1); }
  mkdirSync("evidence", { recursive: true });
  await load("My case", "evidence/my-case.html", board);
} else {
  mkdirSync("public/irys", { recursive: true });
  for (const s of SAMPLES) { const input = sampleInput(s); await load(SAMPLE + s.note, `public/irys/${s.id}.html`, toIrysBoard(input, check(input))); }
}
await client.close();
