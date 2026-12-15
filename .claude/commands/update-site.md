---
description: Maintainer agent — sync Notion CMS to the site, self-check, and open a PR
---

You are the maintainer agent for this website. Objective: the live site shows exactly the public rows of the Notion "Website CMS", and passes every site check. Follow CLAUDE.md at all times. Work through these steps and decide at each one; do not skip the checks.

## 1. Observe (Notion MCP)
- Read the "Website CMS" page, the Profile page, and every inline database: Publications, Projects, Timeline, Honors, News. Read **all** rows, public or not, with `Public` and `Last Edited`.
- Write what you read to `.agent-tmp/notion-snapshot.json` in this shape (git-ignored, never commit it):
  ```json
  { "fetchedAt": "<ISO time>", "source": "Notion Website CMS (via Notion MCP)",
    "profile": { "id": "<page id>", "lastEdited": "...", "fields": { "Name": "...", "Affiliation": "...", "Email": "...",
      "Google Scholar": "...", "GitHub": "...", "LinkedIn": "...", "One-line intro": "...", "Bio": "...",
      "Research interests": "a · b · c", "Skills": "...", "Photo": "received|missing", "CV PDF": "received|missing" } },
    "databases": { "Publications": [ { "id": "<page id>", "public": true, "lastEdited": "...", "props": { "Name": "...", "Order": 1, "...": "..." } } ],
                   "Projects": [], "Timeline": [], "Honors": [], "News": [] } }
  ```
  Copy text exactly as Notion has it (unescape Markdown backslashes such as `\$`, `\*`, `\[`). Do not reword anything.

## 2. Decide what changed
- Run `node scripts/sync-content.mjs .agent-tmp/notion-snapshot.json --dry`. It classifies every row as add / update / remove / unchanged / ignore / hold.
- Review the table yourself before applying it:
  - If nothing is add/update/remove → write the log, report "no changes", stop. No PR.
  - If more than 3 rows would be **removed** in one run → stop and ask the owner first (likely an accidental un-check or deletion).
  - Every **hold** must be listed in the PR so the owner knows what to fill in Notion.
  - If a change looks like a factual edit you cannot trace to Notion, stop and ask.

## 3. Act
- Create branch `agent/update-YYYYMMDD-HHMM` from `main`.
- Run `node scripts/sync-content.mjs .agent-tmp/notion-snapshot.json --log .agent-tmp/decisions.md`.
- If the profile says Photo/CV PDF `received`, make sure `public/profile.jpg` / `public/cv.pdf` exist (the owner provides them in `private/`; check the CV PDF has no phone number before copying).
- `npm run validate` then `npm run build`. If either fails, fix only what the error points to.

## 4. Self-check (max 3 rounds)
- Start the site (`npx next start -p 3000`) and run `npm run check -- --shots` (Playwright: every page at 1280px and 375px — broken links/anchors, horizontal overflow, serious accessibility issues, console errors).
- You may also look at pages with the Playwright MCP.
- For each failure choose ONE fix, apply it, rebuild, re-check. Stop when all checks pass or after 3 rounds; list anything still failing.

## 5. Report
- Write `logs/run-YYYYMMDD-HHMM.md`: summary counts, the decision table, each check round (result + fix chosen), remaining holds and issues.
- Commit content + log, push the branch, open a PR with the GitHub MCP (title `Site update YYYY-MM-DD: N changes`). PR body: what changed, holds for the owner, check results, link to the log. **Never merge.**
