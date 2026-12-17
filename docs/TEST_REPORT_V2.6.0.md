# Market Replay Arena 검증 기록
> 이 문서의 초기 측정은 57d50cf 기준입니다. 후속 수정, 추가 회귀 결과와 현재 제한은 [최종 안정화 보고서](FINAL_STABILIZATION_V2.6.0.md)를 참조하세요.

검토 기준 main `a0d932ef69771418b50de45a2644e59521acc40e`. Linux x86_64, Node 22.14, Python 3.12, Playwright 1.58 Chromium headless shell 1208. 운영 배포 없이 loopback에서 검증했습니다.

| 결과 | 범위 |
|---|---|
| PASS | 기존 Node 15개 스크립트와 신규 replay.mjs 1개. 콘텐츠·계산·상태·PWA·관측소·전략 회귀 포함 |
| PASS | 합성 경로 102개 재생성, 204개 시점, 동일 과거 기준 중복 제거 202개. 10개 시간봉, 30개 추천 전략, 시간 제한, 스윙 확정, 채점, 거래, 저장 충돌 |
| PASS | browser.py, observatory_browser.py, strategies_browser.py 각각 루트와 하위 경로. 개발 중 실행한 기존 회귀이며 최종 커밋은 CI에서 다시 검사 |
| PASS | replay_browser.py 두 경로. 가이드, 진입·청산, 새로고침, 블라인드 3경로 픽셀·텍스트 비교, EMA·RSI, 속도, 오프라인 4분할 터치 작도·채점·복기·일일 재도전·세션 백업 복원·사용자 JSON 복원, 도서관 및 저장 전략 |
| PASS | 320/390/768/1024/1280/1440/1920 CSS px, 라이트·다크·시스템 분산 적용, 가로 넘침과 판단 확정. 터치 에뮬레이션 |
| NOT RUN | 물리 기기, Safari·Firefox, 인쇄물 레이아웃, 모든 도구별 터치 조합, 장기 저장 한도·다중 탭 경합 스트레스, 외부 독립 리뷰 |
| BLOCKED | Actions 관리 권한 API 403. 저장소 공개, 최근 실행과 main 규칙은 확인. PR 검사는 GitHub Checks에서 확인 |

## 재현

저장소 루트에서 아래 명령을 사용합니다. 별도 터미널에서 8080은 저장소, 8081은 Chart-Edu 디렉터리를 포함한 상위 디렉터리를 제공합니다. 하위 경로는 임시 디렉터리의 심볼릭 링크로 구성했습니다.

```sh
for file in tests/*.cjs tests/*.mjs; do node "$file" || exit 1; done
node tests/replay.mjs --bench
python -m http.server 8080 --bind 127.0.0.1
python -m http.server 8081 --bind 127.0.0.1 --directory ../work/preview
for url in http://127.0.0.1:8080/ http://127.0.0.1:8081/Chart-Edu/; do
  for file in tests/*browser.py; do python "$file" "$url" || exit 1; done
done
```

4개 시간봉 집계 + SMA20 전체 재계산 5회 중앙값은 1천 봉 2.28ms, 1만 55.45ms, 5만 340.89ms, 10만 898.90ms였습니다. 브라우저 검사와 병행한 로컬 관측치로 DOM, 그리기와 파일 읽기는 제외합니다. 대용량 10배속 보장이나 FPS 측정은 하지 않았습니다.

## 결함 및 별도 검토

- 초기 검사가 확장 레슨을 로드하지 않아 참조 검증에 실패했습니다. 앱과 동일하게 콘텐츠 3종을 로드했습니다.
- 규칙형 네 사례의 첫 패턴 자료가 부족했습니다. 불리언 강제를 제거하고 자료 부족의 원인과 응답을 확인했습니다.
- 공통 과거의 첫 입력이 모두 같도록 전략을 통일하고 중복 두 건을 제외했습니다.
- 하위 경로에서 해시 전환 전 전략 선택 목록을 읽어 실패했습니다. 표시 대기를 추가했습니다. 병행 실행 중 초기 로드 8초 초과는 기본 대기 30초로 변경한 뒤 재검사했습니다.
- 별도 자체 검토에서 저장 버전·화면 세대·작도 검증, 청산 봉의 사후 고저가 제외, 체크포인트 자동 정지, 완료 레코드 덮어쓰기 방지와 사본 성적 제외를 확인했습니다. 독립된 다른 검토자의 승인은 받지 않았습니다.
- 등급은 생성 조건과 기본 화면의 복잡도 구분입니다. 문항 난이도와 교육 타당성의 전문가 검수, 대규모 자료 재계산 개선, 실제 모바일 접근성은 병합 전 검토 대상입니다. 자동 채점은 공통 질문 규칙과 각 시점 데이터를 결합하며 수작업으로 검수한 독립 문제 202편을 의미하지 않습니다.

## 실제 Chromium 화면

[홈](replay-screens/home.jpg) · [도서관](replay-screens/library.jpg) · [블라인드](replay-screens/blind.jpg) · [작도](replay-screens/drawing.jpg) · [4분할](replay-screens/multi.jpg) · [전략](replay-screens/strategy.jpg) · [체결](replay-screens/execution.jpg) · [마리](replay-screens/coach.jpg) · [복기](replay-screens/review.jpg) · [오늘](replay-screens/daily.jpg) · [성취도](replay-screens/performance.jpg) · [3D](replay-screens/projection.jpg) · [태블릿](replay-screens/768-system.jpg) · [스마트폰](replay-screens/390-dark.jpg) · [라이트](replay-screens/1024-light.jpg) · [다크](replay-screens/1280-dark.jpg)

## PR #5 추가 회귀 · d49e498 이후

| 로컬 결과 | 검사 |
|---|---|
| PASS | 기존 Node 21종과 replay-timeline.mjs. 102개 완료 기록과 100건의 청산, 202개 고유 과제, 미래 작도 격리, 증분 값 대조 포함 |
| PASS | 같은 봉 유지·예약과 다른 봉 수동 예약, 직접 청산, 손절·목표·갭·동시 도달. 이벤트 누락·중복·순서 변경, 미래 체결, 손익·비용·위험·R 변경 거부 |
| PASS | Playwright Chromium, Firefox, WebKit. 매수 확정 → 다음 판단 → 유지 확정 → 예약 → 새로고침과 이어서 하기 → 다음 봉 → 진행 저장 → 새로고침과 이어서 하기 → 전체 공개 → 성취도와 복기 |
| PASS | 새 프로필로 JSON 가져오기, 미열람 블라인드 시작, 사본 복기와 새로고침, 21~23번과 24번 분류 비교, 점수·배지 제외 |

저장소 루트에서 아래 명령으로 추가 검사를 실행합니다. 브라우저 검사는 앞서 설명한 로컬 서버가 필요합니다.

```sh
node tests/replay-timeline.mjs
for engine in chromium firefox webkit; do
  python tests/replay_gate_browser.py http://127.0.0.1:8080/ "$engine"
done
```

이전 소스 d49e498의 js 및 tests/replay-fixture.mjs에 현재 replay-timeline.mjs를 복사해 실행하면 첫 비교가 세 단계에서 실패합니다. [측정과 제한 사항](FINAL_STABILIZATION_V2.6.0.md) 및 [원격 실행](https://github.com/teamprotofelix/Chart-Edu/pull/5/checks)을 함께 확인하세요.
