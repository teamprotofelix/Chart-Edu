# CHART ATLAS v2.5.0 — Investment Strategy Library
## Merge candidate review (Draft PR #4)
Base main: cdfb1b123e0eb9bb7af53ab9235a86857995a998. PRs #1–#3 were merged. All changes are on the existing feature/v2.5.0-investment-strategy-library branch. No production merge, deploy, DNS or Pages settings change.

## Scope implemented
- 50 distinct catalog hypotheses, 10 categories, 50 strategy-specific normal/failure descriptions, 150 validated-range lesson references, 200 catalog-derived judgment prompts (four per strategy, not 200 independently authored problem styles).
- 66 deterministic chart presets for 33 entries. Of these, 64 paired cases for 32 rule-supported entries have an independently tested entry-condition marker and opposite direction-adjusted five-bar closing-price observations. These examples were deliberately selected for illustration, not a random performance sample. Entry condition true does not imply risk gate passed, executable trade, realized P/L or profitability. The multi-timeframe entry has illustrative chart observation only.
- 17 extra-data strategies have 34 separate hypothetical numeric case examples. No unsupported fundamental, multi-asset or derivative backtest.
- 32 distinct declarative educational definitions with entry, exit, invalidation and risk expressions (128 phase trees), including a short-side head-and-shoulders example; fixed thresholds are teaching assumptions. Remaining 18 strategies are study-only.
- Reuse v2.4 indicators, 28 educational metric outputs, bounded tree/operand validation, closed-bar observation, explicit unknown state, prior-period/session/swing logic. No dynamic execution of user-provided text. Rule results are prefix invariant; timestamps use bar end where available. Unknown data defers eligibility.
- Interactive paired case replay hides later observations until selected, exact Observatory preset bridge, search/filter, comparison of four strategies, JSON/CSV, scenario matrix, focus/fullscreen, lazy chart previews, and category-specific risk notes and cost/gap experiment.
- Builder supports all four phases, price/volume/indicator/numeric operands, independent lags and between bounds, groups, reorder/duplicate/delete, touch/drag and keyboard-accessible button alternatives, undo/redo and explicit JSON import/export.
- Versioned local records (20 strategies, up to 10 versions each; reject rather than silently discard), stale-write guard, validation, old v1 record migration, notes/favorites/progress/assessment state, integrated optional My Academy backup/restore. Old backups without strategy data preserve existing strategy data; deletion is explicit.
- Existing route, PWA dependencies and cache generation preserved. Actual Android device and performance measurements remain separate acceptance checks.

## Module map and authoring
- js/strategies/catalog.mjs: stable ID, strategy hypothesis, risk/failure, data requirements, references and related lessons; never count parameter-only duplicates.
- js/strategies/metrics.mjs: causal educational patterns and session metrics, confirmed two-bars-each-side swing convention, fixed 9/26/52 Ichimoku. Session-specific examples use synthetic KST 15-minute sessions.
- js/strategies/rules.mjs: allowlisted AST operands (bar, indicator, number); AND/OR/NOT and gt/lt/eq/crossAbove/crossBelow/between; depth <=8, nodes <=64, group <=16, lag <=200, indicator period 2–200. Some indicators use fixed windows. A definition has schemaVersion 1, name, entry, exit, invalidation, risk, frame (15/D), side (long/short). Risk true blocks; unknown defers. Current exits and invalidations are rolling educational observation conditions, not persisted per-trade stop levels.
- js/strategies/cases.mjs: deliberately selected seed/scenario/marker pairs and numeric examples. To add a rule-supported strategy, validate phase trees and both marker outcomes in tests; do not choose cases as evidence of profitability.
- js/strategies/storage.mjs: schema v2 research state, bounded validated local snapshots, optimistic raw-state guard, migration of v1.
- js/strategies/library.mjs and css/strategies.css: UI, chart reveal, rule editor, comparison, research and study.
- Backtest integration (v2.7): keep stable IDs, definition snapshots, closed-bar observation timestamps, data capabilities and side. Separate next-bar execution assumptions and fills from rule observation; no same-close fill claim. A future stateful execution engine must anchor trade-specific stops and exits, model costs and validate out of sample.

## Evidence and verification
Previous draft eea4d610787dc803266482bde482114bf4994c7b: Academy verification run 49538610819, Node and Chromium both succeeded (historical baseline only).
Revised executable code checkpoint c942d9a17ca62c4b99f78dd99146b9b0be6140e0:
- PASS: 1,295 assertions executed in an isolated V8 source-evaluation harness against exact GitHub file contents. ES module imports were manually wired and UTF-8 byte-length was shimmed. This is not a native Node, full repository or browser run.
- PASS: syntax compilation of library, Observatory studio, foundation main and SW; checked all new module paths in SW cache list.
- PASS: 32 definitions and all four phase trees, 66 unique presets, 64 entry/contrasting direction markers, 17 numeric case pairs, data insufficiency, synthetic session reference calculations, prefix invariance, version migration, record restoration, stale-write rejection and optional combined backup tests.
- BLOCKED: full local git clone, DNS could not resolve github.com in container.
- Latest Node regression and Chromium integration: see live Actions for exact final commit. Do not infer pass from previous SHA. Browser tests cover seven widths, phase editor, version restore/clone, invalid imports, case reveal and offline reload, root and subpath.
- Actual physical Android, quantitative loading/performance measurements, screenshot evidence, independent external financial audit: NOT RUN.
- References checked for portfolio allocation (Investor.gov) and covered call/protective put (Options Industry Council); other definitions use internal educational lesson references, not a completed external literature audit.

## Limitations and merge gate
This is a substantially strengthened educational candidate, not a production release. Separate v2.6 replay arena and v2.7 backtesting, real trading and any performance claims are expressly excluded. The market regime matrix is qualitative; some technical patterns are simplified single-side variants and thresholds. No new dedicated 3D relationship universe or WebP artwork; existing Observatory remains available. Deep standalone authoring documents, more varied question types, actual tablet screenshots, and performance measurements remain future refinement. No claim of WCAG conformance. The full original v2.5 specification has not been independently certified. Keep draft until latest CI succeeds and the user accepts documented scope/limitations; no automatic merge.
