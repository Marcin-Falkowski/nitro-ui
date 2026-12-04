set -euo pipefail
export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-/usr/local/lib/android/sdk}}"
export EVIDENCE_DIR="${EVIDENCE_DIR:-$PWD/evidence}"
cmake_bin="$ANDROID_SDK_ROOT/cmake/3.22.1/bin/cmake"
ndk="$ANDROID_SDK_ROOT/ndk/29.0.14206865"
config_dir="$PWD/apps/example/.nitro/android"
build_dir="$EVIDENCE_DIR/cmake-build"
mkdir -p "$build_dir"
"$cmake_bin" \
  -H"$PWD/packages/nitro-ui-runtime/android" \
  -B"$build_dir" \
  -GNinja \
  -DCMAKE_SYSTEM_NAME=Android \
  -DCMAKE_SYSTEM_VERSION=26 \
  -DANDROID_PLATFORM=android-26 \
  -DANDROID_ABI=arm64-v8a \
  -DCMAKE_ANDROID_ARCH_ABI=arm64-v8a \
  -DANDROID_NDK="$ndk" \
  -DCMAKE_ANDROID_NDK="$ndk" \
  -DCMAKE_TOOLCHAIN_FILE="$ndk/build/cmake/android.toolchain.cmake" \
  -DCMAKE_MAKE_PROGRAM="$ANDROID_SDK_ROOT/cmake/3.22.1/bin/ninja" \
  -DCMAKE_CXX_FLAGS=-std=c++20 \
  -DCMAKE_BUILD_TYPE=Debug \
  -DANDROID_STL=c++_shared \
  -DNITRO_UI_CORE_VERSION=1.0.0-alpha.nightly.137.gd4793c40b8b8 \
  -DNITRO_UI_CONFIG_DIRECTORY="$config_dir" \
  -DNITRO_UI_DEV_TOOLS=ON \
  >"$EVIDENCE_DIR/cmake-configure.log" 2>&1 || status=$?
status=${status:-0}
tail -n 120 "$EVIDENCE_DIR/cmake-configure.log"
exit "$status"