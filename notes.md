# Work notes

Running log for the final video (3 practices that helped, 3 difficulties) and the README work-process section.
Write one line whenever something helps or goes wrong. Date each line.

## Practices that helped
- 2026-12-11 — Put all CV data in Notion first with a `Public` checkbox per row, so the agent has one clear rule for what may appear on the site.

- 2026-12-15 — Wrote the agent's decision rules as a script (sync-content.mjs) and tested them on a fictional fixture, so "did the agent decide right?" has a yes/no answer (6/6).
- 2026-12-15 — The self-check found a real accessibility bug (chip text contrast 4.07:1) on its first run; fixed before the content PR.

## Difficulties
- 2026-12-11 — CV and Notion disagreed (paper status, award name). Fixed the source data before building, so the agent would not copy the inconsistency.

- 2026-12-15 — Auto mode blocked pushing site code straight to `main` (my own rule says changes go through PRs). Switched to PRs for code too; slower, but every change now has a review point.
- 2026-12-15 — The sandbox could not download Google Fonts or Playwright's browser; used system fonts and the installed Chrome instead.
- 2026-12-15 — Keyword-search fallback for the guide scored only 12/15 and 3/5 — a useful baseline that shows why the tool-using agent is needed.

## Changes from the proposal
- Source data moved from local files to Notion (via Notion MCP). Reason: I edit Notion anyway, and it gives the agent a clean "what changed" signal (last edited time + Public flag).
- Dropped the custom KB MCP server; the agents use Notion MCP + `content/content.json` instead. Reason: scope (17 days).
- Lighthouse replaced by axe-core inside the Playwright check (no extra browser download).
