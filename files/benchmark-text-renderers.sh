#!/usr/bin/env bash
set -euo pipefail

ROOT=$(pwd)
export CI=1
export NSUnbufferedIO=YES
export BUN_INSTALL_CACHE_DIR="${BUN_INSTALL_CACHE_DIR:-$ROOT/.bun-cache}"

if ! command -v bun >/dev/null; then
  echo "bun not found" >&2
  exit 1
fi

python3 - <<'PY'
import json, os, statistics, subprocess, sys, tempfile, shutil
from pathlib import Path

root = Path(os.getcwd())
out = root / "perf-results"
out.mkdir(exist_ok=True)

# Use the PR's harness workload and invocation shape.
workloads = ["mount", "update", "text-update-label", "text-update-core-text"]
text_workloads = ["text-update-label", "text-update-core-text"]

# Install deps once for the checked-out revision.
subprocess.run(["bun", "install", "--frozen-lockfile"], check=True)

# Stage harness workloads into the example app.
subprocess.run([sys.executable, "scripts/performance/ios/harness/stage.py", str(root)], check=True)

# Release build like the workflow/claim.
build_log = out / "build.log"
with build_log.open("wb") as log:
    proc = subprocess.run([
        "bun", "run", "packages/nitro-ui-cli/src/cli.ts", "ios",
        "--root", "apps/example", "--release", "--build-only"
    ], stdout=log, stderr=subprocess.STDOUT)
    if proc.returncode != 0:
        print(build_log.read_text(errors="ignore")[-12000:])
        raise SystemExit(proc.returncode)

# Discover built .app and bundle id.
app_paths = list(root.glob("apps/example/build/**/*.app"))
if not app_paths:
    app_paths = list(root.glob("apps/example/.nitro/**/*.app"))
if not app_paths:
    raise RuntimeError("Could not find built .app under apps/example")
app_path = max(app_paths, key=lambda p: len(str(p)))
info_plist = app_path / "Info.plist"
if not info_plist.exists():
    raise RuntimeError(f"Missing Info.plist in {app_path}")
bundle = subprocess.check_output([
    "/usr/libexec/PlistBuddy", "-c", "Print :CFBundleIdentifier", str(info_plist)
], text=True).strip()

runtime = "com.apple.CoreSimulator.SimRuntime.iOS-27-0"
devtype = "com.apple.CoreSimulator.SimDeviceType.iPhone-17"
device = subprocess.check_output(["xcrun", "simctl", "create", "Nitro UI Harness Bench", devtype, runtime], text=True).strip()

try:
    subprocess.run(["xcrun", "simctl", "boot", device], check=True)
    subprocess.run(["xcrun", "simctl", "bootstatus", device, "-b"], check=True)
    subprocess.run(["xcrun", "simctl", "install", device, str(app_path)], check=True)

    launch_dir = out / "launches"
    launch_dir.mkdir(exist_ok=True)
    subprocess.run([sys.executable, "scripts/performance/ios/harness/run.py", device, bundle, str(launch_dir)], check=True)

    samples = {name: [] for name in workloads}
    cpu_samples = {name: [] for name in workloads}
    env = {
        "app": str(app_path),
        "bundle": bundle,
        "device_udid": device,
        "simulator_name": subprocess.check_output(["xcrun", "simctl", "list", "devices", device], text=True).strip(),
        "xcode": subprocess.check_output(["xcodebuild", "-version"], text=True).strip(),
        "mac": subprocess.check_output(["sw_vers"], text=True).strip(),
        "uname": subprocess.check_output(["uname", "-a"], text=True).strip(),
        "bun": subprocess.check_output(["bun", "--version"], text=True).strip(),
    }

    reports = []
    for p in sorted(launch_dir.glob("launch-*.json")):
        report = json.loads(p.read_text())
        reports.append(report)
        for w in report["windows"]:
            samples[w["name"]].append(w["elapsedMs"])
            cpu_samples[w["name"]].append(w["threadCpuMs"])

    def stats(vals):
        return {
            "n": len(vals),
            "min": min(vals),
            "median": statistics.median(vals),
            "max": max(vals),
        }

    summary = {
        "elapsed_ms": {k: stats(v) for k, v in samples.items()},
        "thread_cpu_ms": {k: stats(v) for k, v in cpu_samples.items()},
        "reports": reports,
        "environment": env,
    }
    (out / "summary.json").write_text(json.dumps(summary, indent=2) + "\n")

    print("=== iOS Release Harness text renderer comparison ===")
    for name in text_workloads:
        s = summary["elapsed_ms"][name]
        c = summary["thread_cpu_ms"][name]
        print(f"{name}: samples={s['n']} elapsed_ms min/median/max={s['min']:.3f}/{s['median']:.3f}/{s['max']:.3f} thread_cpu_ms min/median/max={c['min']:.3f}/{c['median']:.3f}/{c['max']:.3f}")

    label_med = summary["elapsed_ms"]["text-update-label"]["median"]
    core_med = summary["elapsed_ms"]["text-update-core-text"]["median"]
    cpu_label_med = summary["thread_cpu_ms"]["text-update-label"]["median"]
    cpu_core_med = summary["thread_cpu_ms"]["text-update-core-text"]["median"]
    print(f"elapsed_speedup_vs_label={(label_med / core_med):.3f}x core_text_time_fraction={(core_med / label_med):.3f}")
    print(f"cpu_speedup_vs_label={(cpu_label_med / cpu_core_med):.3f}x core_text_cpu_fraction={(cpu_core_med / cpu_label_med):.3f}")

    print("=== environment ===")
    for k, v in env.items():
        print(f"{k}: {v}")
finally:
    subprocess.run(["xcrun", "simctl", "delete", device], check=False)
PY