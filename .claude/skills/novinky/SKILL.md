---
name: novinky
description: Write the release notes ("Novinky na stránke") for vedúci and participants after a hackathon or a batch of prod deploys — every merged FE and BE PR since the last notes, judged by its real impact, grouped by audience and area, in Slovak, with screenshots. Produces a draft for review, a GitHub Release body and a Discord message. Use for "release notes", "changelog", "novinky", "čo sme spravili", "zhrň hackathon".
---

# novinky — release notes for people who use the site

Run by hand, usually once after a hackathon, when most of what was built is on prod. The output is for
vedúci and participants, not developers: what they can now do, where, with a picture.

**WIP** — the format is still being tuned; see `references/areas.md` for the sections and area tags.

## 1. Gather

```bash
.claude/skills/novinky/scripts/gather.sh .novinky/<yyyy-mm> [fe-since] [be-since]
```

The range starts at the latest `novinky-*` tag in each repo (the previous notes); the first run passes the
start refs by hand. It ends at `master`; each PR is marked `PROD` or `master` by whether the last
successful `deploy-prod.yml` run contains it. `.novinky/` is gitignored.

## 2. Judge every PR — none skipped, FE and BE alike

For each PR in `prs.json`, read the title, the body, the closed issues (body and comments) and, when those
don't say what a user sees, the diff (`gh pr diff <n> -R ZdruzenieSTROM/<repo>`). Decide:

- **impact** — one Slovak sentence of what changes for the reader, concrete: not "datetimes with seconds
  precision" but "deadline sa dá nastaviť na 23:59:59, nie len na 23:59:00". Use the numbers the PR
  measured. If you can't tell what a user sees, say so — don't guess.
- **section and area** — `references/areas.md`.
- **pairing** — a BE PR that exists for a FE feature folds into that FE bullet (link both). A feature whose
  FE or BE half is not on prod goes to Čoskoro, even if the other half is.
- **screenshot** — reuse an image from the PR body when it shows the final state; otherwise note what to
  capture and where (below). None for Technické.
- **drop** — pure internal work (refactors, CI, agent docs) that no one outside the repo notices goes into
  Technické as at most a few words, or is dropped; list dropped PRs in the review notes so nothing
  disappears silently.

With many PRs, split `prs.json` into FE-on-prod, FE-master-only and BE parts and give each to a
parallel subagent with `references/judge-brief.md`; each writes `judged-<part>.json`. Merge them
(`jq -s add judged-*.json > judged.json`), then pair, fold and write. The judges' open questions go into
the review notes, not into the text.

## 3. Screenshots

Keep each in `.novinky/<yyyy-mm>/img/<repo>-<pr>.png`.

- Reused from a PR: download the `user-attachments` URL.
- Capture read-only views on **prod** (strom.sk) with the browser pane's existing staff session — never
  type into a field or save there. Anything that needs input, a save or a dialog: **test.strom.sk**, with
  throwaway data, and say what was created.
- Crop to the part that changed; one image per bullet, two for a before/after.
- Public pages: headless Chrome writes a file directly —
  `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --window-size=1280,900 --virtual-time-budget=8000 --user-data-dir="$(mktemp -d)" --screenshot="$PWD/img/<name>.png" <url>`.
  Logged-in views: the browser pane, which usually holds a staff session on prod and test. Each
  `computer` screenshot is also written to disk; its result names the file (`[Image: source: …jpg]`).
  Take it at `scale: 1` and copy that file into `img/`. The pane renders nothing while it is hidden;
  show it first. Native browser dialogs (`alert`, `confirm`, e.g. the unsaved-changes warning) never
  appear in a screenshot, so those bullets stay text-only.
- Personal data on a prod view: replace names and e-mails in the page's text (`javascript_tool`, a
  TreeWalker over text nodes) before the shot, never blur afterwards. Uploaded images are public and
  can't be deleted.
- Admin names on prod lag `master` while a rename is undeployed; a screenshot taken before the rename
  ships shows the old names.

## 4. Write

Into `.novinky/<yyyy-mm>/`:

- `draft.md`: the notes (format below), then `---` and **review notes**: calls to check, dropped and
  folded PRs, screenshots and what is still missing.
- `images.json`: `{"<file in img/>": "<hosted URL>"}`. A picture taken from a PR keeps that PR's
  `user-attachments` URL. Anything else (own captures, images that live on a branch the PR deletes after
  merge) is uploaded with the `uploading-attachments` skill. Those uploads are public and permanent, so
  check each image for personal data first.
- `release.md`: `scripts/render.py .novinky/<yyyy-mm> .novinky/<yyyy-mm>/images.json > …/release.md`.
  It drops the review notes and the `# ` title, and turns each `📷` line into a collapsed block.
- `discord.md`: the same notes as one Discord message: no images, `**bold**` area tags, under 2000
  characters (split if needed), ending with a link to the release for pictures.

Format of `draft.md`:

```markdown
# Novinky na stránke — <mesiac rok>

### Pre účastníkov
- **[Poradie]** Poradie sa načíta za tretinu sekundy namiesto 2 sekúnd.
- **[Zadania]** Tlačidlo „Vytlačiť“ vytlačí len zadania série.
  📷 fe-946.png
- **[Úlohy]** Náhľad vyzerá ako na stránke so zadaniami.
  📷 fe-903-before.png → fe-903-after.jpg

### Opravovanie
### Admin
### Technické
One paragraph.

### Čoskoro
- … (only while something is merged but not on prod; a proposal for the person running this)
```

`📷 a b` shows pictures side by side, `📷 a → b` as before / after. Slovak, tykanie, no jargon (no "RA",
"endpoint", "N+1"). Leave out empty sections.

## 5. Publish: a draft first, the release only on an explicit yes

A draft release is visible only to people with push access, notifies no one and creates no tag, so it is
the place to check the rendering:

```bash
gh release create novinky-<yyyy-mm> -R ZdruzenieSTROM/webstrom-frontend --draft \
  --target <full master SHA> --title "Novinky — <mesiac rok>" --notes-file .novinky/<yyyy-mm>/release.md
```

`--target` needs the full SHA. Update the body with
`gh api -X PATCH repos/ZdruzenieSTROM/webstrom-frontend/releases/<id> -F body=@…/release.md`.
The draft's page needs a GitHub login; the browser pane has none, so check it with the
`uploading-attachments` skill's `agent-browser` profile (open every `<details>`, and every image's
`naturalWidth` must be > 0).

Publishing (`gh release edit <tag> --draft=false`) notifies everyone watching the repo's releases; deleting
the release afterwards doesn't take that back. On the publish, also tag the backend
(`novinky-<yyyy-mm>` on the commit the notes ended at) so the next run starts there. A published release
stays editable (`gh release edit`), and the repo has immutable releases off. Posting `discord.md` is the
reader's choice, by hand.
