# ScholarSite Agent

A research website template that keeps itself up to date from Notion and guides its visitors. Built for PhD applications; the example deployment is my own site.

DIGB339 Business Agent Design, Project 2.

* Live example: https://scholarsite-agent.vercel.app/
* Video: on the LMS

## Purpose and intended user

Before writing code, I studied how researchers' websites differ from ordinary portfolio sites:

1. **Readers are busy.** A professor skims an applicant's site for a few minutes.
2. **Content changes often, structure does not.** Updates are repetitive and easy to forget.
3. **Mistakes are costly.** A CV holds things that must never go online: phone numbers, a supervisor's contact details, scholarship amounts.
4. **Presentation is personal.** The self description and the look of the site belong to the owner.

So I split the work. What repeats and can be checked is automated: syncing records, screening for private information, catching contradictions, testing the site, answering visitors. What needs taste or judgment stays with the owner: the profile text, the design, and approval of every change.

| User | Need | What the project does |
|---|---|---|
| **Owner** (the researcher) | Keep the site current without code or leaks | The owner edits Notion; the maintainer agent decides what to publish, checks the site, and opens a pull request |
| **Visitor** (professors, admissions readers) | See quickly whether the work fits | A chat guide answers from the site's records and links the exact items |

## The two agents

**Maintainer agent.** Claude Code runs `/update-site` (`.claude/commands/update-site.md`) with the Notion, Playwright and GitHub MCP servers. Its objective: the site shows exactly the public rows in Notion and passes every check.

| Step | What it observes | What it decides |
|---|---|---|
| Observe | All Notion rows and the Profile page | |
| Classify | The snapshot against `content/content.json` | Add, update, remove, unchanged, ignore or hold (rules in `scripts/sync-content.mjs`) |
| Review | Each change with privacy, consistency and timing signals (`scripts/review-changes.mjs`) | **Publish**, **hold** or **ask**, with a reason. Stops if more than 3 rows would be removed. Never rewrites the owner's text |
| Act | | Applies changes on a new `agent/update` branch, runs `validate` and `build` |
| Self check | The running site, desktop and mobile | Which failure to fix next; stops after all pass or 3 rounds |
| Report | | Writes a decision log in `logs/` and opens a pull request. It never merges |

**Visitor guide agent.** `src/lib/guide-agent.ts` (served at `/api/guide`) is an agentic RAG guide. The model chooses among three tools (`search_items`, `get_item`, `respond`): when to search again, which items to link, and when to answer "That isn't in my record." The answer comes through the `respond` tool's schema, so code can check it: cited ids must exist, uncited answers become refusals, other people's emails are removed. It runs on the Gemini free tier (Claude also works) and falls back to keyword search if the API fails.

## Using it for your own site

1. Fork the repository; run `npm install`.
2. In Notion, create a page with five inline databases (Publications, Projects, Timeline, Honors, News) and a Profile page. Put a `Public` checkbox in the first column (fields are listed in the command file).
3. Open the folder in Claude Code, connect the servers with `/mcp`, and set `GITHUB_PAT` (a token limited to this repository).
4. Run `/update-site`, read the pull request and its decision log, and merge.
5. Deploy on Vercel with `GEMINI_API_KEY` (or `ANTHROPIC_API_KEY`).

```bash
npm run dev            # local site
npm run validate       # privacy rules, also before every build
npm run check          # Playwright self check
npm run eval:sync      # acceptance test 1
npm run eval:guide     # acceptance test 3
```

## Acceptance criteria and results

| # | Criterion | How it was checked | Result |
|---|---|---|---|
| 1 | **Update detection.** Every changed row is handled correctly, nothing is invented | `npm run eval:sync`: fictional data with 6 planted changes (new paper, edited entry, new project, item made private, dead link, unchanged row) | **Pass, 6/6.** The review step also raised both planted issues (another person's email, an award missing from Honors). On real Notion data it held a phone number and asked about a personal note marked public |
| 2 | **Self check.** No broken links, mobile overflow, serious accessibility issues or console errors | `npm run check`: Playwright and axe core, 5 pages, desktop and mobile | **Pass.** It first caught three real bugs: 4.07:1 text contrast, gray text on 46 elements, and an 82px mobile overflow hidden in a clipped container |
| 3 | **Guide accuracy.** At least 14/15 answerable questions link a correct item, 5/5 unanswerable ones are refused, nothing invented | `npm run eval:guide` on the deployed site (Gemini), `eval/guide-questions.json` | **Pass: 15/15, 5/5, 0 invented.** Keyword search alone scored 12/15 and 3/5 (`eval/results-guide-fallback.md`) |
| 4 | **Visitor task.** At least 4 of 5 new visitors find the right item for a topic within 60 seconds | `eval/visitor-task.md`, 5 classmates | **Pass: 5/5,** about 20 seconds on average, all using the guide |

## Work process

| Phase | Work |
|---|---|
| **Pre: analysis** | Wrote the proposal. Analyzed researchers' websites to separate what must stay with the owner from what can be automated. Chose Notion as the single source of truth |
| **Pre: data** | Built the Notion databases from my CV with the Notion MCP, one inline database per CV section. Checked each row against the CV and fixed mismatches. Placed the `Public` checkbox in the first column so publishing is one click |
| **Main: rules** | Wrote the sync rules (public rows only, placeholders and dead links held) and a validator that blocks phone numbers, addresses, other emails, amounts and placeholders before every build |
| **Main: agent** | Combined the scripts into one command, `/update-site`. Added the review step (publish, hold, ask, stop) once the agent's judgment looked hidden behind the rules |
| **Main: site** | Built the example site with Next.js, personalized from collected design references |
| **Main: guide** | Collected chatbot references, wrote the answer rules (system prompt, tone, refusal rule) and the response schema, then the tools and guardrails. Switched from the Claude API to the Gemini free tier because of the cost and call limits of a paid key, and added the keyword fallback |
| **Post: verification** | Planted change tests, real Notion runs, self checks after design changes, the guide test, the visitor task |
| **Post: release** | Deployed on Vercel, rehearsed the demo, removed the CV file from the repository because it contained an address, wrote this README |

What helped: testable rules in scripts, an early self check, and one `Public` checkbox as the publishing rule. What was hard: CV and Notion disagreed (fixed the data first), long design iterations (each ran through the self check), and the agent's judgment buried under rules (added the review step).

## AI systems used

| System | Contribution | How I verified it |
|---|---|---|
| Claude Code (Claude Opus) | Most code, scripts, tests, and the maintainer agent | I reviewed every pull request, with tests, the validator and a build |
| Claude (chat) | Planning, proposal, design options, slides | Checked every statement about me against my CV |
| Gemini API | The model behind the guide | The guide test and the visitor task |
| Notion, Playwright, GitHub MCP | Reading records, testing, pull requests | Decision logs, pull request history |

This README was drafted with Claude, then edited and checked by me against the code and results.

## Privacy

Only rows marked `Public` reach the site, and the repository holds only information already on the public site. `private/`, `.env` files and the agent's working folder are ignored by git. The validator runs before every build, so a mistake cannot be deployed.

## Known limitations and unresolved failures

* **Design is not automated.** Design matters for a scholar site, but it reflects the owner's taste, so it stays manual on purpose; the agent only protects it (contrast, overflow, links). The layout is not yet a shared template, so another user edits it in code. Automation was focused on what a scholar site really needs, identified before building.
* **First data entry needs the owner.** Claude can fill Notion from a CV, but the owner must check every row.
* **Free tier quota.** When the daily Gemini quota runs out, the guide falls back to keyword search (12/15, 3/5). Rate limits are per server instance.
* **Privacy rules are patterns.** The owner's pull request review is the last safeguard.
* **Manual runs.** The owner starts the maintainer agent; it is not scheduled. A new kind of section needs a code change.
* **Small evaluations.** 20 questions and 5 visitors.
* **Not built:** the optional lab matching feature.
