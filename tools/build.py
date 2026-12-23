"""Rebuild the portable viewer with a fully synthetic example. Standard library only."""
from datetime import datetime, timedelta
from pathlib import Path
import random

ROOT = Path(__file__).resolve().parents[1]


def synthetic():
    """Fixture for the report reader, not an EA performance estimate."""
    rng = random.Random(171)
    rows, pnl = [], 0
    t = datetime(2025, 1, 6)
    fmt = '%Y.%m.%d %H:%M:%S'
    for i in range(120):
        while t.weekday() >= 5:
            t += timedelta(days=1)
        start = t + timedelta(hours=rng.randrange(7, 18), minutes=5*rng.randrange(12))
        end = start + timedelta(minutes=5*rng.randrange(2, 34))
        price = rng.randrange(225000, 231000)
        buy = rng.random() < .54
        chance = .28 if i//20 in (1, 4) else .62
        take = rng.random() < chance
        change = rng.randrange(380, 1350) if take else -rng.randrange(380, 1010)
        exit_price = price + (change if buy else -change)
        side, opposite = ('BUY','SELL') if buy else ('SELL','BUY')
        reason = 'TP' if take else 'SL'
        rows.extend([f'{start:{fmt}};{i+1};DEMO;{side};IN;0.1;{price/100:.2f};0;-0.35;0;0;EA',
                     f'{end:{fmt}};{i+1};DEMO;{opposite};OUT;0.1;{exit_price/100:.2f};{change/10:.2f};-0.35;0;0;{reason}'])
        pnl += change * 10 - 70
        t += timedelta(days=1)
    header = 'time;position;symbol;side;entry;volume;price;profit;commission;swap;fee;reason'
    return '\n'.join([f'QRBT1;USD;10000;{pnl/100:.2f};NA;PERIOD_M5', header, *rows, f'END;{len(rows)}']) + '\n'


def build():
    sample = synthetic()
    (ROOT/'examples'/'demo.csv').write_bytes(sample.encode())
    src = ROOT/'viewer'
    template = (src/'template.html').read_text(encoding='utf-8')
    for label, text in (('AUDIT',(src/'audit.js').read_text(encoding='utf-8')),
                        ('DEMO',sample), ('VIEW',(src/'view.js').read_text(encoding='utf-8'))):
        assert template.count('<!--'+label+'-->') == 1
        template = template.replace('<!--'+label+'-->',text)
    (ROOT/'QuantRegime.html').write_bytes(template.encode())


if __name__ == '__main__':
    build()
