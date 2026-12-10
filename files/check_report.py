import sys
from pathlib import Path
sys.path.insert(0, str(Path('scripts/performance/scenarios').resolve()))
sys.argv = ['report']
import importlib.util
spec = importlib.util.spec_from_file_location('report', 'scripts/performance/scenarios/report.py')
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
d = m.DIAGNOSTICS
print('diagnostics', len(d), 'unique', len(set(d)))
print('shared', [x for x in d if x.startswith('sharedElementTransition')])
assert len(d) == len(set(d)), 'duplicate diagnostics'
