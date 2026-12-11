EV=${EVIDENCE_DIR:-/tmp/evidence}; mkdir -p "$EV"
git rev-parse HEAD
python3 -c "import yaml,sys; yaml.safe_load(open('.github/workflows/android-performance.yml')); print('yaml ok')" || true
/tmp/actionlint-bin/actionlint -no-color .github/workflows/android-performance.yml > "$EV/actionlint-android-performance.txt" 2>&1; rc=$?
echo "actionlint exit=$rc"
head -n 60 "$EV/actionlint-android-performance.txt"
/tmp/actionlint-bin/actionlint -no-color > "$EV/actionlint-all.txt" 2>&1; echo "actionlint all workflows exit=$?"
grep -c '^\.github' "$EV/actionlint-all.txt" || true
grep -n 'android-performance' "$EV/actionlint-all.txt" | head -n 30 || true
grep -rn 'CI_S3\|hetzner-cx23\|aws s3' .github scripts --include='*' 2>/dev/null | head -n 20 || true