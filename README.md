# QuantRegime Backtest for MT5

**Run a crossover example in the MetaTrader 5 Strategy Tester and audit closed trades offline.** Compare two runs, inspect fees, or use the report reader with an existing MT5 test. No broker login, server or upload is needed to view the data.

**Português** · [Instalação, uso e validação](docs/GUIA-PT.md) · [Formato e limitações](docs/FORMAT.md) · [MIT](LICENSE)

## Try the viewer in one minute

1. Download the repository with **Code → Download ZIP** and extract it.
2. Open **QuantRegime.html** locally in a modern desktop browser. The first screen uses 120 synthetic positions. The fixture should show a net change of +1,344.40 on a starting balance of 10,000. It is a parser test, not strategy performance.
3. **Abrir teste A** loads a single-run CSV or a compatible detailed MT5 tester HTML report. **Comparar com B** overlays a second run. Opening a new A clears B. **Restaurar exemplo** discards both imports.
4. Use the drop-downs for symbol, side and exit month. Switch between closed balance and drawdown. The breakdown and downloadable trade list refer to A. The interface is in Brazilian Portuguese.

The viewer is a single offline file. It requires JavaScript, reads files in memory and has no external libraries, analytics or network calls. Keep real reports private. They can contain identifiers and trading information.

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

From the repository root, using Node.js 20+, Python 3.10+ and g++ with C++17 support, run the following commands. No package installation is required.

```sh
python3 tools/build.py
node --test tests/audit.test.js tests/view.test.js
python3 tests/native.py
```

The first command rebuilds the standalone viewer and synthetic fixture. Node tests exercise parsing, metrics and UI behavior with a small DOM substitute. The Python harness builds a C++ adaptation of the MQL source using platform test doubles. It checks control flow and passes exported rows directly into the JS reader. These checks cannot establish MetaEditor compatibility, broker fills or execution quality.

**Native validation status for 1.0** · Compilation and a real tester run still need confirmation in MT5. Compile the EA and [QR_SelfTest.mq5](MQL5/Scripts/QuantRegime/QR_SelfTest.mq5). Run the script on a chart and check for **11 checks | failures=0** in Experts. Run the EA in the tester, compare net results with the viewer and check warnings. See the [manual checklist](docs/GUIA-PT.md#validação-no-mt5).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). This independent research tool ships only an illustrative strategy and invented data. Historical results do not establish future returns. MetaTrader and MQL5 are trademarks of their respective owner.
