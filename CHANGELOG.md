# Changes

## 1.1.0 · 2026-12-24

- Compare two runs by month, weekday, hour, direction, symbol and exit reason. Export group totals separately from individual trades.
- Model a per-lot round-trip cost on fixed fills, including scale-ins and partial exits. Check the supplied example against a generated chart.
- Process reports in a terminal with JSON, grouped CSV and a reconciliation exit status. The offline viewer also accepts drag and drop.
- Suppress differences for missing groups or unknown report currencies. Reject repeated closed position IDs, malformed HTML execution dates and quantities that would round to zero.
- Check generated assets and tracked file types locally. Add reproducible tests and contribution templates.
- The sample EA and MQL5 libraries are unchanged. Compilation in MetaEditor and a native tester run remain unverified.

## 1.0.0 · 2026-12-24

Initial tester-only SMA example, QRBT1 deal exporter, offline report reader and synthetic fixtures.
