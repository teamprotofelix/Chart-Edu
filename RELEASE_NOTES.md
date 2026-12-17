# v2.4.0 — Advanced Chart Observatory (review candidate; not released)
- Independent chart studio: 10 timeframes, six chart types, 20 seeded scenarios, 40 output series (not 40 independent indicator families), 15 drawing types, 40 pattern entries and 22 automatic shape rules.
- Shared analysis cutoff across up to four charts, rule-based structure and support/resistance candidates, four optional projected 3D views, 40 lesson links and 50 numeric chart exercises.
- Mapped local CSV/JSON import, explicit chart settings and hash-bound drawing persistence, PWA cache integration.
- Existing learning keys and Pages domain preserved. Acceptance status and limitations: docs/OBSERVATORY_DRAFT.md.

# v2.3.0 — Expanded Investment Academy (unreleased draft)
180 lessons; 200 glossary terms; six courses; six new experiments; session assessments; paired cases; local storage compatibility maintained by design. Not release-ready pending test and financial/content review; see draft test report.

# CHART ATLAS v2.0 — 변경 내역

## 기존 v1.0 유지
- 43개 기술적 분석 원본 레슨 및 기존 레슨 ID
- 12개 캔들 도감 패턴
- 42개 기존 용어
- 가상 시세 4종, 3·5·9분봉, 기술지표와 과거 시점 실습
- WebP 이미지 4개, 네이비·골드 교육 사이트 시각 디자인
- GitHub Pages 루트 배포와 `CNAME`: `chart-edu.moip.ai.kr`

## 새로 추가됨
- 초급/중급/고급 난이도 필터와 새로운 심화 레슨 37개 → **총 80개**
- ETF·ETN·배당/분배금·배당락·선물/증거금·콜/풋·커버드콜·환헤지·채권 등 교육
- 전문 분석: 일목균형표, 매물대, 호가창, 옵션 그릭스, 기대값, 워크포워드
- 캔들 **75문항 문제은행**: 그림 12, 문맥 판단 48, 수식 계산 15
- 문제 난이도·유형·세션 길이 선택, 오답 다시 풀기, 브라우저 로컬 기록
- 커버드콜 만기손익, ETF 분배락, 가상 선물 손익, 인버스/레버리지 복리 **4개의 실습 계산기**
- 네 개 코스별 12문항 종합 챌린지
- 금융상품 용어 38개 추가 → **총 80개**
- 공식 참고자료 6개 링크, 투자 위험·계산 가정 명시

## 호환성
- 기존 학습 진도 키 `chart-atlas.completed.v1`과 원본 레슨 1~43 ID를 변경하지 않아 학습 완료 기록을 유지하도록 설계했습니다.
- 새로운 캔들 문제은행 기록은 별도 키 `chart-atlas.dojo.v2`에 저장됩니다.
- 외부 API·회원가입·키 입력·자동주문 기능은 없습니다.

## 검증
- `node tests/smoke.cjs`: 기존 지표 계산과 4 시나리오×3분봉
- `node tests/academy.cjs`: 레슨·용어 및 시뮬레이터 공식
- Chromium UI: 320/390/768/1024/1440px 가로 넘침 없음
- 75문항 전수 응답 시뮬레이션 통과
- 정적 파일 참조/민감정보 패턴 검사

실제 GitHub Pages에 배포한 후의 HTTPS·DNS·실기기 검증은 이번 ZIP 제작 검증에 포함되지 않습니다.


## v2.1 — Visual learning upgrade
- Upgraded core WebP hero and lab assets to higher-resolution, high-quality exports for large displays.
- Added per-lesson visual aids in the lesson dialog: chart sketches, indicator diagrams, product structure diagrams, and pattern previews.
- Added quick concept cards under each lesson visual to improve readability for beginners.
- Improved mobile rendering for lesson visuals.


## v2.2.0 — Academy Foundation (draft)
- Eight rooms and lesson links; preserve legacy navigation.
- Light/dark/system themes; preserve dark illustration/chart panels.
- Local progress and validated backup/restore, reset, recent learning.
- Installable PWA shell, offline cache, relative paths.
- Manual CI and local checks. See verification report for unresolved runtime checks.

Observatory draft 2: adds drawing tools with data coordinates and JSON export/import; browser acceptance pending.

## v2.6.0 · Market Replay Arena (Draft)

102개 합성 경로, 10개 분야, 6개 훈련 모드와 자유 실습을 추가했습니다. 15분봉 기준 판단을 기록하고 그때의 작도와 이후 가격을 별도로 확인할 수 있습니다. Strategy Builder 규칙을 시작 시 복사합니다. 기존 학습 백업과 훈련 세션 백업은 별개입니다. [검증 범위](docs/TEST_REPORT_V2.6.0.md)를 확인하세요.

### PR #5 안정화

- 리플레이의 작도를 세션별로 격리했습니다. 되감으면 편집 기록과 가상 거래를 지웁니다.
- 힌트 및 조건 공개 후 중단한 기록을 최초 시험과 분리합니다. 백업으로 가져온 실습은 성적에 포함하지 않습니다.
- 손상된 전략과 판단 이력을 화면 표시 전에 거부합니다. 저장 실패 시 다시 저장하거나 복구용 JSON을 받을 수 있습니다.
- 숏 전략은 관찰 전용으로 표시하고 가상 매수를 제한했습니다.
- 시간봉과 이동평균을 증분 갱신하고 재생 중 초당 실제 진행 봉 수를 표시합니다. 새 오프라인 캐시는 모든 기존 앱 창이 닫힌 뒤 활성화됩니다.
