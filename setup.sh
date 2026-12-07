set -euxo pipefail
cd packages/nitro-ui-runtime/android
if [ ! -f ../../../nitro-ui-config/packages.json ]; then
  echo 'Expected prepared Nitro UI Android config at nitro-ui-config/packages.json' >&2
  exit 1
fi
