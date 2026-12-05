git submodule update --init --recursive
bun install --frozen-lockfile --ignore-scripts
export GRADLE_USER_HOME="$PWD/.gradle-test"
bash scripts/android/setup-maven-mirror.sh
python3 scripts/performance/prepare.py . baseline --workload scripts/performance/workloads.tsx