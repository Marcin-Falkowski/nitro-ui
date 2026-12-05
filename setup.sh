set -euo pipefail
# Expect base/ and head/ checkouts to be present in the workspace.
python3 --version
bun --version
xcodebuild -version
xcrun simctl list runtimes | grep 'iOS 27'