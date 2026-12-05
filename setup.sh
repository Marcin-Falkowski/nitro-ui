git submodule update --init --recursive
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
bun install --frozen-lockfile
sdkmanager 'platforms;android-36' 'system-images;android-36;google_apis;x86_64' 'ndk;29.0.14206865' 'cmake;3.22.1' >"$EVIDENCE_DIR/sdkmanager.log" 2>&1
bash scripts/android/setup-maven-mirror.sh >"$EVIDENCE_DIR/maven-mirror.log" 2>&1
cd apps/example
bun run android --build-only >"$EVIDENCE_DIR/android-build.log" 2>&1
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
echo no | avdmanager create avd -n nitrotest -k 'system-images;android-36;google_apis;x86_64' --device pixel_6 >"$EVIDENCE_DIR/avd-create.log" 2>&1 || true
nohup emulator -avd nitrotest -no-window -no-audio -no-snapshot -gpu swiftshader_indirect -no-boot-anim -memory 4096 -prop qemu.sf.lcd_density=420 >"$EVIDENCE_DIR/emulator.log" 2>&1 &
adb wait-for-device
bootdone=""
for i in $(seq 1 180); do bootdone=$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r'); [ "$bootdone" = "1" ] && break; sleep 2; done
[ "$bootdone" = "1" ]
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0