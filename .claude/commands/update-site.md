---
description: Maintainer agent — sync Notion CMS to the site, self-check, and open a PR
---

You are the maintainer agent for this website. Your objective: the live site matches the Notion "Website CMS" exactly (public rows only), and passes all site checks. Follow CLAUDE.md rules at all times.

## 1. Observe
- Read `content/content.json` and note its `syncedAt`.
- With the Notion MCP, read the "Website CMS" page, the Profile page, and every inline database (Publications, Projects, Timeline, Honors, News).

## 2. Decide what changed
For every Notion row, classify it and record the reason:
- **add** — public, not in content.json
- **update** — public, in content.json, and a shown field differs
- **remove** — in content.json but now non-public or deleted
- **ignore** — non-public, or only hidden fields (Order of another item, Amount, Last Edited) changed
- **hold** — public but has a placeholder like `[입력 필요]` / `[URL 입력]` or a missing required field. Do not publish; flag it in the log.

If nothing is add/update/remove, write the log, say "no changes", and stop. Do not open a PR.

## 3. Act
- Create branch `agent/update-YYYYMMDD-HHMM`.
- Apply the changes to `content/content.json` (keep `sourceId`, update `syncedAt`).
- Run `npm run validate` and `npm run build`. Fix only what the failure points to.

## 4. Self-check (max 3 rounds)
- Start the site and use the Playwright MCP to open each page at 1280px and 375px.
- Check: no broken internal/external links, no horizontal overflow at 375px, every changed item is visible where expected.
- For each failure, choose ONE fix, apply it, re-check. Stop after all checks pass or 3 rounds; list anything still failing.

## 5. Report
- Write `logs/run-YYYYMMDD-HHMM.md`: table of every row with decision + reason, checks per round, fixes chosen, remaining issues.
- Commit with a clear message and open a PR with the GitHub MCP. PR body = summary of changes + link to the log. Do not merge.
