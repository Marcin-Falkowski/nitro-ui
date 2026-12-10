import json, math, os, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / "scripts/performance/scenarios/report.py"
sys.path.insert(0, str(REPORT.parent))
import report as R

EVID = Path(os.environ.get("EVIDENCE_DIR", "/tmp/evidence"))
EVID.mkdir(parents=True, exist_ok=True)
IS_HEAD = hasattr(R, "REGRESSION_ONLY")
WIDE = {"mountElapsedMs", "updateElapsedMs", "imageCacheRebindElapsedMs", R.IMAGE_CPU,
        *(c + "Cycles" for c in R.CPU_CASES if c != "mmkv")}


def lin(center, half, n=32):
    return [center - half + 2 * half * i / (n - 1) for i in range(n)]


def build(folder, overrides, paint=False, drop=None):
    names = [n for n in R.PRIMARY if n != R.JANK] + (list(R.PAINT) if paint else [])
    blocks = {}
    for n in names:
        if n in overrides:
            blocks[n] = overrides[n]
        elif n in WIDE or n in R.PAINT:
            blocks[n] = lin(0.0, 0.10)
        else:
            blocks[n] = lin(0.0, 0.003)
    rows = []
    for pair in range(1, 65):
        idx = (pair - 1) // 2
        order = ("baseline", "candidate") if pair % 2 else ("candidate", "baseline")
        for pos, arm in enumerate(order, 1):
            m = {}
            for n in names:
                m[n] = 1000.0 if arm == "baseline" else 1000.0 * math.exp(blocks[n][idx])
            m.update({"scrollTotalFrames": 100, "scrollJankyFrames": 5, "scrollDroppedReports": 0, "scrollJankPct": 5.0})
            if drop and drop[1] == pair:
                m.pop(drop[0], None)
            rows.append({"session": "L", "pair": pair, "position": pos, "variant": arm, "metrics": m})
    (folder / "raw.jsonl").write_text("\n".join(json.dumps(r) for r in rows) + "\n")
    (folder / "session.json").write_text(json.dumps({
        "pairs": 64, "adaptive": False, "finished": True, "completedPairs": 64,
        "lease": "L", "first": "baseline", "paintBenchmarks": paint}))


SCENARIOS = [
    # name, overrides, paint, drop, expected head exit, expected named metric
    ("noise", {}, False, None, 0, None),
    ("paint_noise", {}, True, None, 0, None),
    ("bounded_instr_at_limit", {"updateInstructions": lin(0.04, 0.02)}, False, None, 4, "updateInstructions"),
    ("mmkv_cycles_wide", {"mmkvCycles": lin(0.0, 0.10)}, False, None, 4, "mmkvCycles"),
    ("wide_elapsed_regression", {"mountElapsedMs": lin(0.15, 0.10)}, False, None, 2, None),
    ("wide_cycles_regression", {"androidViewLayoutCycles": lin(0.15, 0.10)}, False, None, 2, None),
    ("bounded_regression", {"mountInstructions": lin(0.10, 0.003)}, False, None, 2, None),
    ("missing_counter", {}, False, ("mountCycles", 3), 3, None),
]

failures = 0
print(f"revision={'head' if IS_HEAD else 'base'} primary={len(R.PRIMARY)}")
for name, ov, paint, drop, expected, named in SCENARIOS:
    with tempfile.TemporaryDirectory() as d:
        folder = Path(d)
        build(folder, ov, paint, drop)
        p = subprocess.run([sys.executable, str(REPORT), str(folder), "--markdown", "--require-non-regression"],
                           capture_output=True, text=True)
        (EVID / f"{name}.md").write_text(p.stdout + "\n--stderr--\n" + p.stderr)
        result_line = next((l for l in p.stdout.splitlines() if l.startswith("**Result:**")), "")
        still = next((l for l in p.stdout.splitlines() if l.startswith("Still allows")), "")
        ok = p.returncode == expected and (named is None or (named in still))
        if named is None and expected == 4:
            ok = ok and bool(still)
        status = "PASS" if ok else "FAIL"
        if IS_HEAD and not ok:
            failures += 1
        print(f"{status if IS_HEAD else 'INFO'} {name}: exit={p.returncode} expected_head={expected} {result_line} {still[:160]} {p.stderr.strip()[:200]}")
if IS_HEAD:
    print(f"head failures: {failures}")
    sys.exit(1 if failures else 0)
