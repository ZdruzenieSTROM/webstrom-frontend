#!/usr/bin/env python3
"""Turn draft.md into the GitHub Release body.

usage: render.py <dir> <images.json>
  <dir>          the run's folder (.release-notes/<yyyy-mm-dd>), with draft.md and prs.json
  <images.json>  {"<name>": "<hosted URL>"}: a PR's own user-attachments URL when the picture came from a
                 PR, otherwise the URL `gh pr edit|comment --attach` returned (AGENTS.md § Screenshots in
                 PRs). A release's own asset URLs don't render while it is a draft, so they can't be checked
                 before publishing. `{}` when there are no pictures.

The notes end at the first `---` line, which must be there: everything after it (the review notes) is
private and left out.

A bullet ends with the PRs behind it, e.g. `{fe#903 fe#919 be#657}`. It becomes links to them and
the @handles of their authors, read from prs.json in the same folder; a PR of an earlier range (the other
half of a feature that ships now) is looked up on GitHub.

A bullet's pictures are one indented line under it, the text in quotes being the alt text:
  📷 a.png "Tlačidlo Vytlačiť na stránke so zadaniami"
  📷 a.png → b.png "Náhľad úlohy v admine"     before / after
Each such line becomes a collapsed <details> block, so the list stays readable as text.

Anything it can't read stops it with the line. On stderr: the pictures used, bullets without PRs, and
pictures with no URL in the map, which render as `MISSING:<name>` so the notes can be reviewed before
anything is uploaded.
"""
import html
import json
import re
import subprocess
import sys
from pathlib import Path

run, urls = Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_text(encoding='utf-8'))
REPO = {'fe': 'webstrom-frontend', 'be': 'webstrom-backend'}
REF = r'(?:fe|be)#\d+'
authors = {(p['repo'], p['number']): p['author'] for p in json.loads((run / 'prs.json').read_text(encoding='utf-8'))}
used, missing, bare = [], [], []


def author_of(repo, number):
    if (repo, number) not in authors:
        found = subprocess.run(
            ['gh', 'pr', 'view', str(number), '-R', f'ZdruzenieSTROM/{repo}', '--json', 'author,state'],
            capture_output=True, text=True)
        if found.returncode:
            sys.exit(f'{repo}#{number} is neither in prs.json nor on GitHub: {found.stderr.strip()}')
        pr = json.loads(found.stdout)
        if pr['state'] != 'MERGED':
            sys.exit(f'{repo}#{number} is {pr["state"]}, not merged')
        authors[repo, number] = pr['author']['login']
    return authors[repo, number]


def refs(match):
    links, people = [], []
    for ref in match.group(1).split():
        side, number = ref.split('#')
        repo = REPO[side]
        label = f'#{number}' if side == 'fe' else f'BE #{number}'
        links.append(f'[{label}](https://github.com/ZdruzenieSTROM/{repo}/pull/{number})')
        author = author_of(repo, int(number))
        # Bots get no mention; a person is credited once per bullet.
        if not author.startswith('app/') and f'@{author}' not in people:
            people.append(f'@{author}')
    return f' <sub>{" · ".join(filter(None, [", ".join(links), " ".join(people)]))}</sub>'


def img(name, width, alt):
    used.append(name)
    if not urls.get(name):
        missing.append(name)
    alt = html.escape(alt).replace('|', '&#124;')
    return f'<img width="{width}" alt="{alt}" src="{urls.get(name) or "MISSING:" + name}" />'


def pictures(line):
    match = re.fullmatch(r'\s+📷 (?!→|->)(\S+)(?: (→) (\S+)|((?: (?!→|->)\S+)*)) "([^"]+)"', line)
    if not match:
        sys.exit(f'unreadable picture line: {line}')
    first, arrow, after, rest, alt = match.groups()
    if arrow:
        body = (f'| Predtým | Teraz |\n  |---|---|\n'
                f'  | {img(first, 360, f"{alt}, predtým")} | {img(after, 360, f"{alt}, teraz")} |')
    else:
        names = [first, *rest.split()]
        body = ' '.join(img(n, 640 if len(names) == 1 else 360, alt) for n in names)
    return f'  <details><summary>📷 Ukáž</summary>\n\n  {body}\n  </details>'


def render(line):
    line = line.rstrip()
    if '📷' in line:
        return pictures(line)
    out, linked = re.subn(rf' *\{{({REF}(?: {REF})*)\}}$', refs, line)
    # What is left in braces and looks like a PR would be published as it is typed. Code is not a reference.
    if re.search(r'\{[^{}]*(?:#|\b(?:fe|be))\s*\d+[^{}]*\}|\{\s*\}', re.sub(r'`[^`]*`', '', out), re.I):
        sys.exit(f'unreadable PR reference: {line}')
    if line.startswith('- ') and not linked:
        bare.append(line)
    return out


notes, *review = re.split(r'^[ \t]*(?:-{3,}|\*{3,}|_{3,})[ \t]*$', (run / 'draft.md').read_text(encoding='utf-8'), maxsplit=1, flags=re.M)
if not review:
    sys.exit('draft.md has no `---` line closing the notes: the review notes below it must not be published')
# The release title already says it; a `# ` heading would repeat it.
notes = re.sub(r'\A# .*\n+', '', notes.strip('\n'))
print('\n'.join(render(line) for line in notes.split('\n')))
for what, names in [('pictures', used), ('MISSING (no hosted URL yet)', missing), ('bullets without a PR', bare)]:
    if names:
        print(f'{what}:', *names, sep='\n  ', file=sys.stderr)
