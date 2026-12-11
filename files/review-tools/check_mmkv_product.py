import json, os, subprocess, sys

mmkv = sys.argv[1]
out = sys.argv[2]
r = subprocess.run(['swift', 'package', '--package-path', mmkv, 'dump-package'], capture_output=True, text=True)
open(os.path.join(out, 'mmkv-dump.json'), 'w').write(r.stdout + r.stderr)
if r.returncode != 0:
    print('HARNESS: dump-package failed', r.stderr[-800:]); sys.exit(2)
pkg = json.loads(r.stdout)
products = {p['name']: p for p in pkg['products']}
print('products:', sorted(products))
targets = {t['name']: t for t in pkg['targets']}
failures = []
name = 'MMKVAppExtension-static'
if name not in products:
    failures.append(f'product {name} missing')
else:
    seen, stack = [], list(products[name]['targets'])
    while stack:
        t = stack.pop()
        if t in seen or t not in targets: continue
        seen.append(t)
        for d in targets[t].get('dependencies', []):
            for k, v in d.items():
                if k == 'byName' or k == 'target':
                    stack.append(v[0])
    print('product closure targets:', seen)
    headers = []
    for t in seen:
        tg = targets[t]
        base = os.path.join(mmkv, tg.get('path') or os.path.join('Sources', t))
        pub = os.path.join(base, tg.get('publicHeadersPath') or 'include')
        print(f'target {t}: path={tg.get("path")} publicHeadersPath={tg.get("publicHeadersPath")}')
        if os.path.isdir(pub):
            for dp, _, fs in os.walk(pub):
                for f in fs:
                    headers.append(os.path.relpath(os.path.join(dp, f), pub))
    print('public headers (first 40):', sorted(headers)[:40])
    for want in ['MMKVAppExtension/MMKV.h', 'MMKVCore/MMKV.h']:
        ok = want in headers
        print(f'CHECK public header {want}: {"PASS" if ok else "FAIL"}')
        if not ok: failures.append(f'header {want} not public in product closure')
print('RESULT:', 'PASS' if not failures else 'FAIL ' + '; '.join(failures))
sys.exit(1 if failures else 0)
