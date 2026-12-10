E=${EVIDENCE_DIR:-/tmp/evidence}; mkdir -p "$E"
ID=$(xcrun simctl list devices available -j | python3 -c "import json,sys; d=json.load(sys.stdin)['devices']; print(next(x['udid'] for k,v in d.items() if 'iOS' in k for x in v if 'iPhone' in x['name']))")
echo "simulator=$ID"
cd Fixture
xcodebuild -list > "$E/schemes.txt" 2>&1; grep -A5 Schemes "$E/schemes.txt"
xcodebuild test -scheme Fitter -destination "id=$ID" -resultBundlePath "$E/result.xcresult" > "$E/xcodebuild.log" 2>&1; rc=$?
grep -E 'FITTER|Test Case .*(passed|failed)|error:|Executed|TEST (SUCCEEDED|FAILED)' "$E/xcodebuild.log" | tail -60
echo "exit=$rc"; exit $rc