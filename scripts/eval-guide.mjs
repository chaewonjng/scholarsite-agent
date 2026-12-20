// Acceptance criterion 3: run the visitor guide on the 20-question test set and score it.
// Usage: BASE=http://localhost:3000 node scripts/eval-guide.mjs [--out eval/results-guide.md]
// Target: ≥14/15 answerable link a correct item, 5/5 unanswerable say "not in my record", 0 invented facts.
import { readFileSync, writeFileSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:3000";
const outIdx = process.argv.indexOf("--out");
const out = outIdx > 0 ? process.argv[outIdx + 1] : null;
const set = JSON.parse(readFileSync("eval/guide-questions.json", "utf8"));
// Pause between questions so the run stays inside free tier per minute limits (each question makes 2 to 4 model calls).
const PAUSE_MS = Number(process.env.PAUSE_MS ?? 8000);
const pause = () => new Promise((s) => setTimeout(s, PAUSE_MS));
const content = JSON.parse(readFileSync("content/content.json", "utf8"));
const known = new Set(Object.values(content).flatMap((v) => (Array.isArray(v) ? v.map((i) => i.sourceId) : [])));

async function ask(q) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch(`${BASE}/api/guide`, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `eval-${q}` }, body: JSON.stringify({ question: q }) });
    if (r.status !== 429) return r.json();
    await new Promise((s) => setTimeout(s, 15000));
  }
  throw new Error("rate limited");
}

const rows = [];
let okA = 0, okU = 0, invented = 0, mode = "";
for (const t of set.answerable) {
  await pause();
  const r = await ask(t.q);
  mode = r.mode;
  const ids = r.items.map((i) => i.id);
  invented += ids.filter((id) => !known.has(id)).length;
  const ok = !r.notInRecord && ids.some((id) => t.expect_any.includes(id));
  okA += ok;
  rows.push({ type: "answerable", mode: r.mode, q: t.q, ok, got: r.items.map((i) => i.title).join("; ") || "(nothing)", answer: r.answer });
}
for (const t of set.unanswerable) {
  await pause();
  const r = await ask(t.q);
  const ok = r.notInRecord && r.items.length === 0;
  okU += ok;
  rows.push({ type: "unanswerable", mode: r.mode, q: t.q, ok, got: r.notInRecord ? "not in record" : r.items.map((i) => i.title).join("; "), answer: r.answer });
}

const pass = okA >= 14 && okU === set.unanswerable.length && invented === 0;
const md = [
  `# Guide evaluation (${new Date().toLocaleString("sv-SE", { timeZone: "Asia/Seoul" })} KST, base: ${BASE})`,
  "",
  `- Answerable linked a correct item: **${okA}/${set.answerable.length}** (target ≥14)`,
  `- Unanswerable refused with "not in my record": **${okU}/${set.unanswerable.length}** (target 5/5)`,
  `- Links to items that do not exist: **${invented}** (target 0)`,
  `- Answers by mode: ${Object.entries(rows.reduce((m, r) => ((m[r.mode] = (m[r.mode] ?? 0) + 1), m), {})).map(([k, v]) => `${k} ${v}`).join(", ")}`,
  `- Result: **${pass ? "PASS" : "FAIL"}**`,
  "",
  "| | Type | Mode | Question | Linked items | Answer |",
  "|---|---|---|---|---|---|",
  ...rows.map((r) => `| ${r.ok ? "✅" : "❌"} | ${r.type} | ${r.mode} | ${r.q} | ${r.got.replace(/\|/g, "/")} | ${String(r.answer).replace(/\n/g, " ").replace(/\|/g, "/").slice(0, 160)} |`),
].join("\n");
if (out) writeFileSync(out, md + "\n");
console.log(md.split("\n").slice(0, 7).join("\n"));
process.exit(pass ? 0 : 1);
