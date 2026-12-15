# Observatory draft 1

This is an incomplete implementation, not release-ready.

Synthetic calendar: UTC 00:00–06:29, KST 09:00–15:29, weekdays only; no actual market holiday calendar. Imported files require same grid, ISO timestamp with offset, plain CSV or JSON. Source bars are 1 minute. Weekly/monthly completeness is only chronological and cannot verify holiday/session coverage. No live feeds. Renko uses close-only 1-unit brick and one-brick reversal, no intrabar assumptions or volume recovery. Historical volatility is per-bar log-return standard deviation, not annualized. MACD uses fixed 12/26/9; other period limitations shown by indicator name and code. VWAP on aggregated bars is only a typical-price approximation; not session-exact. DI+/DI-, Bollinger and Donchian component series are not distinct indicator families.

Implemented: 10 timeframe options, 6 rendering styles, 20 synthetic scenario choices, 33 indicator series (not 33 distinct families), one chart, basic conditional commentary, local import, PNG export and pointer gestures.

Pending: independent indicator references, full browser and PWA verification, 12 drawing tools, 4-way workspace, 40 pattern guide and 20 detectors, 50 exercises, 30 lesson presets, 3D, workspace persistence, calculation lab, full market-regime and support/resistance rules, robust import wizard, worker/performance and accessibility tests. Do not merge.

Verification: 36 data/transform smoke assertions in JS tool runtime; Node test authored but not run here. Full clone blocked by DNS. CI status pending.

Missing volume: cumulative OBV/AD reset after gaps, CMF requires complete rolling input, session VWAP is unavailable from first missing volume until next session. No future missing-volume state invalidates earlier outputs. Commentary is limited to the displayed end time. Long-term session VWAP is disabled in the studio. CI includes the new Node test.

Draft 2: 15 chart drawing types, point editing, select/lock/hide/clone/delete, undo/redo, SHA-256-bound JSON import/export. No persistent workspace or automatic restore. Time coordinate placement uses nearest visible bar; Renko is disabled. Browser interaction and rendering not verified. Drawing tool target implemented but not acceptance-tested.

Draft 3: added 40 pattern guide entries (22 automatic shape rules), confirmed swing detection, price-zone candidates, 2–4 time-aligned comparison charts, optional Canvas projected 3D price/MA/volatility, 10 preset configurations and indicator input/output lab. Projection is not WebGL; multi-chart synchronization is common cutoff only. Educational patterns are not trading signals. Acceptance tests pending.

Draft 4: 40 output series, including KAMA/MFI/TSI/Keltner/SAR/Supertrend; 40 lesson presets and 50 numeric chart exercises (10 types × 5 scenarios); save/restore chart configuration. Drawings and imported market data still require separate files; no automatic scoring of drawn shapes. Comparison count includes main chart. Browser acceptance still pending.

Draft 5: CSV quoted fields, Korean/English header mapping, strict date checks and explicit import confirmation. Render cache and pointer animation-frame throttling; analysis limited to recent 2,000 aggregated bars and labeled accordingly. No guarantee of holiday validation or non-KST session support.

Draft 6: logarithmic/linear price scale, touch/keyboard crosshair, fullscreen, directly edited drawing coordinates, explicit dataset-hash local drawing persistence, approximate volume-profile projection. Current 3D views use Canvas projection, not WebGL; no claim of actual price-level traded volume.

CI #14/#15: new MFI fixture failed on a floating-point strict equality (99.99999999999999 vs 100); corrected explicit zero-flow boundaries and use absolute 1e-9 comparison. Existing tests before that step passed. Re-run on latest head required.

Draft 8: CI #17 lesson button failed because the regular expression matched a literal backslash; stable lesson ID attribute replaces text parsing, including initial deep links. Independent five-year daily series, conservative weekday completeness for weekly/monthly periods, explicit IndexedDB save/restore/delete of one dataset, time-based crosshair and per-comparison SMA20, and rule-based regime commentary. Weekday calendar is synthetic, not an exchange holiday calendar. Actual holiday weeks with absent weekdays are marked incomplete. New browser tests exercise daily generation and data persistence.

Draft 9: five objective drawing exercises with coordinate tolerances, four structured assessment questions, optional self-assessment text (not automated free-text grading), intermediate SMA/Bollinger/EMA/TR arithmetic in lab and analytical checks for all 40 output series on a monotonic reference fixture. Fixture coverage does not certify all possible market cases or platform conventions.
