git checkout "$BASE_COMMIT" && bash bench.sh && mv bench-out bench-out-base

git checkout "$HEAD_COMMIT" && bash bench.sh && mv bench-out bench-out-head

python3 - <<'PY'
import json
from pathlib import Path

def load(side):
    out=Path(f'bench-out-{side}/harness')
    vals={
        'label_elapsed':[], 'core_elapsed':[],
        'label_cpu':[], 'core_cpu':[]
    }
    for p in sorted(out.glob('launch-*.json')):
        report=json.loads(p.read_text())
        wins={w['name']:w for w in report['windows']}
        vals['label_elapsed'].append(wins['text-update-label']['elapsedMs'])
        vals['core_elapsed'].append(wins['text-update-core-text']['elapsedMs'])
        vals['label_cpu'].append(wins['text-update-label']['threadCpuMs'])
        vals['core_cpu'].append(wins['text-update-core-text']['threadCpuMs'])
    return vals

def med(xs):
    xs=sorted(xs)
    return xs[len(xs)//2]

for side in ['base','head']:
    v=load(side)
    print(side, v)
    print(f'{side} sample_count=3 per renderer')
    print(f'{side} representative_elapsed_ms label={med(v["label_elapsed"])} core-text={med(v["core_elapsed"])}')
    print(f'{side} representative_thread_cpu_ms label={med(v["label_cpu"])} core-text={med(v["core_cpu"])}')
    print(f'{side} speedup_elapsed_pct={(med(v["label_elapsed"])-med(v["core_elapsed"]))*100.0/med(v["label_elapsed"]):.1f}')
    print(f'{side} speedup_cpu_pct={(med(v["label_cpu"])-med(v["core_cpu"]))*100.0/med(v["label_cpu"]):.1f}')
PY

echo "env: bun $(bun --version); $(python3 --version); $(xcodebuild -version | tr '\n' ' '); macOS $(sw_vers -productVersion)"