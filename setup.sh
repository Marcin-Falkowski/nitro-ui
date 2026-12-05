set -euo pipefail
cp -R . "$PWD/base_checkout"
cp -R . "$PWD/head_checkout"
# base_checkout should be replaced with the PR base revision before running; head_checkout uses the reviewed head revision already present.
