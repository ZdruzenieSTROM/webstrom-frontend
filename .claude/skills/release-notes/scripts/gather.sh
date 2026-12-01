#!/usr/bin/env bash
# Collects every PR merged to master in both repos since the previous release notes, with the issues
# each PR closes, the image URLs in its body, and whether it is already on prod.
#
# usage: gather.sh <out-dir> [fe-since-ref] [be-since-ref]
#   since refs default to the latest `release-notes-*` tag in each repo; the first run has none, so pass them.
# writes <out-dir>/prs.json (array, one object per PR) and prints a one-line overview of each gathered PR.
# An existing prs.json is kept and extended (the update flow, SKILL.md section 6), and its PRs not on prod
# yet are checked against prod again.
set -euo pipefail

OUT=${1:?usage: gather.sh <out-dir> [fe-since-ref] [be-since-ref]}
command -v jq >/dev/null || { echo "gather.sh needs jq" >&2; exit 1; }

# The run makes a few hundred API calls; GitHub answers some with a 502/504 or a reset connection.
# On an HTTP error gh prints the response body to stdout, so only a successful attempt's output is passed on.
gh() {
  local i out
  for i in 1 2 3 4; do
    out=$(command gh "$@") && { printf '%s\n' "$out"; return 0; }
    sleep $((i * 5))
  done
  return 1
}
mkdir -p "$OUT"
ORG=ZdruzenieSTROM

latest_tag() { gh api "repos/$ORG/$1/tags" --jq '[.[].name | select(startswith("release-notes-"))] | sort | last // empty'; }

# The last successful prod deploy is what prod runs; deploys are workflow_dispatch on master, so its headSha is it.
prod_sha() {
  gh run list -R "$ORG/$1" --workflow deploy-prod.yml --status success -L 1 --json headSha --jq '.[0].headSha'
}

# Commits are read through the API, not a local checkout, so the script works from any worktree and for
# the backend without a fetch. Without --paginate, compare silently stops at 250 commits.
first_parent_prs() { # repo base head -> "sha<TAB>pr" for each squash-merged PR commit
  gh api --paginate "repos/$ORG/$1/compare/$2...$3?per_page=100" --jq '.commits[] | [.sha, (.commit.message | split("\n")[0])] | @tsv' |
    sed -nE 's/^([0-9a-f]+)\t.*\(#([0-9]+)\)$/\1\t\2/p'
}

on_prod() { # repo sha prodsha -> true if sha is an ancestor of (or equal to) prodsha
  local s
  # Inside $(...) errexit doesn't apply, so a failed call would otherwise read as "not on prod".
  s=$(gh api "repos/$ORG/$1/compare/$2...$3" --jq .status) || return 1
  [[ $s == ahead || $s == identical ]] && echo true || echo false
}

collect() { # repo since
  local repo=$1 since=$2 prod master
  prod=$(prod_sha "$repo")
  master=$(gh api "repos/$ORG/$repo/commits/master" --jq .sha)
  echo "$repo: $since..master (${master:0:7}), prod ${prod:0:7}" >&2
  first_parent_prs "$repo" "$since" "$master" | while IFS=$'\t' read -r sha pr; do
    local issues=() deployed
    deployed=$(on_prod "$repo" "$sha" "$prod")
    gh pr view "$pr" -R "$ORG/$repo" \
      --json number,title,body,author,mergedAt,labels,url,files,closingIssuesReferences |
      jq --arg repo "$repo" --arg sha "$sha" --argjson onProd "$deployed" '{
          repo: $repo, number, title, url, sha: $sha, onProd: $onProd, mergedAt,
          author: .author.login, labels: [.labels[].name], body,
          images: [(.body // "") | scan("https://github\\.com/user-attachments/assets/[0-9a-f-]+|https://[^\\s\")]+\\.(?:png|jpe?g|gif|webp)")],
          files: [.files[] | "\(.path) +\(.additions)/-\(.deletions)"],
          closes: [.closingIssuesReferences[] | {repo: .repository.name, number}]
        }'
  done
}

FE_SINCE=${2:-$(latest_tag webstrom-frontend)}
BE_SINCE=${3:-$(latest_tag webstrom-backend)}
[[ -n $FE_SINCE && -n $BE_SINCE ]] || { echo "no release-notes-* tag yet: pass fe-since-ref and be-since-ref" >&2; exit 1; }

{ collect webstrom-frontend "$FE_SINCE"; collect webstrom-backend "$BE_SINCE"; } | jq -s . > "$OUT/prs.raw.json"

# Attach each closed issue's title, body and comments: the issue is often where the "why" lives.
jq -c '.[]' "$OUT/prs.raw.json" | while read -r p; do
  issues='[]'
  for ref in $(jq -r '.closes[] | "\(.repo)#\(.number)"' <<<"$p"); do
    issues=$(jq --argjson i "$(gh issue view "${ref#*#}" -R "$ORG/${ref%#*}" --json number,title,body,comments \
      --jq '{number, title, body, comments: [.comments[] | "\(.author.login): \(.body)"]}')" '. + [$i]' <<<"$issues")
  done
  jq --argjson i "$issues" '.issues = $i' <<<"$p"
done | jq -s . > "$OUT/prs.new.json"
rm "$OUT/prs.raw.json"

if [[ -f $OUT/prs.json ]]; then
  # PRs gathered now replace their old entries; old entries still off prod get a fresh prod check.
  # Plain variables, not an associative array: macOS ships bash 3.2.
  fe_prod=$(prod_sha webstrom-frontend)
  be_prod=$(prod_sha webstrom-backend)
  jq -s '(.[1] | map({key: "\(.repo)#\(.number)", value: .}) | from_entries) as $new
    | [.[0][] | select("\(.repo)#\(.number)" | in($new) | not)] + .[1]' "$OUT/prs.json" "$OUT/prs.new.json" > "$OUT/prs.merged.json"
  jq -c '.[] | select(.onProd | not) | [.repo, .number, .sha] | @tsv' -r "$OUT/prs.merged.json" | while IFS=$'\t' read -r repo n sha; do
    # Assigned first: inside a printf argument a failed on_prod would not stop the run.
    v=$(on_prod "$repo" "$sha" "$([[ $repo == webstrom-frontend ]] && echo "$fe_prod" || echo "$be_prod")")
    printf '%s\t%s\t%s\n' "$repo" "$n" "$v"
  done | jq -R -s 'split("\n") | map(select(. != "") | split("\t") | {key: "\(.[0])#\(.[1])", value: (.[2] == "true")}) | from_entries' > "$OUT/prs.recheck.json"
  jq --slurpfile r "$OUT/prs.recheck.json" 'map(. as $p | ($r[0]["\($p.repo)#\($p.number)"]) as $v | if $v == null then . else .onProd = $v end)' \
    "$OUT/prs.merged.json" > "$OUT/prs.json"
  rm "$OUT/prs.merged.json" "$OUT/prs.recheck.json"
else
  cp "$OUT/prs.new.json" "$OUT/prs.json"
fi

jq -r '.[] | "\(if .onProd then "PROD  " else "master" end) \(.repo | sub("webstrom-"; "") | .[0:2]) #\(.number) img=\(.images | length) issues=\([.issues[].number] | join(",")) \(.title)"' "$OUT/prs.new.json"
rm "$OUT/prs.new.json"
