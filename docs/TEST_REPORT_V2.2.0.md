# Academy Foundation v2.2.0 — partial draft

Base: 918483d193abb6a9bf10fd9b353fb9142734a6c1

Status: INCOMPLETE; do not merge as the finished v2.2.0 release.

## Evidence
- PASS: 16 targeted JavaScript checks in isolated V8 using exact legacy lessons/content retrieved from the pinned commit and new pure foundation code (export declarations removed for evaluation only).
- Existing content and calculation sources, storage writers, CNAME, assets and legacy UI scripts unchanged.
- BLOCKED: local git clone failed (DNS resolution of github.com). Full checkout unavailable.
- NOT RUN: existing Node smoke/academy tests, new Node test file, browser, accessibility, financial regression, PWA and deployment checks.
- NOT RUN: GitHub Actions (usage constraint reported by user). No rerun or protection override.

## Remaining scope
Full schema validation across all content types, robust route/deep lesson links and global navigation, theme system, migration/backup/restore, PWA installation/offline/update, full modularization, accessibility, performance and regression matrix, docs and preview deployment. Read-only progress is not migration. Existing theme remains in place. Strategy lesson references currently point to the legacy curriculum, not individual direct links. No simulated trading or backtest engine is represented as implemented.

## Local verification
From the checkout root with Node 20 or later:
```sh
node tests/smoke.cjs
node tests/academy.cjs
node tests/foundation.mjs
python3 -m http.server 8080
```
Open http://localhost:8080 and check each room and original feature manually; this does not replace browser automation. Run all tests on the actual merge candidate before approval.
