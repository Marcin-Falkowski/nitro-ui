export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
mkdir -p "$EVIDENCE_DIR"
export GRADLE_USER_HOME="$PWD/.gradle-test-home"
bash scripts/android/setup-maven-mirror.sh
cd apps/example/android
./gradlew --version > /dev/null