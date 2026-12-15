# v2.5.0 Investment Strategy Library — partial draft
Base main: cdfb1b123e0eb9bb7af53ab9235a86857995a998. PRs #1–#3 confirmed merged. No production merge or deployment authorized.

## Implementation
- 50 named educational hypotheses across 10 categories; one textual normal and failure hypothesis per strategy, with invalidation and data requirements. These are NOT individually validated successful/failed trades.
- 33 strategy entries linked to existing seeded OHLCV scenarios; remaining 17 show conceptual data-to-hypothesis diagrams. Scenarios are shared, not unique bespoke cases. No claim of 50 unique charts.
- Search by Korean/English text, category and favorites; four-strategy comparison and JSON export; scenario explorer; study and 100 two-choice prompts derived from the catalog (limited question variety).
- 12 candidate rule definitions, some representing related partial conditions, not 12 complete strategies. Safe declarative AST, bounded depth/size and lag, explicit unknown state, cutoff prefix. No backtest or execution.
- Builder supports conditions, groups, reorder buttons, undo/redo, one saved definition, JSON import/export; learning progress, favorites and notes stored separately with validated backup. Existing My Academy links to the separate notebook.
- Existing indicators/observatory reused; service-worker cache list extended. Light/dark responsive CSS. No actual Android, WebGL addition or new artwork.

## Verification
- Repository and merged PR metadata: confirmed via GitHub API.
- Full local clone: BLOCKED (GitHub DNS resolution in local environment).
- Node, Chromium, PWA, screenshots, performance and physical tablet: NOT RUN at time of writing. Existing CI extended with new tests. Check the actual current run, not this document, for results.
- No independent external financial-source audit has been performed; all examples educational.
- No release claim. No production/domain/settings change.

## Mandatory remaining work before merge
At least 30 genuinely distinct full declarative strategies with entry/exit/invalidation/risk; strategy-specific normal/failure charts and verified marker semantics; richer independent questions and feedback; fuller market regime matrix, filters and exports; complete multi-strategy versioned storage and integrated backup; full builder operand editing, drag/touch and accessibility; focus mode; stronger validation and error recovery; source review, UI screenshots, performance, actual test evidence and independent code review. Non-OHLCV strategies require appropriate additional data and cannot be faked. Retain draft until critical gaps are closed.
