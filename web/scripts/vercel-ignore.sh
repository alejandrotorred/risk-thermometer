#!/bin/sh
# Vercel "Ignored Build Step" (web/vercel.json): exit 0 = skip the build, exit 1 = build.
# Skips builds when nothing under web/ changed since the last deployed commit.
#
# Why a script (2026-11-30): Vercel clones only the newest ~10 commits. After 10+ pushes with no
# website change, the last deployed commit is missing from that clone, `git diff` crashed with
# "bad object" (exit 128) and Vercel reported a FAILED deploy on every push. Now: fetch the
# missing commit if possible; if anything is unclear, build (safe, just uses one build).

prev="$VERCEL_GIT_PREVIOUS_SHA"
[ -n "$prev" ] || { echo "No previous deploy: build."; exit 1; }

if ! git cat-file -e "$prev^{commit}" 2>/dev/null; then
  git fetch --quiet --depth=200 origin "$prev" || echo "(fetch of $prev failed, see above)"
fi
if ! git cat-file -e "$prev^{commit}" 2>/dev/null; then
  echo "Last deployed commit $prev not available: build to be safe."
  exit 1
fi

if git diff --quiet "$prev" HEAD -- .; then
  echo "No change under web/ since $prev: skip the build."
  exit 0
fi
echo "web/ changed since $prev: build."
exit 1
