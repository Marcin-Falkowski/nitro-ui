set -e
git submodule update --init --recursive --depth 1 > /tmp/submodules.log 2>&1 || { tail -20 /tmp/submodules.log; exit 1; }
"$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" 'platforms;android-36' 'ndk;29.0.14206865' 'cmake;3.22.1' < /dev/null > /tmp/sdkmanager.log 2>&1 || { tail -20 /tmp/sdkmanager.log; exit 1; }
bun install --frozen-lockfile --ignore-scripts > /tmp/bun-install.log 2>&1 || { tail -30 /tmp/bun-install.log; exit 1; }
bun run prepare-native > /tmp/prepare.log 2>&1 || { tail -30 /tmp/prepare.log; exit 1; }
bash scripts/android/setup-maven-mirror.sh
JAR=android-all-instrumented-14-robolectric-10818077-i7.jar
P=org/robolectric/android-all-instrumented/14-robolectric-10818077-i7/$JAR
mkdir -p /tmp/robo-sdk
ok=0
for url in "https://maven-central.storage-download.googleapis.com/maven2/$P" "https://repo1.maven.org/maven2/$P" "https://repo.maven.apache.org/maven2/$P"; do
  for i in 1 2 3; do
    if curl -fsSL --retry 3 --retry-delay 10 -o /tmp/robo-sdk/$JAR "$url"; then ok=1; break 2; fi
    sleep 20
  done
done
[ "$ok" = 1 ] || { echo 'robolectric jar download failed'; exit 1; }
ls -la /tmp/robo-sdk
find apps/example/.nitro -maxdepth 3 -name packages.json
echo setup-ok