# In the checked-out PR head on macOS runner
# Prepare a sibling checkout of the base revision.
set -euo pipefail
ROOT=$(pwd)
rm -rf _perf_base
mkdir _perf_base
git archive --format=tar base | tar -x -C _perf_base
cp run-pr1214-text-harness.sh "$ROOT/run-pr1214-text-harness.sh"
chmod +x "$ROOT/run-pr1214-text-harness.sh"