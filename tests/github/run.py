"""On GitHub: one share of the tests in one browser, four at a time. python tests/github/run.py <share> <number of shares>
A part with faults runs once more on its own, to tell a real fault from a slow computer. Logs of faults and a few pictures go to out/."""
import concurrent.futures as F, os, pathlib, re, subprocess, sys, time

SHARE, ALL = int(sys.argv[1]), int(sys.argv[2]); NAME = os.environ['ENGINE']; HERE = pathlib.Path(__file__).resolve().parent; OUT = pathlib.Path('out'); OUT.mkdir(exist_ok=True)
parts = (HERE / 'parts.txt').read_text(encoding='utf-8').split('\n')[SHARE::ALL]


def run(part, turn):
    start = time.time()
    try: r = subprocess.run([sys.executable, *f'tests/{part}'.split()], capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=2000); log = r.stdout + r.stderr[-3000:]
    except subprocess.TimeoutExpired as e: log = (e.stdout or b'').decode('utf-8', 'replace') + '\nstopped after 33 minutes'
    n = re.search(r'(?:^|[ ,])(\d+) faults', log.strip().split('\n')[-1]); n = int(n[1]) if n else -1   # -1: it did not get to the end
    if n: (OUT / f'{NAME}-{part.replace(" ", "-").replace(".py", "")}-{turn}.log').write_text(log, encoding='utf-8')
    print(NAME, part, 'run', turn, n, 'faults', round(time.time() - start), 's', flush=True); return n


with F.ThreadPoolExecutor(4) as x: first = list(x.map(lambda p: run(p, 1), [p for p in parts if p]))
lines = []
for part, n in zip([p for p in parts if p], first): lines.append(f'{NAME} {part} | {n}' + (f' | again {run(part, 2)}' if n else ''))
(OUT / f'summary-{NAME}-{SHARE}.txt').write_text('\n'.join(lines) + '\n', encoding='utf-8')
if SHARE == 0: subprocess.run([sys.executable, str(HERE / 'pictures.py')], timeout=300)
bad = [l for l in lines if l.split('again ')[-1] != '0' and 'again' in l]; print('\n'.join(['', 'still with faults:', *bad]) if bad else '\nall clean'); sys.exit(bool(bad))
