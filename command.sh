set -euo pipefail
export JAVA_HOME=${JAVA_HOME:-/usr/lib/jvm/temurin-17-jdk-amd64}
export ANDROID_HOME=${ANDROID_HOME:-$HOME/android-sdk}
export EVIDENCE_DIR=${EVIDENCE_DIR:-$PWD/evidence}
mkdir -p "$EVIDENCE_DIR"
cd apps/example/android
./gradlew :runtime:testDebugUnitTest --tests com.margelo.nitro.navigation.HybridNavigationTabsInsetsTest --stacktrace >"$EVIDENCE_DIR/gradle-test.log" 2>&1
find .. -path '*test-results/testDebugUnitTest/TEST-com.margelo.nitro.navigation.HybridNavigationTabsInsetsTest.xml' -exec cp {} "$EVIDENCE_DIR/" \; || true
tail -n 60 "$EVIDENCE_DIR/gradle-test.log"