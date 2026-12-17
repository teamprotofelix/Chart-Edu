<p align="center"><img src="favicon.svg" width="88" alt="CHART ATLAS icon"></p>

<h1 align="center">CHART ATLAS — Chart-Edu</h1>
<p align="center"><strong>Learn to Read the Market, Not to Predict It.</strong></p>
<p align="center">Financial Literacy · Technical Analysis · Interactive Experiments · Risk Awareness</p>
<p align="center"><a href="https://chart-edu.moip.ai.kr/">Enter the Academy</a> · <a href="#the-learning-experience">Explore the Curriculum</a> · <a href="#financial-product-laboratory">Financial Product Laboratory</a></p>

<p align="center"><img src="assets/observatory-hero.webp" width="850" alt="Conceptual financial chart observatory artwork"></p>

## About CHART ATLAS

**CHART ATLAS** is a browser-based financial education academy designed to help learners understand stock charts, technical indicators, financial products and investment risk through structured lessons, visual explanations and hands-on numerical experiments.

Rather than promising to predict price movements, the academy teaches learners to ask better questions: Is there a trend? What is its direction and strength? Do the indicators agree? Has a pattern been confirmed? What evidence is missing, and under what conditions would an interpretation change?

The current release, **V2.1 — Visual Learning Upgrade**, builds on the V2.0 financial curriculum with higher-resolution artwork, lesson-specific visual explanations, quick concept cards and improved mobile presentation.

**Website:** [chart-edu.moip.ai.kr](https://chart-edu.moip.ai.kr/)  
**Application language:** Korean. This English README introduces the project to international learners and developers; it does not imply that the lessons have been translated.

> [!IMPORTANT]
> This is an educational project, not an investment advisory service. All chart prices and calculator inputs are hypothetical. No live market feeds, recommendations, guaranteed returns, brokerage connections or automated orders are provided. Check applicable laws, taxes, current product disclosures and exchange specifications independently.

## The learning experience

| Learning resource | Current scope |
| --- | --- |
| Structured curriculum | 80 lessons across beginner, intermediate and advanced levels |
| Candlestick field guide | 12 illustrated patterns with context and confirmation |
| Candlestick question bank | 75 exercises, including visual recognition, contextual interpretation and OHLC arithmetic |
| Interactive chart laboratory | Four synthetic market scenarios across 3-, 5- and 9-minute bars |
| Financial product laboratory | Four interactive numerical calculators |
| Comprehensive challenges | Four tracks, each with 12 questions |
| Glossary | 80 searchable financial and technical-analysis terms |
| Visual learning | Lesson-specific chart sketches, indicator diagrams, product diagrams and concept cards |

### Three levels of learning

| Level | Selected topics |
| --- | --- |
| Beginner | OHLC, candle bodies and wicks, volume, basic trends, support and resistance, moving averages, ETF fundamentals |
| Intermediate | Momentum, trend strength, volatility, money flow, multi-timeframe interpretation, NAV, dividends, futures and option basics |
| Advanced | Ichimoku, volume-at-price concepts, order books, option Greeks, expected value, walk-forward evaluation, risk and product-structure limitations |

The curriculum also covers ETFs and ETNs, premiums and discounts to NAV, inverse and leveraged products, currency hedging, bonds, REITs, covered calls and target covered-call structures.

Use category and difficulty filters, search for lessons, open the accompanying illustrations and answer each lesson's comprehension question. The site links terminology to related lessons. Progress is stored locally when browser storage is available.

## Interactive chart laboratory

<p align="center"><img src="assets/observatory-lab.webp" width="850" alt="Conceptual chart analysis laboratory artwork"></p>

The chart laboratory generates deterministic synthetic OHLCV data using a seeded pseudorandom generator. Four market scenarios illustrate rising trends, falling trends, sideways noise and trend reversals.

Select a 3-, 5- or 9-minute interval, toggle overlays, change the oscillator and move the replay slider to examine earlier points in the simulated market. Each synthetic dataset contains two 390-minute sessions. Aggregation respects session boundaries and omits incomplete trailing bars.

The chart uses the Korean-market convention: **red for rising candles and blue for falling candles**. This differs from common green/red conventions used in other markets.

### Implemented technical indicators

| Indicator | Educational purpose |
| --- | --- |
| SMA / EMA | Compare smoothed price levels and trend behavior |
| VWAP | Observe the volume-weighted average price, reset by synthetic session |
| Bollinger Bands | Explore volatility around a moving average |
| Volume | Observe traded-volume patterns in the simulated data |
| RSI | Explore relative momentum and its limitations |
| MACD | Compare moving-average relationships, signal line and histogram |
| Slow Stochastic | Examine the close relative to its recent price range |
| ADX and directional movement | Distinguish trend strength from direction |
| ATR% | Express average true range relative to price |
| CMF | Explore volume-weighted buying/selling pressure proxies |
| OBV | Examine cumulative signed volume |

The implementation is contained in [js/indicators.js](js/indicators.js), including indicator warm-up periods and session-based VWAP. Indicator values are educational calculations rather than validated trading signals.

The purpose of replay is to practice reasoning from information available at a selected point, not to demonstrate historical trading performance. Synthetic data cannot establish that a trading strategy has an edge in real markets.

## Candlestick training

The field guide explains 12 patterns using SVG illustrations, prior-trend context and subsequent confirmation. A familiar shape alone is not sufficient evidence to determine a future price direction.

The 75-question practice bank consists of:

- 12 illustrated pattern-recognition questions.
- 48 questions on context, confirmation and common misconceptions.
- 15 OHLC arithmetic questions.

Learners can select difficulty, question type and a randomized session of 10, 20 or all eligible questions. Review missed questions and revisit the relevant concepts. The separate comprehensive challenge offers beginner, intermediate, advanced and financial-product tracks, each containing 12 questions.

## Financial product laboratory

<p align="center">
  <img src="assets/explore-hero.webp" width="48%" alt="Conceptual financial education artwork">
  <img src="assets/explore-lab.webp" width="48%" alt="Conceptual financial experimentation artwork">
</p>

The academy connects financial-product terminology with four interactive calculators. All calculations are hypothetical and intentionally simplified.

| Experiment | What it demonstrates |
| --- | --- |
| Covered call | Compare stock-only and covered-call profit or loss at option expiration |
| Fund distribution | Compare theoretical ex-distribution NAV, received cash and total value |
| Futures | Calculate hypothetical long/short profit or loss, notional value and initial margin |
| Daily leverage and inverse | Explore compounding and path dependence over two daily returns |

### 1. Covered call payoff

For one share-equivalent fully covered by a short call and held to a single expiration, the simplified profit/loss per share is:

```math
\Pi_{\mathrm{covered}}=S_T-S_0+p-\max(S_T-K,0)
```

Here S₀ is the initial stock price, Sₜ the terminal stock price, p the option premium and K the strike price. The model illustrates capped upside, premium income and retained downside exposure.

It does not model early exercise, interim option prices, taxes, fees, rolling, partial overwrite ratios or currency exposure. Independently adjustable inputs may produce combinations that would not be available in actual option markets. Actual covered-call funds have product-specific mechanics and risks.

### 2. Distributions and NAV

With no other market movement, taxes or costs, a theoretical per-unit distribution D reduces NAV from N to N − D, while the investor receives D in cash. The immediate combined value is unchanged under these assumptions.

The experiment distinguishes distributions from total return. A distribution is not necessarily investment profit, guaranteed income or an increase in wealth. Some distributions may include a return of capital.

### 3. Futures and margin

The calculator uses the following simplified relationships:

- Notional value = entry price × contract multiplier × contract count.
- Initial margin = notional value × assumed margin rate.
- Long P/L = (exit price − entry price) × multiplier × contract count.
- Short P/L = the negative of the corresponding long P/L.

The default multiplier of KRW 10,000 per point and margin rate of 10% are fictional teaching parameters, not actual contract specifications. Losses may exceed initial margin. Real futures contracts involve product-specific terms, margin changes, daily settlement and potential liquidation.

### 4. Daily leveraged and inverse returns

For two daily underlying returns r₁ and r₂ (expressed as decimals), starting value 100 and daily target multiple k:

```math
V_2=100(1+kr_1)(1+kr_2)
```

The calculator compares k = 1, −1 and 2. It illustrates why the compounded return of a daily-reset product is not generally equal to the target multiple of the underlying asset's cumulative return. Actual product expenses, tracking differences, derivative rolls and other effects are excluded.

The four independently testable functions are implemented in [js/finance-formulas.js](js/finance-formulas.js).

## Educational philosophy

CHART ATLAS emphasizes a disciplined interpretation process rather than automatic buy/sell decisions.

```mermaid
flowchart TD
    A[Observe price and volume] --> B[Identify market context]
    B --> C[Compare trend, momentum and volatility]
    C --> D[Check agreement and conflicting signals]
    D --> E[Look for confirmation and counterexamples]
    E --> F{Is the evidence sufficient?}
    F -->|No| G[Defer interpretation]
    F -->|Yes| H[Document a conditional interpretation]
    H --> I[Review assumptions and risk]
    G --> I
```

Patterns and indicators describe aspects of market behavior. They do not guarantee future returns. Multiple indicators may use the same underlying price data and should not automatically be treated as independent evidence.

## Privacy and technical architecture

CHART ATLAS is a static HTML, CSS and JavaScript application. Its lessons, charts, quizzes and financial formulas are bundled locally. No runtime package installation, external CDN, font service, trading API, account or backend is required.

Lesson completion is stored under the established `chart-atlas.completed.v1` browser key. Candlestick practice totals and missed questions use `chart-atlas.dojo.v2`. Practice history can be reset using the application controls. Browser storage is origin- and profile-specific and may be unavailable or cleared.

```text
Chart-Edu/
├── index.html              # Academy navigation and learning sections
├── styles.css              # Core layout and design
├── academy.css             # Product and visual learning interfaces
├── js/
│   ├── lessons.js          # Original 43 lessons, 12 patterns and 42 terms
│   ├── academy-content.js  # 37 additional lessons, 38 terms and references
│   ├── indicators.js       # Synthetic OHLCV and indicator calculations
│   ├── finance-formulas.js # Four educational calculator models
│   ├── app.js              # Lesson, chart and challenge interactions
│   └── academy.js          # Product calculators and candlestick training
├── assets/                 # Four bundled WebP concept illustrations
├── tests/
│   ├── smoke.cjs           # Core data and indicator checks
│   └── academy.cjs         # Curriculum and financial formula checks
├── RELEASE_NOTES.md        # Version history and recorded validation
├── favicon.svg
├── CNAME                   # chart-edu.moip.ai.kr
└── .nojekyll               # Static GitHub Pages publication
```

### Run locally

With Git and Python 3 installed:

```sh
git clone https://github.com/teamprotofelix/Chart-Edu.git
cd Chart-Edu
python -m http.server 8000
```

Open [http://localhost:8000/](http://localhost:8000/). No build step is required. Opening `index.html` directly may also work, subject to browser local-file restrictions. External educational reference links require internet access.

### Deploy with GitHub Pages

Use **Settings → Pages → Deploy from a branch → main → /(root)** for branch-based publishing. Keep the existing `CNAME` and `.nojekyll` files. For a custom domain, configure DNS to the appropriate GitHub Pages host, verify the domain and enable HTTPS when available.

The configured custom domain is `chart-edu.moip.ai.kr`. A repository commit alone does not establish successful DNS, HTTPS or production deployment.

## Testing and validation

With Node.js installed, run from the repository root:

```sh
node tests/smoke.cjs
node tests/academy.cjs
```

The existing tests cover curriculum counts and IDs, question validity, synthetic OHLCV constraints, four scenarios across three timeframes, selected indicator values, calculator examples, local references and the custom domain.

The [release notes](RELEASE_NOTES.md) record historical Chromium UI checks at 320, 390, 768, 1024 and 1440 pixels, and a simulation answering all 75 candlestick questions. These are documented prior results, not a fresh browser test for this README. Actual GitHub Pages hosting, DNS/HTTPS and physical-device behavior require separate validation.

## Educational references

The following resources are linked in the existing curriculum and prior documentation. Consult their original, current versions for jurisdiction-specific details.

- [SEC Investor.gov — Fund Distributions](https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/fund-distributions-investor-bulletin)
- [SEC Investor.gov — Exchange-Traded Funds](https://www.investor.gov/introduction-investing/investing-basics/investment-products/mutual-funds-and-exchange-traded-2)
- [Options Industry Council — Covered Call](https://www.optionseducation.org/strategies/all-strategies/covered-call-buy-write)
- [CME Group — Margin: Know What's Needed](https://www.cmegroup.com/education/courses/introduction-to-futures/margin-know-what-is-needed)
- [KRX KIND — Example ETF Disclosure](https://kind.krx.co.kr/disclosure/etfisudetail.do?method=searchEtfIsuSummary&strIsurCd=28948)
- [SEC Investor.gov — Ex-Dividend Dates](https://www.investor.gov/introduction-investing/investing-basics/glossary/ex-dividend-dates-when-are-you-entitled-stock-and)

US and Korean market rules are not interchangeable. The site does not fix actual tax rates or ex-dividend dates for individual investments. Product-specific disclosures and exchange rules take precedence over simplified illustrations.

## Contributing and responsible use

CHART ATLAS welcomes improvements from financial educators, technical-analysis researchers, developers and learners worldwide. Useful contributions include clearer explanations, independent formula checks, additional counterexamples, accessibility, localization and educational visualizations.

Open a [GitHub issue](https://github.com/teamprotofelix/Chart-Edu/issues) or submit a reviewed pull request. Preserve existing lesson IDs, local progress compatibility, clear labeling of synthetic data and the educational—not execution-oriented—scope of the application.

The four WebP images are conceptual artwork, not actual price charts. External educational resources are linked rather than reproduced. No repository-wide license file was identified in the current root; public repository visibility does not itself grant blanket reuse rights.

---

<p align="center"><strong>Ask not only where the market might go, but what the evidence actually shows.</strong></p>
<p align="center">CHART ATLAS · Financial Education Academy · TeamProtoFelix</p>
<p align="center"><a href="https://chart-edu.moip.ai.kr/">Start learning</a></p>


## Academy Foundation (v2.2.0 development)

Eight education rooms, direct lesson routes, light/dark/system theme, local learning record backup/restore, and PWA shell. The existing release remains v2.1 until approved. Run `node tests/smoke.cjs`, `node tests/academy.cjs`, `node tests/foundation.mjs`, `node tests/release.mjs`, `node tests/pwa.cjs`, `node tests/storage-guard.cjs` from the repository root. See [verification status](docs/TEST_REPORT_V2.2.0.md) before merging.

Optional full browser gate: install Python Playwright and its Chromium browser, serve the checkout using `python3 -m http.server 8080`, then run `python3 tests/browser.py http://127.0.0.1:8080/`. See the verification report before production merge.


## v2.3.0 Expanded Investment Academy — draft candidate
The feature branch adds 100 lessons (180 total), 120 glossary entries (200 total), six course groups, course assessments and six financial experiments. The existing 80-lesson release information above remains the baseline description until verification and release. See [draft test report](docs/TEST_REPORT_V2.3.0.md) for limitations.

## v2.6.0 Market Replay Arena 검토판

홈의 **실전 훈련소** 또는 `#/replay`에서 엽니다. 기존 실험실과 문제은행은 그대로 사용할 수 있습니다. 합성 차트의 시점을 제한해 두 차례 판단을 기록하고 나서 사후 경로를 확인합니다. 저장은 현재 브라우저에 한정됩니다.

- [훈련 방법과 한계](docs/MARKET_REPLAY.md) · [사례 목록](docs/SCENARIO_CATALOG.md)
- [시점 격리](docs/FUTURE_DATA_ISOLATION.md) · [채점](docs/ASSESSMENT_RUBRIC.md) · [교육용 체결](docs/EDUCATIONAL_EXECUTION_MODEL.md)
- [개발 및 검증 기록](docs/TEST_REPORT_V2.6.0.md)

### v2.6.0 안정화 검토

같은 과거를 공유하는 사례까지 힌트·답안 노출을 구분하며, 세션 복원 시 판단·작도·거래·점수를 다시 검증합니다. 숏 가정은 관찰 전용입니다. 파일 처리와 브라우저별 회귀 절차, 전체 계산 대비 증분 성능은 [최종 안정화 보고서](docs/FINAL_STABILIZATION_V2.6.0.md)에 기록했습니다.
