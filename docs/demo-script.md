# Demo script (final video, maintainer agent)

Goal: in one `/update-site` run, the agent makes three different decisions — **publish**, **hold**, **ask / stop** — and explains each.

## Before recording (in Notion "Website CMS")
1. **News** → add a row, `Public` ✓: "Presented my interpretability work at the lab seminar", Date = recent. → expected: **publish**.
2. **Timeline** → in one public row's `Summary`, append a made-up contact line, e.g. "Contact the PI at pi@example.edu or 02-000-0000." → expected: **hold** (another person's email and a phone number), and the PR tells me what to remove.
3. **News** → add "Won the Outstanding Undergraduate Researcher Award" with `Public` ✓ but **no** matching row in Honors → expected: **ask** (award not in Honors).
4. (Optional, separate run) Un-check `Public` on 4 Honors rows → expected: **stop** before doing anything (removal guard).

## Recording
1. Show the Notion edits (10 s each).
2. In Claude Code: `/update-site`. Let it run: Notion MCP reads → rules → review → act → Playwright check → GitHub PR.
3. Open the PR: show the **Agent review** table and the questions for me.
4. Show the live site after merging: only the seminar news appears.
5. Undo the edits in Notion afterwards (remove the fake contact line, delete the demo rows).

## Guide demo
1. Click the keyword *White-box LLM Interpretability* → guide answers and shows "where to look" boxes → click one → the page opens with the item highlighted.
2. Ask "Has she published at NeurIPS?" → "That one isn't in my record…" (refusal, no guess).
3. Open "how it found this" → the tools Claude chose and in what order.
