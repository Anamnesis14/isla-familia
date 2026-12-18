#!/usr/bin/env bash
# Isla Familia preview-only synchronizer. Run in a Codespaces terminal:
#   bash scripts/preview-sync.sh
# Keep this terminal open while previewing. Ctrl+C stops synchronization.
set -u
BRANCH="preview/fountain-letter-a"
INTERVAL=20
echo "Isla Familia preview sync: checking every ${INTERVAL}s (Ctrl+C to stop)"
while true; do
  CURRENT="$(git branch --show-current 2>/dev/null || true)"
  if [ "$CURRENT" != "$BRANCH" ]; then
    echo "Paused: current branch is '${CURRENT}', expected '${BRANCH}'."
  elif [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    echo "Paused: local tracked changes detected. Commit or stash before syncing."
  elif git fetch -q origin "$BRANCH"; then
    LOCAL="$(git rev-parse HEAD)"
    REMOTE="$(git rev-parse "origin/$BRANCH")"
    if [ "$LOCAL" != "$REMOTE" ]; then
      if git merge-base --is-ancestor HEAD "origin/$BRANCH"; then
        if git merge --ff-only -q "origin/$BRANCH"; then
          echo "Updated preview: $(git rev-parse --short HEAD)"
        else
          echo "Could not fast-forward; no local changes were overwritten."
        fi
      else
        echo "Paused: branch has diverged. Resolve manually."
      fi
    fi
  else
    echo "Network unavailable; will retry."
  fi
  sleep "$INTERVAL"
done
