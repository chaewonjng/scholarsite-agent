// Self-check used by the maintainer agent after every content change (acceptance criterion 2).
// Opens every page at desktop and mobile width and checks:
//   1. no broken internal links or missing #anchors   2. no horizontal overflow at 375px
//   3. no serious accessibility violations (axe-core)  4. no console errors
// Usage: BASE=http://localhost:3000 node scripts/check-site.mjs [--external] [--shots]
// Writes .agent-tmp/check-report.json; exit code 1 if anything fails.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const BASE = process.env.BASE ?? "http://localhost:3000";
const PAGES = ["/", "/news", "/research", "/experience", "/honors", "/cv"];
const VIEWPORTS = [{ name: "desktop", width: 1280, height: 900 }, { name: "mobile", width: 375, height: 812 }];
const checkExternal = process.argv.includes("--external");
const shots = process.argv.includes("--shots");
const axeSource = require("fs").readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const exe = ["/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(existsSync);
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
mkdirSync(".agent-tmp/shots", { recursive: true });

const failures = [];
const report = { base: BASE, checkedAt: new Date().toISOString(), pages: [], links: [], failures };
const anchorsByPage = {};
const links = new Map(); // href -> first page that used it

for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  for (const path of PAGES) {
    const page = await ctx.newPage();
    const consoleErrors = [];
    page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
    const res = await page.goto(BASE + path, { waitUntil: "networkidle" });
    const status = res?.status() ?? 0;
    // page-level overflow, plus content that is cut off by a clipped container (overflow: hidden)
    const overflow = await page.evaluate(() => {
      const page = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      const vw = document.documentElement.clientWidth;
      let clipped = 0;
      for (const el of document.querySelectorAll("main *, aside *")) {
        const r = el.getBoundingClientRect();
        if (r.width && r.height && r.right > vw + 1) clipped = Math.max(clipped, Math.round(r.right - vw));
      }
      return Math.max(page, clipped);
    });
    await page.addScriptTag({ content: axeSource });
    const axe = await page.evaluate(async () => {
      // @ts-ignore
      const r = await window.axe.run(document, { resultTypes: ["violations"] });
      return r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id} (${v.nodes.length})`);
    });
    if (vp.name === "desktop") {
      anchorsByPage[path] = await page.$$eval("[id]", (els) => els.map((e) => e.id));
      for (const href of await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")))) {
        if (!links.has(href)) links.set(href, path);
      }
    }
    if (shots) await page.screenshot({ path: `.agent-tmp/shots/${vp.name}${path === "/" ? "-home" : path.replace(/\//g, "-")}.png`, fullPage: true });
    const entry = { path, viewport: vp.name, status, overflowPx: overflow, axeSerious: axe, consoleErrors };
    report.pages.push(entry);
    if (status !== 200) failures.push(`${vp.name} ${path}: HTTP ${status}`);
    if (overflow > 0) failures.push(`${vp.name} ${path}: horizontal overflow ${overflow}px`);
    if (axe.length) failures.push(`${vp.name} ${path}: accessibility ${axe.join(", ")}`);
    if (consoleErrors.length) failures.push(`${vp.name} ${path}: console errors (${consoleErrors.length})`);
    await page.close();
  }
  await ctx.close();
}

// links
for (const [href, from] of links) {
  let ok = true, note = "";
  if (href.startsWith("mailto:")) { note = "mailto"; }
  else if (href.startsWith("/") || href.startsWith("#")) {
    const [p, hash] = (href.startsWith("#") ? from + href : href).split("#");
    const r = await fetch(BASE + p).catch(() => null);
    ok = !!r && r.ok;
    note = r ? `HTTP ${r.status}` : "unreachable";
    if (ok && hash) {
      if (!anchorsByPage[p]) {
        const page = await browser.newPage();
        await page.goto(BASE + p);
        anchorsByPage[p] = await page.$$eval("[id]", (els) => els.map((e) => e.id));
        await page.close();
      }
      if (!anchorsByPage[p].includes(hash)) { ok = false; note = `missing anchor #${hash}`; }
    }
  } else if (checkExternal) {
    const r = await fetch(href, { method: "GET", redirect: "follow" }).catch(() => null);
    ok = !!r && r.status < 400 || r?.status === 999 /* LinkedIn blocks bots */;
    note = r ? `HTTP ${r.status}` : "unreachable";
  } else note = "external (not checked; use --external)";
  report.links.push({ href, from, ok, note });
  if (!ok) failures.push(`link ${href} on ${from}: ${note}`);
}

await browser.close();
writeFileSync(".agent-tmp/check-report.json", JSON.stringify(report, null, 2));
if (failures.length) {
  console.error(`✗ site check: ${failures.length} problem(s)\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log(`✓ site check passed: ${PAGES.length} pages × ${VIEWPORTS.length} widths, ${links.size} links, 0 overflow, 0 serious a11y issues`);
