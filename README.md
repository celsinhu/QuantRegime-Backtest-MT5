# QuantRegime Backtest for MT5

Audit MetaTrader 5 Strategy Tester reports without uploading them. Compare two runs, isolate trading costs, or check net profit from a terminal. The viewer, CLI and tests use the same calculation code.

[Download ZIP](https://github.com/celsinhu/QuantRegime-Backtest-MT5/archive/refs/heads/main.zip) · [Guia em português](docs/GUIA-PT.md) · [CLI and file format](docs/FORMAT.md) · [Changes](CHANGELOG.md) · [MIT](LICENSE)

![Synthetic cost example. Adding 6 USD per closed lot to 12 lots lowers net P&L by 72 USD.](docs/comparison.svg)

## Reproduce the chart in one minute

1. Extract the ZIP and open **QuantRegime.html** locally in a modern browser. The viewer is in Brazilian Portuguese. It starts with 120 invented positions, each 0.1 lot.
2. Click **Simular custos**, keep **6** and select **Criar cenário B**. The model charges an extra USD 6 per closed lot. The fills stay fixed, so the added cost is 120 × 0.1 × 6 = **USD 72**. You should see these results.

| Synthetic example | A · Original | B · Extra cost |
| --- | ---: | ---: |
| Net change (USD) | 1,344.40 | 1,272.40 |
| Costs including both legs (USD) | −84.00 | −156.00 |
| Max closed-balance drawdown (USD) | 759.90 | 772.50 |
| Winning positions | 62 of 120 | 62 of 120 |

3. Choose **Dia da semana** to compare weekdays. Each weekday has 24 positions and a net difference of −14.40. Select **Resumo CSV** for only the group totals. These numbers test the calculation. They do not measure the example EA’s performance.

## Inspect your own runs

- Choose or drop a QRBT1 CSV or [compatible detailed MT5 HTML report](docs/FORMAT.md#mt5-tester-html-compatibility) on **Abrir teste A**. Load another on **Comparar com B**. Importing a fresh A clears B. **Restaurar exemplo** discards both imports.
- Filter both runs by symbol, side and closing month. Compare by exit month, entry weekday or hour, direction, instrument or exit reason. The **B − A** column stays blank in CSV when a group is missing or currencies cannot be verified.
- Switch between closed balance and drawdown. The detailed trade table and **Salvar operações em CSV** refer to A. Unlike the aggregate export, the detailed export includes timestamps, prices and volumes. Treat both as private.
- Review reconciliation warnings before comparing runs. Position-level balance omits intratrade moves. The optional MT5 equity drawdown represents a different measure.

The viewer runs from a single HTML file, with JavaScript enabled. It processes reports in browser memory and has no external scripts, analytics or network calls. No login, build step or edits to a trading robot are needed to view a supported HTML report.

## Run from a terminal

Use Node.js 20 or newer. No package installation or MT5 connection is required.

```sh
node tools/audit.js examples/demo.csv
node tools/audit.js examples/demo.csv --cost 6 --group day --csv
node tools/audit.js examples/demo.csv examples/demo.csv --group month
```

The second example reproduces the weekday comparison. The last one is a control comparing the fixture with itself. Exit status 2 means the reconstructed net differs from the report by more than 0.005. See the [CLI reference](docs/FORMAT.md#command-line).

## Run the MT5 example

1. In Windows MT5 choose **File → Open Data Folder**. Copy the contents of this project's MQL5 folder into the terminal's MQL5 folder, preserving the Experts, Include and Scripts subdirectories.
2. In MetaEditor open **Experts/QuantRegime/QR_Backtest.mq5** and press **F7**. The standard MQL5 Trade library is required.
3. Press **Ctrl+R** in MT5. Select the example EA, one symbol, a timeframe and a historical interval with adequate data. Use a **single local test** with optimizations and forward testing off. Prefer **Every tick based on real ticks** when available.
4. Start the test and find **QuantRegime CSV** in the tester journal. Open that CSV in the viewer. The default output is in the shared terminal data folder under **Files/QuantRegime**. Keep that folder private on multi-user computers.

The EA refuses to initialize on a live or demo chart. Trading calls are confined to the Strategy Tester. The optional self-test script never sends orders. No compiled executables are distributed.

## How the example works

Two simple moving averages use completed bars only. The previous pair of averages is compared to the latest closed pair. A crossing signal is evaluated on the first available tick of the new bar after sufficient history is ready. The sample trades one position at a time. Opposite signals close the existing position before a new entry is considered. Entry restrictions never suppress an opposite-signal close. A spread or stop-distance rejection skips that entry. No martingale or averaging down.

| Input | Default | Meaning |
| --- | --- | --- |
| InpFast / InpSlow | 10 / 30 | SMA periods in bars on the selected timeframe |
| InpSide | QR_BOTH | Both directions, buys only, or sells only |
| InpVolume | 0 | Minimum lot size reported by the instrument, or a valid fixed volume |
| InpSLTicks / InpTPTicks | 250 / 500 | Distances in tradable ticks from the requested price |
| InpMaxSpread | 0 | Maximum entry spread in ticks, 0 disables this gate |
| InpExport / InpRun | true / 1 | Export a CSV after a single test and identify the run |

Use instrument specifications when choosing distances. With a 0.01 tick size, 250 ticks correspond to 2.50 in price. No default is a trading recommendation.

## Reuse the library

- [Signal.mqh](MQL5/Include/QuantRegime/Signal.mqh) provides a pure crossover function, tick rounding and volume validation.
- [TesterExport.mqh](MQL5/Include/QuantRegime/TesterExport.mqh) exports an entire tester run, across symbols. It depends only on built-in MQL5 functions.
- [audit.js](viewer/audit.js) parses the interchange format and supported MT5 HTML tables, matches fills and computes closed-position metrics. See the [data contract](docs/FORMAT.md).

For a separate EA that you maintain locally, you may call the export function from its existing OnTester handler. Retain your existing return value if it is an optimization criterion. Integration is unnecessary for a compatible HTML report.

```mql5
#include <QuantRegime/TesterExport.mqh>

double OnTester()
{
   if(QRSingleTest()) QRExportTest(1);
   return TesterStatistics(STAT_PROFIT);
}
```

## Verification

Run this from the repository root with Node.js 20+, Python 3.10+ and g++ with C++17 support.

```sh
python3 tools/check.py
```

The command checks the Git index when present, reproduces the viewer, data and chart in a temporary directory, runs the Node tests and checks the MQL control flow with C++ test doubles. It requires no package downloads. To intentionally rebuild after editing the source, run `python3 tools/build.py` followed by `node tools/preview.js`. The sample generator overwrites only the generated fixture and viewer. Keep your reports elsewhere.

**MT5 validation status** · Compilation and a real tester run still need confirmation in MT5. Compile the EA and [QR_SelfTest.mq5](MQL5/Scripts/QuantRegime/QR_SelfTest.mq5). Run the script on a chart and check for **11 checks | failures=0** in Experts. Run the EA in the tester, compare net results with the viewer and check warnings. See the [manual checklist](docs/GUIA-PT.md#validação-no-mt5).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for ways to reproduce bugs with invented data. This independent research tool ships only an illustrative strategy and invented data. Historical results do not establish future returns. MetaTrader and MQL5 are trademarks of their respective owner.
