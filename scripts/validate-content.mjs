// Validates content/content.json against the CLAUDE.md rules.
// Usage: npm run validate   (exit code 1 on any error)
import { readFileSync } from "node:fs";

const path = new URL("../content/content.json", import.meta.url);
const data = JSON.parse(readFileSync(path, "utf8"));
const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);

const LISTS = ["publications", "ongoing", "projects", "timeline", "honors", "news"];
const PLACEHOLDER = /\[[^\]]*(입력|필요|TODO|URL)[^\]]*\]/;
// international (+82 ...) or Korean domestic (010-..., 02-...) numbers; ISO dates and Notion ids do not match
const PHONE = /(\+\d{1,3}[\s).-]*\d{1,4}|\b0\d{1,2})[\s).-]+\d{3,4}[\s.-]\d{4}\b/;
const MONEY = /\$\s?\d/;
// Only this email may ever appear on the site.
const ALLOWED_EMAILS = new Set(["chae2646@korea.ac.kr"]);
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
// Street-address patterns (Korean road names, postal codes).
const ADDRESS = /\b\d{1,4},?\s*[A-Z][a-z]+-(ro|gil|daero)\b|\b(ro|gil)\s*\d+|[가-힣]+(로|길)\s*\d+|\b\d{5}\b(?!\s*(papers|items))/;

// Optional private denylist: one string per line in private/denylist.txt (git-ignored).
// Put anything that must never be published there, e.g. references' phone numbers.
let deny = [];
try {
  deny = readFileSync(new URL("../private/denylist.txt", import.meta.url), "utf8")
    .split("\n").map((s) => s.trim()).filter((s) => s && !s.startsWith("#"));
} catch { /* file is optional */ }

function scanSensitive(at, text) {
  for (const e of text.match(EMAIL) ?? []) {
    if (!ALLOWED_EMAILS.has(e.toLowerCase())) err(at, `email not allowed on the site: ${e}`);
  }
  if (ADDRESS.test(text)) err(at, "looks like it contains a street address");
  for (const d of deny) if (text.includes(d)) err(at, "contains a string from private/denylist.txt");
}

// Scan the whole file once, so nothing slips through a field the per-item checks skip.
scanSensitive("content.json", JSON.stringify(data));

for (const key of ["profile", ...LISTS]) {
  if (!(key in data)) err("root", `missing "${key}"`);
}

const seen = new Set();
for (const list of LISTS) {
  (data[list] ?? []).forEach((item, i) => {
    const at = `${list}[${i}]`;
    if (!item.sourceId) err(at, "missing sourceId (every item must trace to a Notion row)");
    else if (seen.has(item.sourceId)) err(at, `duplicate sourceId ${item.sourceId}`);
    else seen.add(item.sourceId);
    if (!item.title) err(at, "missing title");
    if ("amount" in item) err(at, "scholarship amount must not be published");
    if (list === "publications" && item.status === "In Preparation")
      err(at, "In Preparation papers belong in `ongoing`");
    const text = JSON.stringify(item);
    if (PLACEHOLDER.test(text)) err(at, "contains a placeholder like [입력 필요]");
    if (PHONE.test(text)) err(at, "looks like it contains a phone number");
    if (list === "honors" && MONEY.test(text)) err(at, "contains a money amount");
  });
}

const p = data.profile ?? {};
if (PLACEHOLDER.test(JSON.stringify(p))) err("profile", "contains a placeholder");
if (PHONE.test(JSON.stringify(p))) err("profile", "looks like it contains a phone number");

if (errors.length) {
  console.error(`✗ content.json: ${errors.length} problem(s)\n- ` + errors.join("\n- "));
  process.exit(1);
}
const counts = LISTS.map((l) => `${l} ${(data[l] ?? []).length}`).join(", ");
console.log(`✓ content.json valid (${counts})`);
