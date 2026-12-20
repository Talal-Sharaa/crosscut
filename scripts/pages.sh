#!/usr/bin/env bash
# Publish a new personal crosscut repository or update a previously published copy.
set -euo pipefail
cd "$(dirname "$0")/.."
mode=${1:-}
case "$mode" in
  --public|--private|--update) ;;
  *) echo 'Usage: bash scripts/pages.sh --public | --private | --update' >&2; exit 2 ;;
esac

export GH_HOST=github.com
account=$(gh api user --jq .login)
repo="$account/crosscut"
remote="https://github.com/$repo.git"
api="repos/$repo"
if [[ "$mode" == --private ]]; then
  plan=$(gh api user --jq '.plan.name // "unknown"')
  [[ $plan == pro ]] || { echo "A personal plan with private Pages could not be verified. No repository created." >&2; exit 1; }
fi
if [[ ! -e .git ]]; then
  [[ "$mode" != --update ]] || { echo 'No repository here.' >&2; exit 1; }
  git init -b main
fi
[[ "$(git branch --show-current)" == main ]] || { echo 'Switch to main before publishing.' >&2; exit 1; }
if [[ "$mode" == --update ]]; then
  [[ "$(git remote get-url origin)" == "$remote" && "$(git remote get-url --push origin)" == "$remote" ]] || { echo "Expected $remote as origin." >&2; exit 1; }
elif git remote get-url origin >/dev/null 2>&1; then
  echo 'Origin already exists. Verify its destination before using --update.' >&2
  exit 1
fi
if ! git rev-parse --verify HEAD >/dev/null 2>&1; then
  git add -- .gitignore README.md catalog docs index.html package.json package-lock.json public scripts src tests tsconfig.json vite.config.js
  git commit -m "Release CROSSCUT watch journal"
fi
[[ -z "$(git status --porcelain)" ]] || { echo 'Commit source changes before publishing.' >&2; exit 1; }
npm ci --ignore-scripts --no-fund --no-audit
npm run build
npm test
[[ -f dist/.nojekyll && -f dist/index.html && -f dist/sw.js ]]
# Limit the GitHub CLI credential helper to GitHub for this invocation.
remote_git() { git -c credential.helper= -c 'credential.https://github.com.helper=!gh auth git-credential' "$@"; }
if [[ "$mode" != --update ]]; then
  gh repo create "$repo" "$mode" --description 'CROSSCUT · A local-first Marvel watch journal'
  git remote add origin "$remote"
fi
remote_git push --set-upstream origin main
# Use an isolated index to keep generated files out of the source tree.
work=$(mktemp -d)
trap 'rm -f "$work/index" "$work/index.lock"; rmdir "$work"' EXIT
parent=()
if [[ -n "$(remote_git ls-remote --heads origin refs/heads/gh-pages)" ]]; then
  remote_git fetch --no-tags origin refs/heads/gh-pages
  last=$(git rev-parse FETCH_HEAD)
  git cat-file -e "$last:.nojekyll"
  if git cat-file -e "$last:CNAME" 2>/dev/null; then
    echo 'Custom Pages domain detected. Leaving the website unchanged.' >&2
    exit 1
  fi
  parent=(-p "$last")
fi
publish_index() {
  GIT_INDEX_FILE="$work/index" git --git-dir="$PWD/.git" --work-tree="$PWD/dist" -C "$PWD/dist" "$@"
}
publish_index read-tree --empty
publish_index add --force --all -- .
tree=$(publish_index write-tree)
if [[ ${#parent[@]} == 0 ]] || [[ "$tree" != "$(git rev-parse "$last^{tree}")" ]]; then
  release=$(git commit-tree "$tree" "${parent[@]}" -m "Publish CROSSCUT $(git rev-parse --short HEAD)")
  remote_git push origin "$release:refs/heads/gh-pages"
fi
if [[ "$(gh api "$api" --jq .has_pages)" != true ]]; then
  gh api "$api/pages" --method POST -f build_type=legacy -f 'source[branch]=gh-pages' -f 'source[path]=/' --silent
fi
gh api "$api/pages" --jq '{url:.html_url, status:.status, source:.source}'
