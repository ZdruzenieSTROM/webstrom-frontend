#!/usr/bin/env bash
# Collects every PR merged to master in both repos since the previous release notes, with the issues
# each PR closes, the image URLs in its body, and whether it is already on prod.
#
# usage: gather.sh <out-dir> [fe-since-ref] [be-since-ref]
#   since refs default to the latest `release-notes-*` tag, which marks the prod commit the last notes covered.
# writes <out-dir>/prs.json (array, one object per PR) and <out-dir>/range.json (since / prod / master SHA per
# repo, as they were now), and prints one line per PR.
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

latest_tag() {
  gh api "repos/$ORG/$1/git/matching-refs/tags/release-notes-" --jq '[.[].ref | sub("refs/tags/"; "")] | sort | last // empty'
}

# What prod runs is the headSha of the deploy that started last. Re-running an old deploy, the way to roll back,
# keeps its place in the list, so the newest one listed is not it.
prod_sha() {
  local sha
  sha=$(gh run list -R "$ORG/$1" --workflow deploy-prod.yml --status success -L 50 --json headSha,startedAt --jq 'max_by(.startedAt).headSha // empty') || return 1
  [[ -n $sha ]] || { echo "$1: no successful prod deploy found" >&2; return 1; }
  echo "$sha"
}

# Commits are read through the API, not a local checkout, so the script works from any worktree and for
# the backend without a fetch. Without --paginate, compare silently stops at 250 commits.
range_commits() { # repo base head -> "sha<TAB>pr" per commit; pr is "-" for one pushed without a PR
  local commits
  commits=$(gh api --paginate "repos/$ORG/$1/compare/$2...$3?per_page=100" --jq '.commits[] | [.sha, (.commit.message | split("\n")[0])] | @tsv') || return 1
  sed -nE -e 's/^([0-9a-f]+)\t.*\(#([0-9]+)\)$/\1\t\2/p' -e t -e 's/^([0-9a-f]+)\t.*$/\1\t-/p' <<<"$commits"
}

on_prod() { # repo sha prodsha -> true if sha is an ancestor of (or equal to) prodsha
  local s
  # Inside $(...) errexit doesn't apply, so a failed call would otherwise read as "not on prod".
  s=$(gh api "repos/$ORG/$1/compare/$2...$3" --jq .status) || return 1
  [[ $s == ahead || $s == identical ]] && echo true || echo false
}

collect() { # repo since
  local repo=$1 since=$2 since_sha prod master commits sha pr deployed
  since_sha=$(gh api "repos/$ORG/$repo/commits/$since" --jq .sha)
  prod=$(prod_sha "$repo")
  master=$(gh api "repos/$ORG/$repo/commits/master" --jq .sha)
  echo "$repo: $since (${since_sha:0:7})..master (${master:0:7}), prod ${prod:0:7}" >&2
  [[ $(on_prod "$repo" "$since_sha" "$prod") == true ]] ||
    { echo "$repo: prod ${prod:0:7} is behind the start ${since_sha:0:7} (a rollback, or a failed lookup): ask the person" >&2; return 1; }
  jq -n --arg repo "$repo" --arg since "$since_sha" --arg prod "$prod" --arg master "$master" \
    '{($repo): {since: $since, prod: $prod, master: $master}}' > "$TMP/range.$repo.json"
  commits=$(range_commits "$repo" "$since_sha" "$master")
  [[ -n $commits ]] || return 0
  while IFS=$'\t' read -r sha pr; do
    deployed=$(on_prod "$repo" "$sha" "$prod")
    if [[ $pr == - ]]; then
      gh api "repos/$ORG/$repo/commits/$sha" | jq --arg repo "$repo" --argjson onProd "$deployed" '{
          repo: $repo, number: null, title: (.commit.message | split("\n")[0]), url: .html_url, sha, onProd: $onProd,
          mergedAt: .commit.committer.date, author: (.author.login // .commit.author.name), labels: [],
          body: .commit.message, images: [], files: [.files[] | "\(.filename) +\(.additions)/-\(.deletions)"], closes: []
        }'
      continue
    fi
    gh pr view "$pr" -R "$ORG/$repo" \
      --json number,title,body,author,mergedAt,labels,url,files,closingIssuesReferences |
      jq --arg repo "$repo" --arg sha "$sha" --argjson onProd "$deployed" '{
          repo: $repo, number, title, url, sha: $sha, onProd: $onProd, mergedAt,
          author: .author.login, labels: [.labels[].name], body,
          images: [(.body // "") | scan("https://github\\.com/user-attachments/assets/[0-9a-f-]+|https://[^\\s\")]+\\.(?:png|jpe?g|gif|webp)")],
          files: [.files[] | "\(.path) +\(.additions)/-\(.deletions)"],
          closes: [.closingIssuesReferences[] | {repo: .repository.name, number}]
        }'
  done <<<"$commits"
}

FE_SINCE=${2:-$(latest_tag webstrom-frontend)}
BE_SINCE=${3:-$(latest_tag webstrom-backend)}
[[ -n $FE_SINCE && -n $BE_SINCE ]] || { echo "no release-notes-* tag found: pass fe-since-ref and be-since-ref" >&2; exit 1; }
# Both repos are tagged on publish. Different tags mean one was forgotten, and its range would repeat old PRs.
if [[ $# -lt 3 && $FE_SINCE != "$BE_SINCE" ]]; then
  echo "the repos start at different points (FE $FE_SINCE, BE $BE_SINCE): add the missing tag or pass both refs" >&2
  exit 1
fi

# Built aside and moved in at the end: a run that stops halfway must not leave a shorter prs.json to publish from.
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
# One after the other rather than piped together, so a failure in either stops the run.
collect webstrom-frontend "$FE_SINCE" > "$TMP/raw.jsonl"
collect webstrom-backend "$BE_SINCE" >> "$TMP/raw.jsonl"
jq -s add "$TMP/range.webstrom-frontend.json" "$TMP/range.webstrom-backend.json" > "$TMP/range.json"

# Attach each closed issue's title, body and comments: the issue is often where the "why" lives.
jq -c . "$TMP/raw.jsonl" | while read -r p; do
  issues='[]'
  for ref in $(jq -r '.closes[] | "\(.repo)#\(.number)"' <<<"$p"); do
    issues=$(jq --argjson i "$(gh issue view "${ref#*#}" -R "$ORG/${ref%#*}" --json number,title,body,comments \
      --jq '{number, title, body, comments: [.comments[] | "\(.author.login): \(.body)"]}')" '. + [$i]' <<<"$issues")
  done
  jq --argjson i "$issues" '.issues = $i' <<<"$p"
done | jq -s . > "$TMP/prs.json"
mv "$TMP/prs.json" "$TMP/range.json" "$OUT/"

jq -r '.[] | "\(if .onProd then "PROD  " else "master" end) \(if .repo == "webstrom-frontend" then "fe" else "be" end)\(if .number then "#\(.number)" else "@\(.sha[0:7]) NOT A PR" end) img=\(.images | length) issues=\([.issues[].number] | join(",")) \(.title)"' "$OUT/prs.json"
jq -e 'any(.onProd)' "$OUT/prs.json" > /dev/null || echo "nothing new on prod"
jq -r '[.[] | select(.onProd and (.author | startswith("app/") | not))] | "on prod: \(length) changes by \([.[].author] | unique | length) people (bots left out)"' "$OUT/prs.json"
