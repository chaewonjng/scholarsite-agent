// Acceptance criterion 1: does the maintainer's decision step handle planted changes correctly?
// Fixture = a fictional person (no real data). Base snapshot -> content, then a changed snapshot with
// 6 planted changes: new paper, edited CV entry, new project, un-published item, dead link, touched-but-unchanged row.
// Usage: node scripts/eval-sync.mjs   (exit 1 if any decision is wrong)
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "eval-sync-"));
const content = join(dir, "content.json");
const decisions = join(dir, "decisions.json");
const run = (snap, extra = []) =>
  execFileSync("node", ["scripts/sync-content.mjs", snap, "--out", content, ...extra], { encoding: "utf8" });

run("eval/fixtures/notion-base.json");
run("eval/fixtures/notion-changed.json", ["--decisions", decisions]);

const expected = JSON.parse(readFileSync("eval/fixtures/expected.json", "utf8"));
const got = Object.fromEntries(JSON.parse(readFileSync(decisions, "utf8")).map((d) => [d.id, d]));
const after = readFileSync(content, "utf8");
let pass = 0;
const lines = [];
for (const [id, want] of Object.entries(expected)) {
  const d = got[id];
  const ok = d?.decision === want;
  pass += ok;
  lines.push(`${ok ? "✅" : "❌"} ${id.padEnd(10)} expected ${want.padEnd(9)} got ${d?.decision ?? "-"}  (${d?.reason ?? "no decision"})`);
}
// extra safety checks on the resulting content
const extra = [
  ["no scholarship amount published", !after.includes("$1,")],
  ["un-published paper is gone", !after.includes("fx-pub-2")],
  ["dead-link news item not published", !after.includes("fx-news-1")],
];
for (const [name, ok] of extra) lines.push(`${ok ? "✅" : "❌"} ${name}`);
console.log(lines.join("\n"));
const total = Object.keys(expected).length;
const allExtra = extra.every(([, ok]) => ok);
console.log(`\nPlanted changes handled correctly: ${pass}/${total}${allExtra ? "" : " (safety check failed)"}`);
process.exit(pass === total && allExtra ? 0 : 1);
