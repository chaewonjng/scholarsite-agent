// Validates content/content.json against the CLAUDE.md rules.
// Usage: npm run validate   (exit code 1 on any error)
import { readFileSync } from "node:fs";

const path = new URL("../content/content.json", import.meta.url);
const data = JSON.parse(readFileSync(path, "utf8"));
const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);

const LISTS = ["publications", "ongoing", "projects", "timeline", "honors", "news"];
const PLACEHOLDER = /\[[^\]]*(입력|필요|TODO|URL)[^\]]*\]/;
const PHONE = /\+?\d{2,3}[\s)-]*\d{2,4}[\s-]\d{3,4}[\s-]?\d{0,4}/;
const MONEY = /\$\s?\d/;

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
