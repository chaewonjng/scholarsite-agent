# ScholarSite Agent

A personal research website for my US direct-PhD applications, kept accurate by an agent and explored through an interactive guide.

> Work in progress — DIGB339 Business Agent Design, Project 2 (final due 2026-12-20).

## Purpose and users
- **Owner (me):** I keep my CV data in a Notion database. The maintainer agent reads it through MCP, decides what changed, updates the site, checks it, and opens a pull request for me to review.
- **Visitors (professors, admissions readers):** an interactive guide on the home page finds the work relevant to their interest.

## Architecture
```
Notion "Website CMS" ──Notion MCP──▶ maintainer agent (Claude Code, /update-site)
                                        │ edits content/content.json
                                        │ self-checks with Playwright MCP
                                        ▼
                                   GitHub PR (GitHub MCP) ──merge──▶ Vercel
```

## Run locally
```bash
npm install
npm run dev        # http://localhost:3000
npm run validate   # check content/content.json
```
Maintainer agent: open this folder in Claude Code, connect the MCP servers in `.mcp.json` (`/mcp`), and run `/update-site`.
The GitHub MCP reads a token from the `GITHUB_PAT` environment variable — never commit it.

## Acceptance criteria
_To be filled with results._

## Work process, AI use, limitations
_To be written._
