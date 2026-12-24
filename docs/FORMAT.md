# QRBT1 interchange and calculations

## CSV

UTF-8 with semicolons, LF or CRLF. Decimal points and signed costs. No quoted fields. Dates are the server wall clock and are never converted to local time. The maximum file size in the viewer is 32 MiB.

```text
QRBT1;USD;1000.00;4.50;5.00;PERIOD_M5
time;position;symbol;side;entry;volume;price;profit;commission;swap;fee;reason
2025.02.03 10:15:00;42;TEST;BUY;IN;0.1;100;0;-0.25;0;0;EA
2025.02.03 11:45:00;42;TEST;SELL;OUT;0.1;100.5;5;-0.25;0;0;TP
END;2
```

- First row contains the version, account currency, positive initial deposit, tester net profit, maximum monetary equity drawdown (NA for fixtures without a reference), and timeframe.
- Last row carries the number of exported execution rows. The reader rejects incomplete files. Only BUY and SELL executions are exported, including all symbols in the tester run. The native exporter skips cash-only movements.
- Position is the tester position ID as a decimal string. The exporter uses DEAL_POSITION_ID, not order number. Each row has the direction of the deal. Exits have the opposite side. OUT_BY is normalized to OUT. Single-fill INOUT reversals are rejected. The last exit determines the displayed reason. OTHER includes reasons without an explicit mapping.
- Labels accept up to 64 ASCII letters, digits, periods, underscores, hashes, hyphens and plus signs. Leading plus and minus signs are rejected. Volumes and prices must be positive. Do not concatenate runs.
- Each complete position includes partial entries and exits. Open and close prices are weighted by volume. Profit and costs are the amounts MT5 reports in account currency. Position P&L is booked at final close. Splitting one order into several deals can produce different statistics than a report counting each exit.

## Calculations

- Net = sum of profit, commission, swap and fee on both sides. Spread is implicit in fills. The importer flags discrepancies above 0.005 currency units against the reference net. The threshold is fixed, including for currencies with other decimal conventions.
- Win rate = net-positive positions divided by all closed positions. A flat position breaks a losing streak. No trades gives an undefined rate. Profit factor = sum of winning net results divided by absolute sum of losing net results. Winners without losers yield infinity. An all-flat sample has no defined profit factor.
- The balance curve begins at the initial deposit and adds each completed position. Drawdown is running peak minus closed balance. Relative drawdown divides each drop by its own peak. The largest absolute and percentage drops are separate maxima. The native equity drawdown comes from STAT_EQUITY_DD.
- Filtered runs start at the original deposit. Month uses exit time, weekday and hour use entry time. Chart overlays align by closed-position count. No currency conversion or time-zone shifting is performed.

## MT5 tester HTML compatibility

The optional importer reads text from a complete MT5 Deals table with the usual column order through Price, followed by Order, Commission, optional Fee, Swap, Profit, Balance and optional Comment. It expects an initial balance row, standard English, Portuguese or Japanese headings, timestamps with seconds and IN or OUT entries. It recognizes UTF-8 and BOM-marked UTF-16. Currency is unspecified (u.m.). Only one open position per symbol can be matched safely without a position ID. Partial exits are supported. Overlap, scale-ins, netting reversals, additional cash movements and open positions are rejected. Account statements, XML optimization reports, localized numeric grouping with both a comma and a dot, and arbitrary custom templates are outside this format.

The native CSV is preferred. See the official [deal properties](https://www.mql5.com/en/docs/constants/tradingconstants/dealproperties), [tester statistics](https://www.mql5.com/en/docs/constants/environment_state/statistics) and [file sandbox](https://www.mql5.com/en/docs/files/fileopen).

## Command line

`node tools/audit.js A [B | --cost AMOUNT] [--group MODE] [--csv]`

Use a local file up to 32 MiB for each report. The parser detects QRBT1 or HTML by content. The CLI only reads its inputs. Redirect output to a private path outside the checkout. Use `--` before paths starting with a dash.

| Option | Meaning |
| --- | --- |
| Second file B | Compare A with a second report. Different known currencies fail. HTML has unknown currency, so comparisons involving an independent HTML file omit monetary differences. |
| `--cost 6` | Create a simulated B from A. Cannot be combined with a second file. Positive decimal up to 100,000,000 with up to eight fractional places. Comma or point accepted. |
| `--group month` | Exit month, YYYY-MM |
| `--group day` or `--group hour` | Entry weekday (Sunday 0 to Saturday 6) or server hour (00h to 23h) |
| `--group side`, `symbol` or `reason` | Original side, exact symbol or final exit reason |
| `--csv` | Requires a grouping. Returns only group keys, counts, win rates in percent, net, costs and, with B, net differences. Semicolons and decimal points. |

The default JSON omits file names, execution details and identifiers. It includes account currency if known, initial deposit, counts, win rate, profit factor, net, costs, mean, return, loss streak, balance drawdown, optional MT5 equity drawdown and reconciliation difference. Percentage fields use 0–100 units for a fraction from 0 to 1. Undefined statistics are null. Profit factor without losses and with winners is the string `"Infinity"`. Missing buckets are null in JSON and empty in CSV. A scenario has no independent reference or equity drawdown.

| Exit | Meaning |
| --- | --- |
| 0 | Parsed and reconciled within tolerance. This does not establish comparable conditions. |
| 1 | Invalid options, unreadable input or incompatible data. No report on stdout. |
| 2 | At least one file differs from its reference net by more than 0.005. Review the output and warning on stderr. |

The browser summary adds a UTF-8 BOM for spreadsheets. Both forms of summary may reveal financial results, traded instruments or timing patterns. They are not anonymized reports.

## Additional costs

For each fully closed position, subtract `round8(total entered lots × extra round-trip fee per lot)` once from net P&L and add the corresponding negative adjustment to fees. Existing commissions, swaps and fees remain included. This holds all executions fixed. The calculation does not rerun the EA or change margin, spreads, fill prices or sizing. For an independent B, differences equal B minus A on the union of group keys, with both sides required. Comparisons are descriptive and do not imply a common calendar or matching trade IDs.

The reader rejects prices and lot sizes that cannot be represented at eight decimal places. Each QRBT1 position ID can close only once. Repeated IDs after final close indicate duplicate rows or concatenated runs.
