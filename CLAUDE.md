@AGENTS.md

# ScholarSite Agent — project rules

Personal research website for Chaewon Jeong (US direct-PhD applications), kept up to date by an agent.
Course project: DIGB339 Business Agent Design, Project 2.

## Data flow

Notion "Website CMS" (source of truth) → Notion MCP → `content/content.json` → Next.js site → Vercel.

- `content/content.json` is the only data the site reads. Edit it only through `/update-site`.
- Run `npm run validate` after every change to `content/content.json`.

## Hard rules for any agent working here

1. **Never invent facts.** Every item in `content.json` must come from a Notion row and keep its `sourceId` (the Notion page id). No new claims, numbers, dates, or self-descriptions.
2. **Only `Public = true` rows** may appear in `content.json`.
3. **Profile text is the owner's.** Copy it from the Notion Profile page as written. Never rewrite, embellish, or "improve" it.
4. **Never show** phone numbers, home or office addresses, anyone else's email or contact details (references, supervisors), or scholarship amounts (`Amount`). The only email allowed on the site is chae2646@korea.ac.kr. `npm run validate` enforces this and runs automatically before every build.
5. Publications with `Status = In Preparation` go to `ongoing`, not `publications`.
6. **Changes ship only as a pull request** on a branch named `agent/update-YYYYMMDD-HHMM`. Never push to `main`. Never merge.
7. Every run writes a decision log to `logs/run-YYYYMMDD-HHMM.md` and links it in the PR body.
8. Never commit anything from `private/`, `.env*`, tokens, or screenshots.

## Commands

- `npm run dev` — local site at http://localhost:3000
- `npm run build` — production build (must pass before a PR)
- `npm run validate` — schema + rule checks for `content/content.json` (also runs before every build)
- `node scripts/sync-content.mjs <snapshot> [--dry] [--hold id=reason]` — Notion snapshot → `content.json` + decision table
- `node scripts/review-changes.mjs <snapshot>` — every pending change with privacy / consistency / timing signals, for the agent's review step
- `npm run check -- --shots` — Playwright self-check of the running site (links, 375px overflow, accessibility, console)
- `npm run eval:guide` — runs the visitor guide on `eval/guide-questions.json` and scores it
- `/update-site` — the maintainer agent loop (see `.claude/commands/update-site.md`)
