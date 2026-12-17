# Architecture
Legacy content and engines remain canonical. Foundation ES modules provide room registry, hash aliases, content adapters, progress and PWA UI. Existing sections remain mounted to preserve legacy state and canvas initialization. No trading or backtest engine is implemented.

## v2.3 draft
`expanded-content.js` loads after legacy content and before app.js. `expanded-math.mjs` provides pure calculations and experiment descriptors; `expanded-ui.mjs` renders course cards, session assessments and experiments with DOM text APIs. The service worker precaches these resources. No server, new storage key or production configuration introduced.

### Replay

`js/replay/arena.mjs`가 라우팅과 보관함을, training이 세션과 시계를, review가 사후 화면을 관리합니다. market → provider → facts → assessment 순으로 판단 데이터를 전달합니다. execution은 DOM과 분리되어 있습니다. chart가 기존 관측소의 집계·지표·작도와 Canvas 투영을 사용합니다. [엔진](REPLAY_ENGINE.md)과 [시점 경계](FUTURE_DATA_ISOLATION.md) 참조.
