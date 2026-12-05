set -euo pipefail
bun install --frozen-lockfile
export CC=clang
export CXX=clang++
bash scripts/android/setup-maven-mirror.sh
cd apps/example
printf '%s
' 'sdk.dir='