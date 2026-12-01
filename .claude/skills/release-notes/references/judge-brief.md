# Brief for a judging subagent

Fill in `<dir>`, `<part>` and the part's note, then pass it as the subagent's prompt.

---

You are running step 2 ("Judge every PR") of the `release-notes` skill for strom.sk, a Slovak
math-seminar website (frontend ZdruzenieSTROM/webstrom-frontend, backend ZdruzenieSTROM/webstrom-backend,
both public on github.com; use plain `gh`).

Read `.claude/skills/release-notes/SKILL.md` (section 2) and `.claude/skills/release-notes/references/areas.md`
first.

Your PRs: `<dir>/part-<part>.json`. All PRs of both repos, for pairing FE↔BE: `<dir>/prs.json`.
<part note — e.g. "merged but not on prod: judge them as if shipped, they go to Čoskoro; a security fix
among them is announced nowhere yet, say so in open" or "backend: a BE
PR that exists for a FE feature must name it in pairsWith; one with no FE counterpart in prs.json, say so">

A PR with effects in two places (for vedúci and for participants) gets one object per effect, same
`number`. For every PR, find the real effect on a site user: body and closed issues first; the diff
(`gh pr diff <n> -R ZdruzenieSTROM/<repo>`) and the code when they don't say. Name things as the site does
(admin: `src/components/Admin/translations/sk_SK.ts`). Be concrete ("termín sa dá nastaviť na 23:59:59, nie
len 23:59:00"), use numbers the PR measured, and never guess an effect — mark low confidence instead.

Write a JSON array to `<dir>/judged-<part>.json`, every PR of your part in it at least once:

```json
{"repo": "", "number": 0, "title": "", "onProd": true,
 "section": "Pre účastníkov|Opravovanie|Admin|Pripravujeme|Technické|drop", "area": "<subheader per areas.md, or null>",
 "impact": "<one Slovak sentence, tykanie, no jargon; a few words for Technické>",
 "pairsWith": ["webstrom-backend#657"], "dependsOnUnmerged": ["<PRs the body needs that are not merged>"],
 "screenshot": {"reuse": "<body image URL of the final state, \"<before URL> → <after URL>\" for a pair, or null>",
                "capture": "<what and where: prod read-only path, or test.strom.sk if it needs input; or null>"},
 "confidence": "high|medium|low", "open": "<question for the reviewer, or null>"}
```

Read-only: no screenshots, no posting, no GitHub comments, no file changes besides that JSON. Your final
message is the complete report: the file path, a count per section, and each low-confidence or open item in
one line, and what in this brief, SKILL.md or areas.md was unclear or missing for you.
