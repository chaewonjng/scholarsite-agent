# ScholarSite Agent

A personal research website for my US direct-PhD applications, kept accurate by a **maintainer agent** and explored through a **visitor guide agent**.
DIGB339 Business Agent Design — Project 2.

- Live site: _added after deployment_
- Video: _submitted on LMS_

## Purpose and users

| User | Need | What the project does |
|---|---|---|
| **Me (owner)** | Keep the site current without editing code, and never publish something wrong or private. | I edit my records in Notion. The maintainer agent reads them through MCP, decides what changed, updates the site, checks it, and opens a pull request that I review and merge. |
| **Visitors (professors, admissions readers)** | Decide in a few minutes whether my work fits their lab. | A guide on the home page answers questions like *"Has she worked on interpretability?"* and links the exact items. It refuses to guess when the record has no answer. |

## The two agents

**1. Maintainer agent** — Claude Code running `/update-site` (`.claude/commands/update-site.md`), with the Notion, Playwright and GitHub MCP servers (`.mcp.json`).

| Step | What it observes | What it decides |
|---|---|---|
| Observe | Every row of the Notion "Website CMS" databases and the Profile page (via Notion MCP) | — |
| Decide (rules) | Snapshot vs. current `content/content.json` | For each row: **add / update / remove / unchanged / ignore / hold**. Holds = placeholders or dead links. |
| Review (judgment) | Each change with old/new text and privacy · consistency · timing signals (`scripts/review-changes.mjs`) | Per change: **publish / hold / ask**, with a reason. Holds another person's contact details, unpublished results or broken claims; asks when the record contradicts itself; stops if more than 3 rows would be removed. Never rewrites my text. |
| Act | — | Applies the change on a branch `agent/update-…`, runs `validate` + `build` |
| Self-check | The running site at 1280px and 375px (Playwright) | Which failed check to fix next, when to stop (all pass or 3 rounds) |
| Report | — | Writes `logs/run-….md`, opens a PR via GitHub MCP. **Never merges.** |

Mechanical rules live in `scripts/sync-content.mjs` so they are reproducible and testable; the agent's own judgment is the review step (publish / hold / ask), the stop conditions, and which fix to try when a self-check fails. `docs/demo-script.md` plants one change of each kind for the demo.

**2. Visitor guide agent** — `src/lib/guide-agent.ts`, served at `/api/guide`.
Claude gets three tools — `search_items`, `get_item`, `respond` — and decides which to call, how to re-search when a query misses, which 1–3 items to link, and when to say *"That isn't in my record."* Guardrails in code: cited ids must exist, an answer with no valid citation becomes a refusal, other people's emails are stripped, max 5 steps, rate limits, and a keyword-search fallback when no API key is set. The UI shows the agent's steps ("How the guide found this").

```
Notion (source of truth) ──Notion MCP──▶ maintainer agent ──▶ content.json ──▶ PR ──(I merge)──▶ Vercel
                                                                                      │
                                                         visitor ──▶ guide agent ──tools──┘ (site records only)
```

## Privacy by design
- Only rows with `Public` checked can reach the site; `private/` (raw CV, photo source) is git-ignored.
- `npm run validate` runs before every build and fails on: any email other than my public one, phone numbers, street addresses, scholarship amounts, or leftover placeholders.

## Run locally
```bash
npm install
npm run dev                    # http://localhost:3000
npm run validate               # content rules
npm run build && npx next start -p 3000
npm run check -- --shots       # self-check (needs Chrome)
```
The site is a landscape browser-window layout: a fixed sidebar (name, photo, menu) and a right panel that shows one section per click — About + guide, News, Research, Experience (filter tabs), Honors, CV. Guide answers link straight to the item (e.g. `/experience#item-…` opens the right tab).
```bash
npm run eval:sync              # acceptance test 1
npm run eval:guide             # acceptance test 3 (guide must be running)
```
Guide model: set `GEMINI_API_KEY` (free tier, default model `gemini-3.5-flash-lite`, override with `GUIDE_GEMINI_MODEL`) or `ANTHROPIC_API_KEY`. Gemini is used if both are set. Without a key, or when the API errors or hits its quota, the guide answers in keyword-fallback mode.
Maintainer agent: open the folder in Claude Code, connect the servers in `.mcp.json` via `/mcp` (GitHub MCP reads `GITHUB_PAT` from the environment), then run `/update-site`.

## Acceptance criteria and results

| # | Criterion (from the proposal) | How it is checked | Result |
|---|---|---|---|
| 1 | Update detection: 6 planted changes handled, nothing invented | `npm run eval:sync` on a fictional fixture (new paper, edited entry, new project, un-published item, dead link, touched-but-unchanged row) | **6/6** ✅ plus safety checks (no amounts, removed items gone) and the review step surfaces both planted issues (another person's email, an award missing from Honors) |
| 2 | Self-check: 0 broken links, no overflow at 375px, accessibility | `npm run check` (Playwright + axe-core, every page at 1280px and 375px) | **Pass** ✅ — caught real problems three times — chip text contrast 4.07:1, gray text contrast on 46 nodes after the redesign, and an 82px mobile overflow hidden by a clipped container (the check was extended to detect it) — all fixed before merging |
| 3 | Guide: ≥14/15 answerable linked correctly, 5/5 refusals, 0 invented items | `npm run eval:guide` on `eval/guide-questions.json` | Keyword baseline 12/15, 3/5 (`eval/results-guide-fallback.md`). Claude run: _pending API key_ |
| 4 | 4 of 5 classmates find the right item within 60 s | `eval/visitor-task.md` | _pending_ |

The first real maintainer run is PR #2 with its log `logs/run-20261215-0015.md` (23 adds, 4 ignored, Scholar/GitHub links held).

## Work process
_To be completed: what I built in what order, what changed from the proposal and why._

Changes from the proposal so far:
- Source data moved from local files to **Notion** (Notion MCP): I already edit Notion, and it gives the agent a clean "what changed" signal.
- Dropped the custom KB MCP server: Notion MCP + `content.json` covers it within 17 days.
- Lighthouse replaced by **axe-core** for the accessibility check (runs inside the same Playwright pass).

## How I used AI and how I checked it
- Claude (Claude Code) wrote most of the code and drafted the Notion records from my CV.
- Every record was checked by me against my CV; I corrected the award name, lab name, paper status and a TA description.
- Generated code is checked by the acceptance tests above, the content validator, and a build on every PR. Auto mode once blocked a direct push to `main`; all changes now go through PRs I merge.

## Limitations
- The keyword fallback is weak on synonyms (see baseline); the Claude guide needs an API key and costs money per question.
- Rate limits are per server instance, not global; the real cap is the Anthropic spending limit.
- The external-link check needs network access the build sandbox does not have; run `npm run check -- --external` locally.
- Content rules are pattern-based; my PR review is the final safeguard.
