---
name: release-notes
description: Write the release notes ("Novinky na stránke") for vedúci and participants after a hackathon or a batch of prod deploys — every merged FE and BE PR since the last notes, judged by its real impact, grouped by audience and area, in Slovak, with screenshots. Produces a draft for review, a GitHub Release body and a Discord message. Use for "release notes", "changelog", "novinky", "čo sme spravili", "zhrň hackathon".
---

# release-notes — notes for people who use the site

Run by hand, usually once after a hackathon, when most of what was built is on prod. The output is for
vedúci and participants, not developers: what they can now do, where, with a picture.

Needs `gh` ≥ 2.99 signed in with push access, `jq` and `python3`. Earlier notes are the published releases
(`gh release list -R ZdruzenieSTROM/webstrom-frontend`); the latest one is the model for form and tone.

When notes went out only days ago, ask the person first: new notes, or an update of those (section 6)?

## 1. Gather

```bash
.claude/skills/release-notes/scripts/gather.sh .release-notes/<yyyy-mm-dd> [fe-since] [be-since]
```

The range starts at the latest `release-notes-*` tag in each repo (the prod commit the previous notes
covered) and ends at `master`; pass refs only for a different start. Each PR is marked `PROD` or `master` by
whether the last successful `deploy-prod.yml` run contains it. `.release-notes/` is gitignored.

- **Nothing new on prod** (the script says so): tell the person and stop. There is nothing to announce yet.
- A `NOT A PR` line is a commit pushed straight to `master` (`number: null` in `prs.json`): judge it from its
  diff like the others; its bullet has no reference.
- "prod is behind the start" means a rollback: ask the person, don't work around it.
- `range.json` keeps the `since` / `prod` / `master` SHAs of this moment. Versions and tags later use those,
  not a fresh lookup. Gathering again replaces both files; judge only PRs you haven't judged yet.

Then read what the previous notes promised:
`gh release view <latest tag> -R ZdruzenieSTROM/webstrom-frontend --json body -q .body`, the **Pripravujeme** and
**Čoskoro** sections. Check each item against prod. One that works now becomes a bullet in its section and
lists its old PRs too: a half that was already on prod last time is before the tag, so it is not gathered again.
One that still doesn't work is repeated in the new notes, as the next run reads only those. For an update of
sent notes (section 6) the same text is what you edit.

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
- **pairing** — a BE PR that exists for a FE feature folds into that FE bullet (link both). Look up every PR
  the body says it depends on, also one that isn't merged and so not in `prs.json`. A feature whose FE or BE half
  is not on prod goes to Čoskoro, even if the other half is. With one half on prod the item may not be left
  out: that half is behind the new tag, and only the published Čoskoro or Pripravujeme leads the next run to it.
- **security** — a fix that isn't on prod, whole, appears **nowhere**: not in Čoskoro, not in Discord. The hole is
  still open. Name it only in the review notes; the next run announces it.
- **screenshot** — reuse an image from the PR body when it shows the final state; otherwise note what to
  capture and where (below). None for Technické.
- **drop** — pure internal work (refactors, CI, agent docs) that no one outside the repo notices goes into
  Technické as at most a few words, or is dropped; list dropped PRs in the review notes so nothing
  disappears silently.
- **within the range** — a bug introduced and fixed inside the range never reached the reader as a change:
  drop the fix and describe the feature as it ends up. A version bump overtaken by a later one, or a PR
  superseded by another, folds into the later one.

With many PRs, split `prs.json` into FE-on-prod, FE-master-only and BE parts
(`jq '[.[] | select(.repo == "webstrom-frontend" and .onProd)]' prs.json > part-fe-prod.json`, …) and give each to a
parallel subagent with `references/judge-brief.md`; each writes `judged-<part>.json`. Merge them
(`jq -s add judged-*.json > judged.json`) and check that no PR of `prs.json` is missing from it, then pair,
fold and write. The judges' open questions go into the review notes, not into the text. A dozen PRs or fewer
need no subagents.

## 3. Screenshots

Own captures go to `.release-notes/<yyyy-mm-dd>/img/`; their names are the keys in `images.json` and in the `📷`
lines (`fe-946.png`, `fe-940-before`). Pictures reused from a PR need no file.

- Reused from a PR: its `user-attachments` URL goes into `images.json`. Open it first like any other picture:
  it must show the final state and nothing about real people.
- Capture read-only views on **prod** (strom.sk) — never type into a field or save there. Anything that needs
  input, a save or a dialog: **test.strom.sk**, with throwaway data, and say what was created.
- Crop to the part that changed; one image per bullet, two for a before/after.
- Public pages: headless Chrome writes a file directly (`<chrome>` is the binary of your system, on macOS
  `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`):
  `<chrome> --headless=new --hide-scrollbars --window-size=1280,900 --virtual-time-budget=8000 --user-data-dir="$(mktemp -d)" --screenshot="$PWD/.release-notes/<yyyy-mm-dd>/img/<name>.png" <url>`
  (from the repo root; `mkdir -p` the folder first).
- Logged-in views: a browser the person is already signed in to; never log in yourself. In the Claude desktop
  app that is the browser pane: show it first (hidden, it renders nothing), take a `computer` screenshot at
  `scale: 1` and copy the JPG its result names (`[Image: source: …]`). With no such session, list the admin
  pictures as missing in the review notes and ask.
- Native browser dialogs (`alert`, `confirm`, e.g. the unsaved-changes warning) never appear in a screenshot,
  so those bullets stay text-only.
- Pictures follow `AGENTS.md` § Screenshots in PRs: nothing about real people. Prefer test data; on a prod
  view replace every personal value on the page (name, e-mail, school, grade, event) before the shot, not
  only the name.
- Admin names on prod lag `master` while a rename is undeployed; a screenshot taken before the rename
  ships shows the old names. A PR's own screenshot can be outdated the same way by a later PR in the range:
  retake it.

## 4. Write

Two readers: most people read only the Discord message, a few open the release for everything. So the
release is complete and the Discord message is short.

Into `.release-notes/<yyyy-mm-dd>/`:

- `draft.md`: the release notes (format below), then a `---` line and the **review notes**, which stay private:
  calls to check, what was dropped or folded, which bullets have no picture and why.
- `images.json`: `{"<name>": "<hosted URL>"}`. A picture from a PR keeps that PR's `user-attachments`
  URL. Own captures are uploaded the way `AGENTS.md` § Screenshots in PRs says (`gh pr edit|comment
  --attach`, gh ≥ 2.99) as a comment on the PR whose change the picture shows (`gh pr comment <n>
  --attach`), where it also documents that change. Uploads are public and permanent: check every image for
  personal data first, and upload only after the person agreed to the picture.
- `release.md`: `.claude/skills/release-notes/scripts/render.py .release-notes/<yyyy-mm-dd> .release-notes/<yyyy-mm-dd>/images.json > …/release.md`.
  It drops the review notes and the `# ` title, expands `{fe#903 be#657}` into PR links and the authors'
  @handles, and turns each `📷` line into a collapsed block. A picture with no hosted URL yet renders as
  `MISSING:<name>` and is listed on stderr, so the notes can be reviewed before uploading; a release body
  must not contain `MISSING:`.
- `discord.md`: one message for the many who read only Discord:
  - `##` title with 🌲, then one intro line with the counts `gather.sh` printed last ("12 zmien od 4 ľudí").
  - `###` sections 👩‍🎓 Pre účastníkov, ✏️ Opravovanie, 🛠️ Admin, ⚙️ Pod kapotou; only those with content,
    3 – 5 bullets each, every one opening with a **bold** lead.
  - User-facing numbers are fine ("za tretinu sekundy namiesto ~2 s"); technical ones (query counts, versions,
    CI times), PR links and @handles stay in the release.
  - Last line `-# Všetko ostatné aj s obrázkami pred a po: <link>`, the link being
    `https://github.com/ZdruzenieSTROM/webstrom-frontend/releases/tag/release-notes-<yyyy-mm-dd>`, which works
    only once published.
  - Under 2000 characters with the link, counted by `LC_ALL=en_US.UTF-8 wc -m`: without a UTF-8 locale
    `wc -m` counts bytes, ~150 more for a Slovak message.
  - Pictures are dragged in by hand: suggest 3 – 4 "after" shots of the changes most people will meet
    (participants first); before/after pairs don't read in Discord's gallery.

Format of `draft.md`:

```markdown
# Novinky na stránke — <mesiac rok>

## Pre účastníkov

#### Poradie
- Poradie sa načíta za tretinu sekundy namiesto 2 sekúnd. {be#663}

#### Zadania
- Tlačidlo **Vytlačiť** vytlačí len zadania série. {fe#946}
  📷 fe-946.png "Vytlačené zadania 1. série"
- Vzorce sú zase na samostatnom riadku. {fe#940}
  📷 fe-940-before → fe-940-after "Vzorec v zadaní úlohy"

## Opravovanie
## Admin
## Pripravujeme
- Backend support for a feature the site doesn't show yet. {be#659}

## Technické
#### Bezpečnosť
#### Aktualizácie
- Next.js 16.0.7 → 16.4.6, React 19.2.1 → 19.3.1. {fe#880}
#### Server a nasadzovanie
#### Vyhľadávače
#### AI asistenti
#### Monitoring chýb
#### Vývoj

## Čoskoro
- … (only while something is merged but not on prod; a proposal for the person running this)

---

Review notes
```

- `####` subheaders are the page or part of the site the change lives on (`references/areas.md`).
- Every bullet ends with its PRs, `{fe#938 be#679}`; `render.py` lists bullets without any, so check those are
  meant.
- Every `📷` line ends with an alt text in quotes: what the picture shows, for people who can't see it.
- Use a **before → after** pair wherever the PR has one; a single picture only when there is no "before".
- Technické is complete and structured too: versions as `old → new`, read at `since` and `prod` of
  `range.json`, never from memory: FE from `package.json`, BE from `Pipfile.lock` (the image runs
  `pipenv sync`; `requirements.txt` can drift) and the Python version from
  `docker/webstrom-backend.dockerfile`.
- Security fixes say plainly what was exposed. If personal data was readable, ask the person whether
  anyone needs telling beyond the notes (GDPR); that decision is theirs, not the notes'.
- Slovak, tykanie, no jargon outside Technické (no "RA", "endpoint", "N+1"). Leave out empty sections.

## 5. Publish: a draft first, the release only on an explicit yes

A draft release is visible only to people with push access, notifies no one and creates no tag, so it is
the place to check the rendering. If one exists for these notes (`gh release list -R
ZdruzenieSTROM/webstrom-frontend`, maybe under an earlier day's tag), update it. Otherwise:

```bash
gh release create release-notes-<yyyy-mm-dd> -R ZdruzenieSTROM/webstrom-frontend --draft \
  --target <FE prod SHA> --title "Novinky — <mesiac rok>" --notes-file .release-notes/<yyyy-mm-dd>/release.md
```

- The tag carries the day of publishing, as there can be more releases in a month; the title names the period
  the notes cover, with the day added when that month already has a release.
- `<FE prod SHA>` and `<BE prod SHA>` are the full `prod` SHAs **from `range.json`**. A deploy between gathering
  and publishing would otherwise put PRs nobody judged behind the tag, and no later run would find them.
- Update a draft's body with `gh release edit <tag> -R ZdruzenieSTROM/webstrom-frontend --notes-file …`. A plain
  `gh api -X PATCH …/releases/<id> -F body=…` resets a draft's pending tag to `untagged-…`.
- The draft's page needs a GitHub login. Open every `<details>` and check that every image's `naturalWidth`
  is > 0.

Publishing notifies people (watchers of the repo's releases, the @handles in the notes) and deleting the
release doesn't take that back. On the yes, publish under today's date and tag the backend:

```bash
gh release edit <draft tag> -R ZdruzenieSTROM/webstrom-frontend --tag release-notes-<yyyy-mm-dd> \
  --target <FE prod SHA> --draft=false
gh api -X POST repos/ZdruzenieSTROM/webstrom-backend/git/refs \
  -f ref=refs/tags/release-notes-<yyyy-mm-dd> -f sha=<BE prod SHA>
```

Check that both tags point at those SHAs (`gh api repos/ZdruzenieSTROM/<repo>/git/refs/tags/<tag> --jq .object.sha`)
and that the public page shows its images logged out. Posting `discord.md` is the person's choice, by hand.

## 6. Update notes already sent

Something still lands after the notes went out, typically a release shortly after a hackathon. Then the
latest release grows rather than a new one appearing. Nothing from the previous run is needed, so anyone can
do it.

1. **Gather** into a new folder with the defaults: the range is what was deployed or merged since the sent notes.
   Judge it as in section 2.
2. **Render the new bullets only:** a `draft.md` with just them and the closing `---`, through `render.py`.
3. **Merge them into the published text** in that folder: `gh release view <tag> -R
   ZdruzenieSTROM/webstrom-frontend --json body -q .body > .release-notes/<yyyy-mm-dd>/release.md`, each bullet in its section and subheader as if it had always been there. A change to
   something already listed edits that bullet. Čoskoro and Pripravujeme items that work now move to their
   section. Put `_Doplnené <d. m. yyyy>_` on the first line, replacing an earlier one. Diff against the published text:
   nothing unrelated may change.
4. **Two Discord texts**, the person chooses:
   - `discord.md`: the full message, updated; ask for the sent text, it exists only in Discord. Keep its
     counts, they are those of the sent notes. Its author can edit it in place.
   - `discord-update.md`: only the new changes ("Doplnenie k novinkám z <d. m.>: …") with the release link,
     for anyone else to post in the thread or as a new message.
5. **On an explicit yes**, `gh release edit <tag> -R ZdruzenieSTROM/webstrom-frontend --notes-file …/release.md`,
   then move both tags in place to the `prod` SHAs from the new `range.json`:

   ```bash
   gh api -X PATCH repos/ZdruzenieSTROM/<repo>/git/refs/tags/<tag> -f sha=<prod SHA> -F force=true
   ```

   The date in the tag stays. Don't delete and recreate a tag, the release hangs on it. Moving needs immutable
   releases off (`gh api repos/ZdruzenieSTROM/webstrom-frontend/immutable-releases`). Not tried yet: whether an
   edit notifies people again, and whether the release page follows the moved tag. Check both the first time
   and correct this line.
