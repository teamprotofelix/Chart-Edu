# Architecture
Legacy content and engines remain canonical. Foundation ES modules provide room registry, hash aliases, content adapters, progress and PWA UI. Existing sections remain mounted to preserve legacy state and canvas initialization. No trading or backtest engine is implemented.

## v2.3 draft
`expanded-content.js` loads after legacy content and before app.js. `expanded-math.mjs` provides pure calculations and experiment descriptors; `expanded-ui.mjs` renders course cards, session assessments and experiments with DOM text APIs. The service worker precaches these resources. No server, new storage key or production configuration introduced.
