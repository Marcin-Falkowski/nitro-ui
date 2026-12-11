#!/bin/sh
# Build the Hermes tools and the static VM library that bench.mjs links against, with the VM settings of
# packages/nitro-ui-runtime (no JIT). Usage: ./build-hermes.sh <build directory>
set -e
source_directory="$(cd "$(dirname "$0")/../../packages/nitro-hermes/hermes" && pwd)"
build_directory="$1"
cmake -S "$source_directory" -B "$build_directory" -G Ninja -DCMAKE_BUILD_TYPE=Release \
  -DHERMES_ENABLE_TEST_SUITE=OFF -DHERMES_ALLOW_BOOST_CONTEXT=0 -DHERMES_ENABLE_DEBUGGER=OFF \
  -DHERMESVM_ALLOW_JIT=0 -DHERMESVM_INTERNAL_JAVASCRIPT_NATIVE=ON -DHERMES_SLOW_DEBUG=OFF \
  -DHERMES_ENABLE_INTL=OFF -DHERMES_APPLE_TARGET_PLATFORM=macosx
ninja -C "$build_directory" hermesc shermes hermesvm_a
