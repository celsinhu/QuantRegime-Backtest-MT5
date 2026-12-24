# Contributing

Useful contributions include minimal synthetic examples for another localized tester format, reproducible accounting edge cases, accessibility fixes and platform test results. Describe the observed and expected outcome, local MT5 build, account currency and tick size if relevant. Include only invented identifiers, prices, execution times and fees in fixtures.

Keep the example tester-only and the viewer offline. Do not submit real trading data, credentials, proprietary strategy logic, binaries or third-party libraries. Add a regression test for every bug fix. Edit the files under viewer, rebuild with Python and run the checks in the README before submitting a change. State which tests ran, especially whether MetaEditor was available.

The project accepts contributions under the MIT license.

## Before you push

1. Use a separate checkout away from MetaTrader terminal data. Keep real reports, compiled binaries and additional EA sources outside it.
2. Reproduce the change with `examples/demo.csv` or a minimal invented fixture inside a test. For the cost example, the expected difference is −72.00 with a fee of 6.
3. Rebuild edited assets with `python3 tools/build.py` and `node tools/preview.js`. Stage only the files you intend to publish.
4. Inspect `git diff --cached` and run `python3 tools/check.py`. The file policy checks paths in the Git index. It cannot detect private content pasted into a permitted file. Review the full diff before pushing or opening a public issue.
5. For a new localized report format, add a test for an accepted table and an ambiguous case. For a native validation, include only platform build, pass/fail counts, mode and a reproducible description using invented data.

Português · Antes de publicar, confira cada arquivo e as linhas alteradas. Nunca anexe relatórios de conta, robôs privados ou arquivos de parâmetros. Use apenas dados inventados para reproduzir erros.
