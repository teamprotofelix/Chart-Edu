# 합성 사례 v1

market.mjs의 catalog에서 id는 0부터 시작합니다. 표시 번호는 id+1입니다. field는 훈련 분야, variant와 regime은 가격·거래량 생성 조건, seed는 관측소 난수 초기값, level은 표시 단계입니다. lesson과 strategy는 기존 등록 자료를 참조합니다. start와 points는 누적 공개 분봉 수이고 window는 확정 15분봉 수 N입니다. twin은 같은 과거에서 갈라지는 사례입니다.

생성 시각은 2024-01-02부터 평일 8일입니다. 7일째 10:30, 12:30 KST에 판단합니다. 각 과제는 시점별 provider 입력과 question, facts.tests의 불리언 또는 null, 공통 평가표, 반대 근거 및 복기값으로 구성합니다. [목록](SCENARIO_CATALOG.md)의 생성 조건은 사후 검토용입니다.
