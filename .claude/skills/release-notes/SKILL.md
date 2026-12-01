---
name: release-notes
description: Write the release notes ("Novinky na stránke") for vedúci and participants after a hackathon or a batch of prod deploys — every merged FE and BE PR since the last notes, judged by its real impact, grouped by audience and area, in Slovak, with screenshots. Produces a draft for review, a GitHub Release body and a Discord message. Use for "release notes", "changelog", "novinky", "čo sme spravili", "zhrň hackathon".
---

# release-notes — notes for people who use the site

Run by hand, usually once after a hackathon, when most of what was built is on prod. The output is for
vedúci and participants, not developers: what they can now do, where, with a picture.

**WIP** — the format is still being tuned; see `references/areas.md` for the sections and subheaders.

## 1. Gather

```bash
.claude/skills/release-notes/scripts/gather.sh .release-notes/<yyyy-mm-dd> [fe-since] [be-since]
```

The range starts at the latest `release-notes-*` tag in each repo (the prod commits the previous notes covered).
With no tag yet, pass the start refs: by default the `headSha` of the last successful prod deploy before the
period the notes cover, per repo
(`gh run list -R ZdruzenieSTROM/<repo> --workflow deploy-prod.yml --status success -L 30 --json headSha,createdAt`),
and tell the person which deploys you picked. The range ends at `master`; each PR is marked `PROD` or
`master` by whether the last successful `deploy-prod.yml` run contains it. `.release-notes/` is gitignored.

## 2. Judge every PR — none skipped, FE and BE alike

For each PR in `prs.json`, read the title, the body, the closed issues (body and comments) and, when those
don't say what a user sees, the diff (`gh pr diff <n> -R ZdruzenieSTROM/<repo>`). Decide:

- **impact** — one Slovak sentence of what changes for the reader, concrete: not "datetimes with seconds
  precision" but "deadline sa dá nastaviť na 23:59:59, nie len na 23:59:00". Use the numbers the PR
  measured. Where it measured only a "before", timing a few public read-only requests on prod is fine;
  say in the review notes that the number is your own. If you can't tell what a user sees, say so — don't
  guess.
- **several effects** — a PR that changes things for two audiences (a LaTeX import for vedúci that also
  fixes formulas participants see) gets one bullet in each place.
- **section and area** — `references/areas.md`.
- **pairing** — a BE PR that exists for a FE feature folds into that FE bullet (link both). A feature whose
  FE or BE half is not on prod goes to Čoskoro, even if the other half is.
- **screenshot** — reuse an image from the PR body when it shows the final state; otherwise note what to
  capture and where (below). None for Technické.
- **drop** — pure internal work (refactors, CI, agent docs) that no one outside the repo notices goes into
  Technické as at most a few words, or is dropped; list dropped PRs in the review notes so nothing
  disappears silently.
- **within the range** — a bug introduced and fixed inside the range never reached the reader as a change:
  drop the fix and describe the feature as it ends up. A version bump overtaken by a later one, or a PR
  superseded by another, folds into the later one.

With many PRs, split `prs.json` into FE-on-prod, FE-master-only and BE parts and give each to a
parallel subagent with `references/judge-brief.md`; each writes `judged-<part>.json`. Merge them
(`jq -s add judged-*.json > judged.json`), then pair, fold and write. The judges' open questions go into
the review notes, not into the text.

## 3. Screenshots

Own captures go to `.release-notes/<yyyy-mm-dd>/img/`; their names are the keys in `images.json` and in the `📷`
lines (`fe-946.png`, `fe-940-before`). Pictures reused from a PR need no file.

- Reused from a PR: its `user-attachments` URL goes straight into `images.json`; a local copy is only
  needed to look at it.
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
  ships shows the old names. A PR's own screenshot can be outdated the same way by a later PR in the range:
  retake it.
- No staff session in the pane, or not allowed to use it: list the admin pictures as missing in the review
  notes and ask the person; don't log in yourself.

## 4. Write

Two readers: most people read only the Discord message, a few open the release for everything. So the
release is complete and the Discord message is short.

Into `.release-notes/<yyyy-mm-dd>/`:

- `draft.md`: the release notes (format below), then `---` and **review notes**: calls to check, what
  was dropped or folded, which bullets have no picture and why.
- `images.json`: `{"<name>": "<hosted URL>"}`. A picture from a PR keeps that PR's `user-attachments`
  URL. Own captures are uploaded the way `AGENTS.md` § Screenshots in PRs says (`gh pr edit|comment
  --attach`, gh ≥ 2.99) as a comment on the PR whose change the picture shows (`gh pr comment <n>
  --attach`), where it also documents that change. Uploads are public and permanent: check every image for
  personal data first, and upload only after the person agreed to the picture.
- `release.md`: `scripts/render.py .release-notes/<yyyy-mm-dd> .release-notes/<yyyy-mm-dd>/images.json > …/release.md`.
  It drops the review notes and the `# ` title, expands `{fe#903 be#657}` into PR links and the authors'
  @handles, and turns each `📷` line into a collapsed block. A picture with no hosted URL yet renders as
  `MISSING:<name>` and is listed on stderr, so the notes can be reviewed before uploading; a release body
  must not contain `MISSING:`.
- `discord.md`: one message (under 2000 characters, counted with the final release link, which alone is
  ~90) for the many who read only Discord. Count characters, not bytes: `LC_ALL=en_US.UTF-8 wc -m`, because
  without a UTF-8 locale `wc -m` returns bytes, ~150 more for a Slovak message. A `##` title
  with 🌲, one line of intro with the count of PRs and of people behind them (from `prs.json`, bots like
  Dependabot left out: `jq '[.[] | select(.author | startswith("app/") | not)] | length, ([.[].author] |
  unique | length)'`), then `###` sections with an emoji: 👩‍🎓 Pre účastníkov, ✏️ Opravovanie,
  🛠️ Admin, ⚙️ Pod kapotou. 3 – 5 bullets each, every one opening with a **bold** lead. User-facing numbers
  are fine ("za tretinu sekundy namiesto ~2 s"); technical ones (query counts, versions, CI times) stay in
  the release. No PR links or @handles. Last line: `-# Všetko ostatné aj s obrázkami pred a po: <link>`.
  Pictures are dragged into the message by hand: suggest 3 – 4 "after" shots of the changes most people
  will meet (participants first); before/after pairs don't read in Discord's gallery. The release link is
  `https://github.com/ZdruzenieSTROM/webstrom-frontend/releases/tag/release-notes-<yyyy-mm-dd>`, which works only
  once the release is published.

Format of `draft.md`:

```markdown
# Novinky na stránke — <mesiac rok>

## Pre účastníkov

#### Poradie
- Poradie sa načíta za tretinu sekundy namiesto 2 sekúnd. {be#663}

#### Zadania
- Tlačidlo **Vytlačiť** vytlačí len zadania série. {fe#946}
  📷 fe-946.png
- Vzorce sú zase na samostatnom riadku. {fe#940}
  📷 fe-940-before → fe-940-after

## Opravovanie
## Admin
## Pripravujeme
- Backend support for a feature the site doesn't show yet. {be#659}

## Technické
#### Bezpečnosť
#### Aktualizácie
- Next.js 16.0.7 → 16.4.6, React 19.2.1 → 19.3.1. {fe#880}
#### Server a nasadzovanie
#### Monitoring chýb
#### Vývoj

## Čoskoro
- … (only while something is merged but not on prod; a proposal for the person running this)
```

- `####` subheaders are the page or part of the site the change lives on (`references/areas.md`).
- Every bullet ends with its PRs in `{…}`; a change made of a FE and a BE PR lists both.
- Use a **before → after** pair wherever the PR has one; a single picture only when there is no "before".
- Technické is complete and structured too: versions as `old → new`, read at both ends of the range, never
  from memory: FE from `package.json`, BE from `Pipfile.lock` (the image runs `pipenv sync`;
  `requirements.txt` can drift) and the Python version from `docker/webstrom-backend.dockerfile`.
- Security fixes say plainly what was exposed. If personal data was readable, ask the person whether
  anyone needs telling beyond the notes (GDPR); that decision is theirs, not the notes'.
- Slovak, tykanie, no jargon outside Technické (no "RA", "endpoint", "N+1"). Leave out empty sections.

## 5. Publish: a draft first, the release only on an explicit yes

A draft release is visible only to people with push access, notifies no one and creates no tag, so it is
the place to check the rendering. First look for an existing one, draft or published: `gh release view release-notes-<yyyy-mm-dd> -R
ZdruzenieSTROM/webstrom-frontend` finds a draft by its pending tag too. If it exists, update its body (below)
rather than create a second one. Otherwise:

```bash
gh release create release-notes-<yyyy-mm-dd> -R ZdruzenieSTROM/webstrom-frontend --draft \
  --target <full FE prod SHA> --title "Novinky — <mesiac rok>" --notes-file .release-notes/<yyyy-mm-dd>/release.md
```

The tag is `release-notes-<yyyy-mm-dd>`, the day the notes are first published: there can be more than one
release in a month. The title names the period the notes cover ("Novinky — november 2026"). An update
(section 6) keeps both. `gather.sh` picks the latest `release-notes-*` tag by name, which the date format keeps in
order. The tags mark the **prod** commits (the `headSha` of the last successful `deploy-prod.yml` run), not
`master`: PRs under Čoskoro are past the tag, so the next run gathers them again and moves them into their
section. `--target` needs the full SHA. Update an existing release's body with
`gh release edit release-notes-<yyyy-mm-dd> -R ZdruzenieSTROM/webstrom-frontend --notes-file …/release.md`. Not with
a plain `gh api -X PATCH …/releases/<id> -F body=…`: on a draft that resets the pending tag to `untagged-…`
(seen 2026-11-29), and `gh release view <tag>` stops finding it.
The draft's page needs a GitHub login. Open every `<details>` and check that every image's `naturalWidth`
is > 0 in a browser that is signed in to GitHub.

Publishing (`gh release edit <tag> --draft=false`) notifies everyone watching the repo's releases; deleting
the release afterwards doesn't take that back. On the publish, also tag the backend
(`release-notes-<yyyy-mm-dd>` on the BE prod SHA) so the next run starts there. A published release
stays editable (`gh release edit`), and the repo has immutable releases off. The @handles in the notes
notify those people on publish too. Posting `discord.md` is the reader's choice, by hand.

## 6. Update notes already sent

Something still lands after the notes went out, typically a release shortly after a hackathon (PROCHA).
Then the same release grows rather than a new one appearing.

1. **Gather into the same folder** with the defaults. The `release-notes-*` tags still mark the prod commits the
   sent notes covered, so the range is what is new plus what was under Čoskoro. `gather.sh` adds them to
   the existing `prs.json` instead of replacing it (render.py needs the old PRs too) and checks the
   remaining off-prod ones against prod again. Judge only the PRs it printed; move Čoskoro bullets whose PRs
   are on prod now into their sections.
2. **Merge them into the same `draft.md`**, into their sections and subheaders, as if they had always been
   there. Add `_Doplnené <d. m. yyyy>_` under the title. A change to something already listed edits that
   bullet rather than adding a second one.
3. **Write two Discord texts** and let whoever runs this choose:
   - `discord.md`: the full message, updated. The author of the original message can edit it in place.
   - `discord-update.md`: only the new changes ("Doplnenie k novinkám z <d. m.>: …") with the release link,
     for anyone else to post as a reply in the original thread or as a new message.
4. **Update the release** on an explicit yes: `gh release edit release-notes-<yyyy-mm-dd> -R
   ZdruzenieSTROM/webstrom-frontend --notes-file …/release.md`. Unverified whether an edit notifies watchers the way publishing does;
   note what happens on the first update.
5. **Move both tags** to the current prod SHAs, so the next run starts after them. Update the
   ref in place:

   ```bash
   gh api -X PATCH repos/ZdruzenieSTROM/<repo>/git/refs/tags/release-notes-<yyyy-mm-dd> -f sha=<full SHA> -F force=true
   ```

   Don't delete and recreate the tag: the release hangs on it. Moving is possible only while the repo keeps
   immutable releases off (`gh api repos/ZdruzenieSTROM/webstrom-frontend/immutable-releases`). Check the
   release page still shows the tag afterwards; the first real move confirms this step.
