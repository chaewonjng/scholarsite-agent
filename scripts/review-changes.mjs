// Observation tool for the maintainer agent's REVIEW step.
// It does not decide anything. It lists every row that would change, shows old vs new text,
// and attaches "signals" the agent must weigh before publishing (privacy, consistency, timing).
// The agent then decides per change: publish / hold (--hold id=reason on sync) / ask the owner.
//
// Usage: node scripts/review-changes.mjs <snapshot.json> [--content content/content.json]
import { readFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const snapPath = process.argv[2];
if (!snapPath) {
  console.error("usage: node scripts/review-changes.mjs <snapshot.json>");
  process.exit(2);
}
const ci = process.argv.indexOf("--content");
const contentPath = ci > 0 ? process.argv[ci + 1] : "content/content.json";

// 1) what the rules would do (dry run on a copy, so nothing is written)
const dir = mkdtempSync(join(tmpdir(), "review-"));
const outCopy = join(dir, "content.json");
execFileSync("cp", [contentPath, outCopy]);
const decPath = join(dir, "decisions.json");
execFileSync("node", ["scripts/sync-content.mjs", snapPath, "--out", outCopy, "--decisions", decPath, "--dry"], { stdio: "ignore" });
const decisions = JSON.parse(readFileSync(decPath, "utf8"));
const snap = JSON.parse(readFileSync(snapPath, "utf8"));
const current = JSON.parse(readFileSync(contentPath, "utf8"));

const rows = new Map(Object.entries(snap.databases).flatMap(([db, rs]) => rs.map((r) => [r.id, { db, ...r }])));
const LISTS = ["publications", "ongoing", "projects", "timeline", "honors", "news"];
const prevById = new Map(LISTS.flatMap((l) => (current[l] ?? []).map((it) => [it.sourceId, it])));
const allText = (o) => Object.values(o ?? {}).flat().filter((v) => typeof v === "string").join(" ");

const ALLOWED_EMAIL = "chae2646@korea.ac.kr";
const today = (snap.fetchedAt ?? new Date().toISOString()).slice(0, 10);

function signals(row) {
  const out = [];
  const p = row.props;
  const text = allText(p);
  for (const e of text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) if (e.toLowerCase() !== ALLOWED_EMAIL) out.push(`privacy: mentions another person's email (${e})`);
  if (/(\+\d{1,3}[\s).-]*\d{1,4}|\b0\d{1,2})[\s).-]+\d{3,4}[\s.-]\d{4}\b/.test(text)) out.push("privacy: looks like a phone number");
  if (/\b(GPA|grade|salary|\$\s?\d)/i.test(p.Summary ?? "") && row.db !== "Timeline") out.push("privacy: grades or money in a summary");
  if (row.db === "Publications" && p.Status === "Published" && !p.Link) out.push("consistency: marked Published but has no link");
  if (row.db === "Publications" && p.Status === "In Preparation" && /\b(show|find|found|reveal|demonstrat)/i.test(p.Summary ?? "")) out.push("timing: an unpublished paper's summary may state results");
  for (const k of ["Date", "Start"]) if (typeof p[k] === "string" && p[k] > today) out.push(`timing: ${k} ${p[k]} is in the future`);
  if (row.db === "News" && /award|prize/i.test(p.Name ?? "")) {
    const honors = (snap.databases.Honors ?? []).filter((h) => h.public).map((h) => h.props.Name.toLowerCase());
    const named = honors.some((h) => (p.Name ?? "").toLowerCase().includes(h.split(",")[0]));
    if (!named) out.push("consistency: news mentions an award that is not in Honors");
  }
  if (row.db === "News" && /paper|published/i.test(p.Name ?? "")) {
    const titles = (snap.databases.Publications ?? []).filter((x) => x.public).map((x) => x.props.Name.toLowerCase().slice(0, 30));
    if (!titles.some((t) => (p.Name ?? "").toLowerCase().includes(t.slice(0, 25)))) out.push("consistency: news mentions a paper that is not in Publications");
  }
  return out;
}

const report = decisions
  .filter((d) => ["add", "update", "remove", "hold"].includes(d.decision))
  .map((d) => {
    const row = rows.get(d.id);
    return {
      decision_by_rules: d.decision,
      id: d.id,
      source: d.db,
      title: d.title,
      reason_by_rules: d.reason,
      before: prevById.get(d.id) ?? null,
      after: row ? row.props : null,
      signals: row ? signals(row) : [],
    };
  });

const removes = report.filter((r) => r.decision_by_rules === "remove").length;
console.log(JSON.stringify({
  snapshot: snapPath,
  summary: {
    changes: report.length,
    removals: removes,
    removal_guard: removes > 3 ? "STOP: more than 3 removals — ask the owner before doing anything" : "ok",
    rows_with_signals: report.filter((r) => r.signals.length).length,
  },
  changes: report,
}, null, 2));
