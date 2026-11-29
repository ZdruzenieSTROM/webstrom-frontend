#!/usr/bin/env bash
# Collects every PR merged to master in both repos since the previous release notes, with the issues
# each PR closes, the image URLs in its body, and whether it is already on prod.
#
# usage: gather.sh <out-dir> [fe-since-ref] [be-since-ref]
#   since refs default to the latest `novinky-*` tag in each repo; the first run has none, so pass them.
# writes <out-dir>/prs.json (array, one object per PR) and prints a one-line-per-PR overview.
set -euo pipefail

OUT=${1:?usage: gather.sh <out-dir> [fe-since-ref] [be-since-ref]}

# The run makes a few hundred API calls; GitHub answers some with a 502/504 or a reset connection.
gh() {
  local i
  for i in 1 2 3 4; do
    command gh "$@" && return 0
    sleep $((i * 5))
  done
  return 1
}
mkdir -p "$OUT"
ORG=ZdruzenieSTROM

latest_tag() { gh api "repos/$ORG/$1/tags" --jq '[.[].name | select(startswith("novinky-"))] | sort | last // empty'; }

# The last successful prod deploy is what prod runs; deploys are workflow_dispatch on master, so its headSha is it.
prod_sha() {
  gh run list -R "$ORG/$1" --workflow deploy-prod.yml --status success -L 1 --json headSha --jq '.[0].headSha'
}

# Commits are read through the API, not a local checkout, so the script works from any worktree and for
# the backend without a fetch. compare returns at most 250 commits, which covers a hackathon.
first_parent_prs() { # repo base head -> "sha<TAB>pr" for each squash-merged PR commit
  gh api "repos/$ORG/$1/compare/$2...$3" --jq '.commits[] | [.sha, (.commit.message | split("\n")[0])] | @tsv' |
    sed -nE 's/^([0-9a-f]+)\t.*\(#([0-9]+)\)$/\1\t\2/p'
}

on_prod() { # repo sha prodsha -> true if sha is an ancestor of (or equal to) prodsha
  local s
  s=$(gh api "repos/$ORG/$1/compare/$2...$3" --jq .status)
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
[[ -n $FE_SINCE && -n $BE_SINCE ]] || { echo "no novinky-* tag yet: pass fe-since-ref and be-since-ref" >&2; exit 1; }

{ collect webstrom-frontend "$FE_SINCE"; collect webstrom-backend "$BE_SINCE"; } | jq -s . > "$OUT/prs.raw.json"

# Attach each closed issue's title, body and comments: the issue is often where the "why" lives.
jq -c '.[]' "$OUT/prs.raw.json" | while read -r p; do
  issues='[]'
  for ref in $(jq -r '.closes[] | "\(.repo)#\(.number)"' <<<"$p"); do
    issues=$(jq --argjson i "$(gh issue view "${ref#*#}" -R "$ORG/${ref%#*}" --json number,title,body,comments \
      --jq '{number, title, body, comments: [.comments[] | "\(.author.login): \(.body)"]}')" '. + [$i]' <<<"$issues")
  done
  jq --argjson i "$issues" '.issues = $i' <<<"$p"
done | jq -s . > "$OUT/prs.json"
rm "$OUT/prs.raw.json"

jq -r '.[] | "\(if .onProd then "PROD  " else "master" end) \(.repo | sub("webstrom-"; "") | .[0:2]) #\(.number) img=\(.images | length) issues=\([.issues[].number] | join(",")) \(.title)"' "$OUT/prs.json"
