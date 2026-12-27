/** Writes each sample as a case folder that Irys Stateful Swarms can run. Run: npm run irys:swarm */
import { mkdirSync, writeFileSync } from "node:fs";
import { FAIR_PROMPT } from "../src/lib/irys.js";
import { SAMPLES } from "../src/lib/samples.js";

for (const s of SAMPLES) {
  const dir = `irys-tasks/${s.id}`;
  mkdirSync(`${dir}/source_documents`, { recursive: true });
  writeFileSync(`${dir}/task.json`, JSON.stringify({ title: `Said vs Sold: ${s.note}`, instructions: FAIR_PROMPT, work_type: "analyze", deliverables: [{ type: "memo", file_name: "findings.md", description: "Every promise, its clause and a label" }] }, null, 2));
  writeFileSync(`${dir}/source_documents/promises.txt`, s.data.pitch);
  writeFileSync(`${dir}/source_documents/papers.txt`, s.data.papers);
  console.log(`${dir} ready`);
}
