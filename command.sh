cd bench-labelbg
UDID=$(xcrun simctl list devices available -j | python3 -I -c "import json,sys;d=json.load(sys.stdin)['devices'];print(next(x['udid'] for k,v in sorted(d.items(),reverse=True) if 'iOS' in k for x in v if x['name'].startswith('iPhone')))")
echo "Simulator: $UDID"
xcrun simctl boot "$UDID" 2>/dev/null || true
ok=0
for scheme in LabelBench-Package LabelBench; do
  if xcodebuild test -scheme "$scheme" -destination "id=$UDID" -derivedDataPath /tmp/labelbench-dd > /tmp/labelbench.log 2>&1; then ok=1; break; fi
  grep -q 'BENCH device' /tmp/labelbench.log && { ok=1; break; }
done
grep -E 'BENCH|error:|Executed|TEST (SUCCEEDED|FAILED)' /tmp/labelbench.log | sed 's/^.*BENCH/BENCH/'
[ $ok = 1 ] || tail -60 /tmp/labelbench.log
echo '--- environment ---'
sw_vers; uname -m; xcodebuild -version; xcrun simctl list devices | grep "$UDID"