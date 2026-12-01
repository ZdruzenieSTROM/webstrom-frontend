#!/usr/bin/env python3
"""Turn draft.md into the GitHub Release body.

usage: render.py <dir> <images.json>
  <dir>          the run's folder (.release-notes/<yyyy-mm-dd>), with draft.md and img/
  <images.json>  {"<name>": "<hosted URL>"}: a PR's own user-attachments URL when the picture came from a
                 PR, otherwise the URL `gh pr edit|comment --attach` returned (AGENTS.md § Screenshots in
                 PRs). A release's own asset URLs don't render while it is a draft, so they can't be checked
                 before publishing.

A bullet ends with the PRs behind it, e.g. `{fe#903 fe#919 be#657}`. It becomes links to them and
the @handles of their authors, read from prs.json in the same folder.

In draft.md a bullet's pictures are one indented line under it:
  📷 a.png b.jpg       pictures side by side
  📷 a.png → b.png     before / after
Each such line becomes a collapsed <details> block, so the list stays readable as text.
Everything from the first `---` line on (the review notes) is left out.
Prints the pictures it used, one per line, to stderr. A picture with no URL in the map renders as
`MISSING:<name>` and is listed again on stderr, so the notes can be reviewed before anything is uploaded.
"""
import json
import re
import sys
from pathlib import Path

run, urls = Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_text())
REPO = {'fe': 'webstrom-frontend', 'be': 'webstrom-backend'}
authors = {(p['repo'], p['number']): p['author'] for p in json.loads((run / 'prs.json').read_text())}


def refs(match):
    links, people = [], []
    for ref in match.group(1).split():
        side, number = ref.split('#')
        repo = REPO[side]
        label = f'#{number}' if side == 'fe' else f'BE #{number}'
        links.append(f'[{label}](https://github.com/ZdruzenieSTROM/{repo}/pull/{number})')
        author = authors.get((repo, int(number)))
        if author is None:
            sys.exit(f'{ref} is not in prs.json')
        # Bots get no mention; a person is credited once per bullet.
        if not author.startswith('app/') and f'@{author}' not in people:
            people.append(f'@{author}')
    return f' <sub>{", ".join(links)} · {" ".join(people)}</sub>'

# The release title already says it; a `# ` heading would repeat it.
draft = re.sub(r'\A# .*\n+', '', (run / 'draft.md').read_text().split('\n---\n')[0].rstrip('\n'))
used, missing = [], []


def img(name, width):
    used.append(name)
    if name not in urls:
        missing.append(name)
    return f'<img width="{width}" src="{urls.get(name, "MISSING:" + name)}" />'


def pictures(line):
    spec = line.strip()[1:].strip()
    if '→' in spec:
        before, after = (s.strip() for s in spec.split('→'))
        body = f'| Predtým | Teraz |\n  |---|---|\n  | {img(before, 360)} | {img(after, 360)} |'
    else:
        names = spec.split()
        body = ' '.join(img(n, 640 if len(names) == 1 else 360) for n in names)
    return f'  <details><summary>📷 Ukáž</summary>\n\n  {body}\n  </details>'


out = [pictures(l) if re.match(r'^\s+📷', l) else re.sub(r' *\{([^{}]*#[^{}]*)\}$', refs, l) for l in draft.split('\n')]
print('\n'.join(out))
print('\n'.join(used), file=sys.stderr)
if missing:
    print('MISSING (no hosted URL yet): ' + ' '.join(missing), file=sys.stderr)
