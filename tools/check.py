"""Check the staged file list and verify builds without rewriting local reports."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = {
    'MQL5/Experts/QuantRegime/QR_Backtest.mq5',
    'MQL5/Scripts/QuantRegime/QR_SelfTest.mq5',
    'MQL5/Include/QuantRegime/Signal.mqh',
    'MQL5/Include/QuantRegime/TesterExport.mqh',
    'QuantRegime.html', 'viewer/template.html', 'examples/demo.csv',
}
RESTRICTED = set("""
.mq4 .mq5 .mqh .mqproj .ex4 .ex5 .dll .exe .set .ini .log .tst .hst .hcc .opt
.htm .html .csv .tsv .xml .xls .xlsx .pdf .db .sqlite .jsonl .bak .pem .key
.zip .rar .7z .tar .gz .p12 .pfx
""".split())


def unexpected(name):
    p = Path(name)
    if p.as_posix() in PUBLIC:
        return False
    if p.suffix.lower() in RESTRICTED or p.name.lower().startswith('.env'):
        return True
    return bool({'private', 'reports', 'local', 'output', 'mql5'} &
                {part.lower() for part in p.parts})


def check_index():
    if not (ROOT/'.git').exists():
        print('Archive checkout. Skipping the Git index check.')
        return
    data = subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT)
    paths = [p.decode('utf-8', 'surrogateescape') for p in data.split(b'\0') if p]
    denied = [p for p in paths if unexpected(p) or (ROOT/p).is_symlink()]
    if denied:
        raise SystemExit('Unexpected tracked file(s). Review git diff --cached --name-only locally.')
    print('PASS | Git index file policy')


def check_build():
    with tempfile.TemporaryDirectory() as temp:
        base = Path(temp)
        for folder in ['docs', 'examples', 'tools', 'viewer']:
            (base/folder).mkdir()
        for path in ['tools/build.py', 'tools/preview.js', 'viewer/audit.js',
                     'viewer/view.js', 'viewer/template.html']:
            shutil.copyfile(ROOT/path, base/path)
        subprocess.run([sys.executable, 'tools/build.py'], cwd=base, check=True)
        subprocess.run(['node', 'tools/preview.js'], cwd=base, check=True)
        for path in ['examples/demo.csv', 'QuantRegime.html', 'docs/comparison.svg']:
            if (base/path).read_bytes() != (ROOT/path).read_bytes():
                raise SystemExit('Stale generated file: '+path+'. See README to rebuild.')
    print('PASS | HTML, chart and synthetic data match a clean build')


if __name__ == '__main__':
    check_index()
    check_build()
    tests = sorted(str(p.relative_to(ROOT)) for p in (ROOT/'tests').glob('*.test.js'))
    subprocess.run(['node', '--test', *tests], cwd=ROOT, check=True)
    subprocess.run([sys.executable, 'tests/native.py'], cwd=ROOT, check=True)
