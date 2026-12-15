# Academy Foundation v2.2.0 — verification report

Status: candidate implementation; integrated browser gate BLOCKED. Do not approve the production merge on the basis of these partial results alone.

Main baseline: 918483d193abb6a9bf10fd9b353fb9142734a6c1
Tested implementation: 2e513598f54738d6262fc2dde40472c099f2c099
This reporting commit changes only tests, documentation and the manual CI workflow, not the tested application runtime.

## Actual evidence

| Check | Result | Method |
|---|---|---|
| Existing smoke and academy test assertions | PASS | Exact repository sources in isolated V8; Node fs/vm/assert/path adapters, not native complete checkout |
| Foundation and release test assertions | PASS | Same V8 harness |
| 135 named checks (including above suites, 80 deep-route resolutions, 25 cache paths and legacy storage guards) | PASS | V8; source fetched by pinned commit SHA |
| New release test suite | PASS | Native Node.js v22.16.0, exact storage/foundation/test files verified against Git blob hashes |
| Service worker syntax and modeled lifecycle at root and /Chart-Edu/ | PASS | Native Node with mocked cache/event API using exact Git blob; not real browser offline test |
| Four PNG icons | PASS | Actual Git blobs decoded; PNG signature, dimensions and chunk CRC checked |
| Existing source assets | PASS | Diff confirms original lesson sources, indicators, finance formulas, base CSS, four original WebP and CNAME unchanged |
| Full clone and native complete repository test suite | BLOCKED | git ls-remote: Could not resolve host github.com; archive download unavailable |
| Chromium integration and local HTTP fixture | BLOCKED | Chromium 144.0.7559.96 / Playwright: net::ERR_BLOCKED_BY_ADMINISTRATOR at localhost HTTP fixture |
| GitHub Actions | NOT RUN | User's usage limitation; manual-only workflow, no protection bypass |
| Review deployment | NOT RUN | No verified review infrastructure; not changed |
| Complete browser accessibility/performance and real installed PWA update | NOT RUN | Requires integrated browser access |

Original data counts: 80 lessons, 80 glossary terms, 12 patterns, 75 dojo questions; original 4 market scenarios x 3 timeframes and financial formula assertions passed. These are data and calculation checks, not proof of browser interactions.

Storage regression: corrupted completed/dojo JSON retained on ordinary write, explicit dojo reset works, latest valid completed set merged. Backup validates IDs and version; rollback on simulated quota error passed. No actual multi-tab atomic transaction guarantee; LocalStorage writes remain best effort.

## Reproduce locally

```sh
node tests/smoke.cjs
node tests/academy.cjs
node tests/foundation.mjs
node tests/release.mjs
node tests/pwa.cjs
node tests/storage-guard.cjs
python3 -m http.server 8080
```

In a second terminal (with Python Playwright and Chromium installed):
```sh
python3 tests/browser.py http://127.0.0.1:8080/
```

The optional browser script is newly added, NOT RUN. Manual checks still required: all financial calculators, all challenge tracks, visual contrast, keyboard navigation, real install/update, mobile layout, both root/subpath hosting and backup error UX.

## Scope and decisions

- Eight rooms retain existing sections in the DOM; hash routes scroll to them rather than replacing the chart/learning runtime. New routes and data adapters are additive; complete internal legacy module extraction is not done.
- Light mode deliberately retains dark chart/illustration surfaces to preserve existing visual encodings. Integrated contrast/layout not established.
- Content field registry, OHLCV validator and existing lesson adapter are foundation interfaces; future content types and full schema validation are not complete.
- PWA shell and install UI implemented, but actual installation, offline education and update behavior not yet established in a browser.
- No automatic trading, backtest engine or future-room functionality falsely presented as implemented.
- No operational main merge, production deployment, Pages/DNS changes or branch protection changes performed.

Merge decision: HOLD pending real integrated browser gate and remaining scope review. GitHub Actions quota itself is not a blocker under Local-First Verification.

## Public repository CI re-enabled (2026-12-15)
GitHub API confirms public visibility. The previous missing run was caused by the workflow_dispatch-only trigger, not an observed billing rejection. Standard ubuntu-latest runners will run Node regressions and the Chromium integration gate on PR events; no artifact or cache upload is configured. The earlier local-environment limitations remain historical evidence. See the PR Checks tab for actual results; do not treat a queued run as passing.

## CI compatibility correction (2026-12-15)
Run 49496335693: Node regression 6/6 PASS. Chromium setup FAILED before tests because ubuntu-latest resolved to Ubuntu 26.04, unsupported by Playwright 1.58.0. Pin both jobs to Ubuntu 24.04 LTS, preserving all test steps and the pinned Playwright version. Strengthen offline browser gate with an actual offline reload (not hash navigation alone). New PR run results pending; no production approval implied.
