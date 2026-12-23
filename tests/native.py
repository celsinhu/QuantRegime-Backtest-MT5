"""Exercise the unmodified signal/EA control flow under small C++ test doubles.

This is NOT MetaEditor. Only array references, includes, input declarations
and platform directives are adapted. No simulation of order fills or P&L.
"""
import re
import subprocess
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
mql = root/'MQL5'
paths = [mql/'Include/QuantRegime/Signal.mqh', mql/'Include/QuantRegime/TesterExport.mqh',
         mql/'Experts/QuantRegime/QR_Backtest.mq5']
code = '\n'.join(p.read_text(encoding='utf-8-sig') for p in paths)
code = re.sub(r'^(#property|#include|input group).*$', '', code, flags=re.M)
code = re.sub(r'^input ', '', code, flags=re.M)
code = code.replace('MqlRates qr_bars[]','std::vector<MqlRates> qr_bars')
code = code.replace('const MqlRates &bars[]','const std::vector<MqlRates> &bars')
mock = (root/'tests'/'mt5_stub.cpp').read_text(encoding='utf-8')
with tempfile.TemporaryDirectory() as d:
    cpp = Path(d)/'run.cpp'
    cpp.write_text(mock.replace('// INSERT MQL',code),encoding='utf-8')
    binary = Path(d)/'run'
    subprocess.run(['g++','-std=c++17','-Wall','-Wextra','-Werror',str(cpp),'-o',str(binary)],check=True)
    out = subprocess.check_output([str(binary)],text=True)
    check = """
const fs=require('node:fs'), assert=require('node:assert/strict');
const qr=require('./viewer/audit.js'), d=qr.parse(fs.readFileSync(0,'utf8'));
assert.equal(d.trades.length,1);assert.equal(d.trades[0].net,4.5);
assert.equal(d.diff,0);assert.equal(d.dd,5);assert.equal(d.trades[0].reason,'TP');
"""
    subprocess.run(['node','-e',check],cwd=root,input=out,text=True,check=True)
    print('PASS | EA guards, signal, execution checks, CSV writer and JS reader (test doubles)')
