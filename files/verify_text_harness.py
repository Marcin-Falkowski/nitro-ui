import json
import os
import platform
import shutil
import statistics
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path.cwd()
OUT = ROOT / "perf-text-harness-results"
OUT.mkdir(exist_ok=True)


def run(cmd, cwd=None, env=None):
    print("+", " ".join(cmd), flush=True)
    subprocess.run(cmd, cwd=cwd, env=env, check=True)


def capture(cmd, cwd=None, env=None):
    print("+", " ".join(cmd), flush=True)
    return subprocess.check_output(cmd, cwd=cwd, env=env, text=True).strip()


def build_and_measure(side: str):
    src = ROOT / side
    work = Path(tempfile.mkdtemp(prefix=f"nitro-ui-{side}-"))
    checkout = work / "repo"
    shutil.copytree(src, checkout, dirs_exist_ok=True)

    env = os.environ.copy()
    env.setdefault("CI", "1")

    # Install workspace deps and build generated/package artifacts.
    run(["bun", "install", "--frozen-lockfile"], cwd=checkout, env=env)

    # Stage the iOS harness workloads into the example app entrypoint.
    run([sys.executable, "scripts/performance/ios/harness/stage.py", str(checkout)], cwd=checkout, env=env)

    # Build release iOS app for simulator, as in repo CI/workflow.
    build_log = work / "build.log"
    with build_log.open("w") as log:
        print("+ bun run packages/nitro-ui-cli/src/cli.ts ios --root apps/example --release --build-only", flush=True)
        subprocess.run(
            ["bun", "run", "packages/nitro-ui-cli/src/cli.ts", "ios", "--root", "apps/example", "--release", "--build-only"],
            cwd=checkout,
            env=env,
            stdout=log,
            stderr=subprocess.STDOUT,
            check=True,
        )

    app_path = capture([
        "bash", "-lc",
        "find apps/example/.nitro/ios/build -path '*Release-iphonesimulator/*.app' | head -n 1"
    ], cwd=checkout, env=env)
    if not app_path:
        raise RuntimeError(f"No built .app found for {side}")
    app_full = checkout / app_path

    bundle = capture([
        "/usr/libexec/PlistBuddy", "-c", "Print:CFBundleIdentifier", str(app_full / "Info.plist")
    ], cwd=checkout, env=env)

    device = capture([
        "xcrun", "simctl", "create", f"NitroUI Perf {side}", "com.apple.CoreSimulator.SimDeviceType.iPhone-17", "com.apple.CoreSimulator.SimRuntime.iOS-27-0"
    ], cwd=checkout, env=env)
    try:
        run(["xcrun", "simctl", "boot", device], cwd=checkout, env=env)
        run(["xcrun", "simctl", "bootstatus", device, "-b"], cwd=checkout, env=env)
        run(["xcrun", "simctl", "install", device, str(app_full)], cwd=checkout, env=env)
        result_dir = work / "results"
        run([sys.executable, "scripts/performance/ios/harness/run.py", device, bundle, str(result_dir)], cwd=checkout, env=env)
        launch_reports = []
        for i in range(1, 4):
            with (result_dir / f"launch-{i}.json").open() as f:
                launch_reports.append(json.load(f))
        return {
            "side": side,
            "work": str(work),
            "bundle": bundle,
            "app": str(app_full),
            "reports": launch_reports,
        }
    finally:
        subprocess.run(["xcrun", "simctl", "delete", device], check=False)


def summarize(measurement):
    elapsed = {"text-update-label": [], "text-update-core-text": []}
    cpu = {"text-update-label": [], "text-update-core-text": []}
    framework_ids = set()
    for report in measurement["reports"]:
        framework_ids.add(report["frameworkId"])
        windows = {w["name"]: w for w in report["windows"]}
        for name in elapsed:
            elapsed[name].append(windows[name]["elapsedMs"])
            cpu[name].append(windows[name]["threadCpuMs"])
    return {
        "framework_ids": sorted(framework_ids),
        "elapsed": elapsed,
        "cpu": cpu,
    }


def fmt(xs):
    return f"n={len(xs)} min={min(xs):.1f} median={statistics.median(xs):.1f} max={max(xs):.1f}"


base = build_and_measure("base")
head = build_and_measure("head")
base_s = summarize(base)
head_s = summarize(head)

summary = {
    "base": base_s,
    "head": head_s,
    "environment": {
        "python": sys.version,
        "platform": platform.platform(),
        "mac_ver": platform.mac_ver(),
        "xcode": capture(["xcodebuild", "-version"]),
        "simctl": capture(["xcrun", "simctl", "list", "runtimes"]),
        "bun": capture(["bun", "--version"]),
    },
}

with (OUT / "summary.json").open("w") as f:
    json.dump(summary, f, indent=2)

for side, s in [("base", base_s), ("head", head_s)]:
    print(f"== {side} ==")
    print("framework_ids:", ", ".join(s["framework_ids"]))
    print("elapsed label ms:", fmt(s["elapsed"]["text-update-label"]))
    print("elapsed core-text ms:", fmt(s["elapsed"]["text-update-core-text"]))
    print("cpu label ms:", fmt(s["cpu"]["text-update-label"]))
    print("cpu core-text ms:", fmt(s["cpu"]["text-update-core-text"]))

print("== environment ==")
for k, v in summary["environment"].items():
    print(f"{k}: {v}")
