#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILD_ONLY=0
MESSAGE=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --build-only)
      BUILD_ONLY=1
      shift
      ;;
    --message)
      MESSAGE="${2-}"
      shift 2
      ;;
    *)
      MESSAGE="$*"
      break
      ;;
  esac
done

cd "$ROOT_DIR"

# The essay watcher (_scripts/writes_publisher/) runs this from the canonical
# checkout. Bird-universe link checks run from the pre-push hook on the push below.

python3 _scripts/bird-universe/generate_graph.py
python3 _scripts/build_comedy.py
python3 _scripts/build_essays.py
python3 _scripts/build_writes.py
python3 _scripts/build_wrote.py
python3 _scripts/build_browse.py --check
python3 _scripts/build_root.py --check-home
# Metro Match (is/building/metro-match/): offline + deterministic over the
# committed snapshots. The geometry refresh (build_page_geometry.py) hits
# the network and stays a MANUAL step, never part of publish.
python3 _scripts/world_metros/build_metro_cards.py

if [[ "$BUILD_ONLY" -eq 1 ]]; then
  echo "Build complete."
  exit 0
fi

python3 _scripts/check_links.py
python3 _scripts/build_sitemap.py

git add -A

if git diff --cached --quiet; then
  echo "No changes to publish."
  exit 0
fi

if [[ -z "$MESSAGE" ]]; then
  MESSAGE="$(date +%F) update"
fi

BRANCH="$(git rev-parse --abbrev-ref HEAD)"

git commit -m "$MESSAGE"

# The remote collects bot commits between our pushes (the running sync, the root
# rebuild workflow, cartoon releases), so a push here is routinely non-fast-
# forward. Rebase onto them instead of failing. On conflict, abort cleanly and stop:
# the commit is safe locally, and a half-finished rebase is worse than no push.
if ! git pull --rebase origin "$BRANCH"; then
  git rebase --abort 2>/dev/null || true
  echo "publish: could not rebase onto origin/$BRANCH — commit is local, nothing pushed." >&2
  echo "publish: resolve by hand, then: git push origin $BRANCH" >&2
  exit 1
fi

git push origin "$BRANCH"
