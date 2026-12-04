#!/usr/bin/env bash
set -euo pipefail
[[ "$PR_NUMBER" =~ ^[1-9][0-9]*$ ]]
[[ "$REVISION" =~ ^[0-9a-f]{40}$ ]]
[[ "$PROFILE" == focus || "$PROFILE" == launch || "$PROFILE" == scenario ]]
git init --quiet source
git -C source remote add origin https://github.com/margelo/nitro-ui.git
git -C source fetch --quiet --depth=1 origin "$REVISION"
git -C source checkout --quiet --detach FETCH_HEAD
actual=$(git -C source rev-parse HEAD)
[[ "$actual" == "$REVISION" ]]
git -C source submodule update --init --recursive --depth=1 --jobs=6
example=source/examples/showcase
if [[ ! -d "$example" ]]; then
  example=source/apps/example
fi
if [[ "$PROFILE" == focus ]]; then
  cp .github/runtime-review/FocusProbe.tsx "$example/src/App.tsx"
elif [[ "$PROFILE" == authored ]]; then
  python3 .github/runtime-review/scenario.py "$example/src/App.tsx"
fi
(cd source && bun install --frozen-lockfile)
if [[ -n "${GITHUB_ENV:-}" ]]; then
  printf 'REVIEW_EXAMPLE_DIR=%s\n' "$example" >> "$GITHUB_ENV"
fi
