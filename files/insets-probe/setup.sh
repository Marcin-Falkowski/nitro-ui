set -e
xcodebuild -version | head -2
UDID=$(xcrun simctl list devices available -j | python3 -c '
import json,sys
d=json.load(sys.stdin)["devices"]
def key(k):
    v=k.split("iOS-")[-1].split("-")
    return [int(x) if x.isdigit() else 0 for x in v]
for k in sorted([k for k in d if "iOS" in k], key=key, reverse=True):
    for x in d[k]:
        if x["name"].startswith("iPhone"):
            print(x["udid"]); sys.exit(0)
')
echo "simulator: $UDID"
echo "$UDID" > insets-probe/.udid
xcrun simctl boot "$UDID" || true
xcrun simctl bootstatus "$UDID" -b > /dev/null
