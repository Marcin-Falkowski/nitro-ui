set -euo pipefail
bun install --frozen-lockfile
bash scripts/android/setup-maven-mirror.sh
cd apps/example/android
cat > local.properties <<EOF
sdk.dir=$ANDROID_HOME
EOF