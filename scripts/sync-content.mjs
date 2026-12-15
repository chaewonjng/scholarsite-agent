// Turns a Notion snapshot (written by the maintainer agent from its Notion MCP reads)
// into content/content.json, and classifies every row: add / update / remove / unchanged / ignore / hold.
//
// Usage: node scripts/sync-content.mjs <snapshot.json> [--out content/content.json] [--log logs/run-x.md] [--dry]
//
// The rules live here, not in the model's head, so every run is reproducible and testable.
// The agent's job is to observe (MCP), run this, inspect the result, self-check the site and open the PR.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const snapPath = args[0];
if (!snapPath) {
  console.error("usage: node scripts/sync-content.mjs <snapshot.json> [--out file] [--log file] [--dry]");
  process.exit(2);
}
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : def;
};
const outPath = opt("--out", "content/content.json");
const logPath = opt("--log", null);
const decisionsPath = opt("--decisions", null); // machine-readable decisions (used by eval-sync)
const dry = args.includes("--dry");
// Holds decided by the agent's own review: --hold <sourceId>=<reason> (repeatable)
const agentHolds = new Map(
  args.flatMap((a, i) => (a === "--hold" && args[i + 1] ? [args[i + 1]] : [])).map((h) => {
    const at = h.indexOf("=");
    return [at > 0 ? h.slice(0, at) : h, at > 0 ? h.slice(at + 1) : "held by agent review"];
  }),
);

const snap = JSON.parse(readFileSync(snapPath, "utf8"));
const current = existsSync(outPath) ? JSON.parse(readFileSync(outPath, "utf8")) : {};

const PLACEHOLDER = /\[[^\]]*(입력|필요|TODO|URL)[^\]]*\]/;
const publicDir = opt("--public", "public");

// A link is dead if it points to a site file that does not exist, or is not a web address at all.
// (External URLs that 404 are caught later by `npm run check -- --external`.)
function deadLinks(item) {
  const urls = [...Object.values(item.links ?? {}), ...(item.thumbnail ? [item.thumbnail] : [])];
  return urls.filter((u) => (u.startsWith("/") ? !existsSync(join(publicDir, u.split("#")[0])) : !/^https?:\/\/[^\s]+\.[^\s]+/.test(u)));
}
const clean = (v) => (typeof v === "string" ? v.trim() : v);
const isEmpty = (v) => v === "" || v == null || (Array.isArray(v) && v.length === 0) || (typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0);
const nonEmpty = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => !isEmpty(v)));

// ---- mapping: Notion row -> site item (only fields the site shows; never Amount) ----
const mappers = {
  Publications: (r) =>
    nonEmpty({
      sourceId: r.id,
      title: clean(r.props.Name),
      authors: clean(r.props.Authors),
      venue: clean(r.props.Venue),
      year: r.props.Year,
      status: r.props.Status,
      role: r.props["Author Role"],
      summary: clean(r.props.Summary),
      abstract: clean(r.props.Abstract),
      thumbnail: clean(r.props.Thumbnail),
      tags: r.props.Tags ?? [],
      links: nonEmpty({ paper: r.props.Link, pdf: r.props.PDF, code: r.props.Code }),
    }),
  Projects: (r) =>
    nonEmpty({
      sourceId: r.id,
      title: clean(r.props.Name),
      period: clean(r.props.Period),
      role: clean(r.props.Role),
      summary: clean(r.props.Summary),
      tech: r.props.Tech ?? [],
      tags: r.props.Tags ?? [],
      links: nonEmpty({ link: r.props.Link, code: r.props.Code, demo: r.props.Demo }),
    }),
  Timeline: (r) =>
    nonEmpty({
      sourceId: r.id,
      title: clean(r.props.Name),
      category: r.props.Category,
      organization: clean(r.props.Organization),
      position: clean(r.props.Position),
      start: r.props.Start,
      end: r.props.End,
      supervisor: clean(r.props.Supervisor),
      summary: clean(r.props.Summary),
      tags: r.props.Tags ?? [],
      links: nonEmpty({ link: r.props.Link }),
    }),
  Honors: (r) =>
    nonEmpty({
      sourceId: r.id,
      title: clean(r.props.Name),
      type: r.props.Type,
      issuer: clean(r.props.Issuer),
      year: clean(r.props.Year),
      summary: clean(r.props.Summary),
      thumbnail: clean(r.props.Thumbnail),
      tags: r.props.Tags ?? [],
      links: nonEmpty({ link: r.props.Link }),
    }),
  News: (r) =>
    nonEmpty({
      sourceId: r.id,
      date: r.props.Date,
      title: clean(r.props.Name),
      summary: clean(r.props.Summary),
      tags: r.props.Tags ?? [],
      links: nonEmpty({ link: r.props.Link }),
    }),
};

// which content.json list each row goes to
const target = (db, item) =>
  db === "Publications" ? (item.status === "In Preparation" ? "ongoing" : "publications") : db.toLowerCase();

const LISTS = ["publications", "ongoing", "projects", "timeline", "honors", "news"];
const next = Object.fromEntries(LISTS.map((l) => [l, []]));
const decisions = [];
const currentById = new Map();
for (const l of LISTS) for (const it of current[l] ?? []) currentById.set(it.sourceId, { list: l, item: it });
const seen = new Set();

for (const [db, rows] of Object.entries(snap.databases)) {
  const map = mappers[db];
  if (!map) throw new Error(`unknown database ${db}`);
  const sorted = [...rows].sort((a, b) => (a.props.Order ?? 999) - (b.props.Order ?? 999));
  for (const r of sorted) {
    seen.add(r.id);
    const prev = currentById.get(r.id);
    const title = r.props.Name;
    if (!r.public) {
      decisions.push({ db, id: r.id, title, decision: prev ? "remove" : "ignore", reason: prev ? "Public was turned off" : "not public" });
      continue;
    }
    const item = map(r);
    const list = target(db, item);
    if (agentHolds.has(r.id)) {
      if (prev) next[prev.list].push(prev.item);
      decisions.push({ db, id: r.id, title, decision: "hold", reason: `agent review: ${agentHolds.get(r.id)}` + (prev ? " (kept previous version)" : "") });
      continue;
    }
    if (PLACEHOLDER.test(JSON.stringify(item))) {
      // keep whatever was published before; never publish a placeholder
      if (prev) next[prev.list].push(prev.item);
      decisions.push({ db, id: r.id, title, decision: "hold", reason: "has a placeholder like [입력 필요]; owner must fill it in Notion" + (prev ? " (kept previous version)" : "") });
      continue;
    }
    const dead = deadLinks(item);
    if (dead.length) {
      if (prev) next[prev.list].push(prev.item);
      decisions.push({ db, id: r.id, title, decision: "hold", reason: `dead link: ${dead.join(", ")}` + (prev ? " (kept previous version)" : "") });
      continue;
    }
    next[list].push(item);
    if (!prev) decisions.push({ db, id: r.id, title, decision: "add", reason: `new public row → ${list}` });
    else if (prev.list !== list) decisions.push({ db, id: r.id, title, decision: "update", reason: `moved ${prev.list} → ${list}` });
    else if (JSON.stringify(prev.item) !== JSON.stringify(item)) {
      const changed = Object.keys({ ...prev.item, ...item }).filter((k) => JSON.stringify(prev.item[k]) !== JSON.stringify(item[k]));
      decisions.push({ db, id: r.id, title, decision: "update", reason: `changed: ${changed.join(", ")}` });
    } else decisions.push({ db, id: r.id, title, decision: "unchanged", reason: "no shown field changed" });
  }
}
for (const [id, { list, item }] of currentById) {
  if (!seen.has(id)) decisions.push({ db: list, id, title: item.title, decision: "remove", reason: "row deleted in Notion" });
}

// ---- profile (a page, not a database): field-level holds ----
const f = snap.profile.fields;
const pick = (k) => (f[k] && !PLACEHOLDER.test(f[k]) ? f[k] : undefined);
const profileHolds = ["Google Scholar", "GitHub", "LinkedIn", "One-line intro", "Bio"].filter((k) => f[k] && PLACEHOLDER.test(f[k]));
const profile = nonEmpty({
  sourceId: snap.profile.id,
  name: pick("Name"),
  affiliation: pick("Affiliation"),
  email: pick("Email"),
  intro: pick("One-line intro"),
  bio: pick("Bio"),
  interests: (pick("Research interests") ?? "").split("·").map((s) => s.trim()).filter(Boolean),
  skills: pick("Skills"),
  photo: f.Photo === "received" ? "/profile.jpg" : undefined,
  cv: f["CV PDF"] === "received" ? "/cv.pdf" : undefined,
  links: nonEmpty({ scholar: pick("Google Scholar"), github: pick("GitHub"), linkedin: pick("LinkedIn") }),
});
const profileChanged = JSON.stringify(current.profile ?? {}) !== JSON.stringify(profile);
decisions.push({
  db: "Profile",
  id: snap.profile.id,
  title: "Profile page",
  decision: profileChanged ? (current.profile?.sourceId ? "update" : "add") : "unchanged",
  reason: profileHolds.length ? `held fields with placeholders: ${profileHolds.join(", ")}` : "all fields filled",
});

const out = { syncedAt: snap.fetchedAt, source: snap.source, profile, ...next };
const counts = Object.fromEntries(["add", "update", "remove", "unchanged", "ignore", "hold"].map((d) => [d, decisions.filter((x) => x.decision === d).length]));
const changed = counts.add + counts.update + counts.remove > 0;

if (!dry) writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");

const md = [
  `| Source | Item | Decision | Reason |`,
  `|---|---|---|---|`,
  ...decisions.map((d) => `| ${d.db} | ${String(d.title).replace(/\|/g, "\\|").slice(0, 80)} | **${d.decision}** | ${d.reason} |`),
].join("\n");
if (logPath) writeFileSync(logPath, md + "\n");
if (decisionsPath) writeFileSync(decisionsPath, JSON.stringify(decisions, null, 2));

console.log(JSON.stringify({ changed, counts }, null, 0));
if (!logPath) console.log(md);
