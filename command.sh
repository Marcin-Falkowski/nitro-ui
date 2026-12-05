set -euo pipefail
# Run separately on base and head checkouts.
./benchmark_text_harness.sh "$(pwd)/bench-out"
# At the end, compare the emitted per-launch windows for text-update-label and text-update-core-text.
# Scope: iOS simulator Release Harness only, matching the in-repo workload and measurement path.