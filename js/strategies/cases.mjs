import {observatory as O} from '../observatory/core.mjs';
import {definitions} from './rules.mjs';
// Deliberately selected teaching counterexamples, not random samples or evidence of an edge.
// Both cases satisfy the entry condition at marker; next 5 closes move in opposite directions.
export const caseMarkers={
 "trend.ma-cross": [
  [
   6,
   -680719383,
   90
  ],
  [
   4,
   -976666280,
   100
  ]
 ],
 "trend.ma-stack": [
  [
   0,
   -1679801649,
   49
  ],
  [
   0,
   974634112,
   79
  ]
 ],
 "trend.donchian": [
  [
   8,
   1200692782,
   70
  ],
  [
   10,
   413550577,
   74
  ]
 ],
 "trend.supertrend": [
  [
   0,
   -1125354302,
   18
  ],
  [
   5,
   -472175331,
   122
  ]
 ],
 "trend.ichimoku": [
  [
   0,
   -901378457,
   82
  ],
  [
   4,
   -1787734088,
   79
  ]
 ],
 "breakout.range": [
  [
   8,
   -1412733683,
   25
  ],
  [
   10,
   -184795950,
   52
  ]
 ],
 "breakout.period-high": [
  [
   8,
   1931151870,
   69
  ],
  [
   5,
   -1976538509,
   92
  ]
 ],
 "breakout.volatility": [
  [
   8,
   1779030613,
   45
  ],
  [
   18,
   893289354,
   28
  ]
 ],
 "breakout.volume-break": [
  [
   16,
   -1917910340,
   33
  ],
  [
   8,
   736525421,
   57
  ]
 ],
 "breakout.orb": [
  [
   8,
   -640577873,
   3
  ],
  [
   10,
   -2031691920,
   11
  ]
 ],
 "pullback.ma-pull": [
  [
   12,
   433315046,
   22
  ],
  [
   5,
   -1207321218,
   50
  ]
 ],
 "pullback.channel-pull": [
  [
   12,
   1948364484,
   12
  ],
  [
   5,
   307832949,
   35
  ]
 ],
 "pullback.retest": [
  [
   12,
   -1947997672,
   114
  ],
  [
   12,
   -933988717,
   72
  ]
 ],
 "pullback.fib": [
  [
   6,
   78290646,
   82
  ],
  [
   12,
   -1562345618,
   36
  ]
 ],
 "pullback.higher-low": [
  [
   7,
   -1802850186,
   34
  ],
  [
   12,
   137157899,
   29
  ]
 ],
 "mean.rsi": [
  [
   4,
   831787118,
   110
  ],
  [
   5,
   -905888258,
   64
  ]
 ],
 "mean.bollinger": [
  [
   5,
   -2032840484,
   84
  ],
  [
   5,
   -2032945213,
   67
  ]
 ],
 "mean.deviation": [
  [
   5,
   -1409218167,
   74
  ],
  [
   5,
   -1409113438,
   62
  ]
 ],
 "mean.vwap-mean": [
  [
   4,
   -597289368,
   67
  ],
  [
   4,
   2057146393,
   61
  ]
 ],
 "mean.range-mean": [
  [
   4,
   -407253649,
   43
  ],
  [
   9,
   -1198615376,
   36
  ]
 ],
 "reversal.double": [
  [
   13,
   -529020478,
   99
  ],
  [
   13,
   2125624741,
   60
  ]
 ],
 "reversal.head-shoulders": [
  [
   5,
   539215146,
   42
  ],
  [
   5,
   539319875,
   65
  ]
 ],
 "reversal.divergence": [
  [
   13,
   500555464,
   102
  ],
  [
   5,
   1514354961,
   76
  ]
 ],
 "reversal.structure": [
  [
   13,
   1791254700,
   40
  ],
  [
   13,
   1791359429,
   62
  ]
 ],
 "reversal.candle": [
  [
   13,
   -570785538,
   39
  ],
  [
   13,
   2083754952,
   31
  ]
 ],
 "intraday.gap-follow": [
  [
   18,
   1448499913,
   26
  ],
  [
   18,
   -192031622,
   52
  ]
 ],
 "intraday.gap-fill": [
  [
   19,
   -476710245,
   26
  ],
  [
   19,
   537193981,
   26
  ]
 ],
 "intraday.vwap-reclaim": [
  [
   7,
   1207146445,
   90
  ],
  [
   18,
   -433385090,
   62
  ]
 ],
 "intraday.relative-volume": [
  [
   16,
   336222618,
   79
  ],
  [
   15,
   738421572,
   80
  ]
 ],
 "intraday.intraday-turn": [
  [
   7,
   138294411,
   94
  ],
  [
   17,
   -2128864433,
   97
  ]
 ],
 "swing.near-high": [
  [
   0,
   1431233160,
   62
  ],
  [
   0,
   -209298375,
   58
  ]
 ],
 "swing.contraction": [
  [
   15,
   -281766953,
   187
  ],
  [
   5,
   -1341928952,
   90
  ]
 ]
};
export function preset(s,kind='normal'){
 const m=caseMarkers[s.id]?.[kind==='normal'?0:1];if(m)return {scenario:m[0],seed:m[1],marker:m[2],frame:definitions[s.id].frame};
 const seed=Array.from(s.id).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))|0,719);
 return {scenario:kind==='normal'?s.good:s.bad,seed:kind==='normal'?seed:seed^0x5f3759df,frame:definitions[s.id]?.frame??(s.slug==='multi-frame'?'D':'15')};
}
export function caseRows(p){return p.frame==='D'?O.aggregate(O.dailySeries(p.scenario,p.seed,1),'D'):O.aggregate(O.synthetic(p.scenario,p.seed,5),'15');}
// Hypothetical numerical inputs, not forecasts or realized trades.
export const otherCases={
 'swing.relative-strength':{labels:['자산 수익률 (%)','벤치마크 수익률 (%)','상대 차이 (%p)'],normal:[12,5,7],failure:[-8,-15,7],note:'동일 기간 단순 수익률 차이는 +7%p로 같지만 실패 예시에서는 절대 손실이다.'},
 'swing.earnings':{labels:['발표 전 기대 EPS','공개 EPS','발표 후 가격 변화 (%)'],normal:[100,120,5],failure:[100,120,-7],note:'동일한 서프라이즈라도 선반영 및 전망 변화로 가격 반응은 다를 수 있다.'},
 'fundamental.value':{labels:['추정 가치','시장 가격','갱신 추정 가치'],normal:[100,70,105],failure:[100,70,45],note:'처음 가치 대비 할인 30%가 있어도 현금흐름 악화로 가치 추정 자체가 낮아질 수 있다.'},
 'fundamental.growth':{labels:['매출 성장률 (%)','영업이익률 (%)','PER (배)'],normal:[20,18,25],failure:[20,2,75],note:'성장률만으로 이익 품질이나 높은 가격을 정당화할 수 없다.'},
 'fundamental.garp':{labels:['PER (배)','예상 EPS 성장률 (%)','PEG (배/%p)'],normal:[18,15,1.2],failure:[12,20,.6],note:'낮은 PEG라도 성장 전망이 틀리거나 일회성 이익이면 위험하다.'},
 'fundamental.quality':{labels:['ROIC (%)','자본비용 (%)','FCF/이익 (%)'],normal:[18,8,90],failure:[7,11,35],note:'ROIC와 자본비용 차이, 현금 전환 및 가격을 함께 검토한다.'},
 'fundamental.dividend':{labels:['연간 FCF','연간 배당','FCF 배당성향 (%)'],normal:[100,40,40],failure:[30,60,200],note:'배당이 FCF를 초과하면 차입·현금 감소 또는 삭감 가능성을 조사한다.'},
 'portfolio.index':{labels:['초기 가치','가정 만기 가치','가정 비용'],normal:[100,130,1],failure:[100,65,1],note:'분산 지수도 시장 위험이 있으며 단순 가정의 비용 차감 전후를 구분한다.'},
 'portfolio.dca':{labels:['1회 매입가','2회 매입가','평균 매입가 (각 100 투자)'],normal:[100,50,200/3],failure:[100,20,200/6],note:'평균단가가 낮아져도 두 번째 가격 20에서 보유 가치는 120으로 납입 200보다 작다.'},
 'portfolio.rebalance':{labels:['목표 A 비중 (%)','현재 A 비중 (%)','A 비중 조정 (%p)'],normal:[60,70,-10],failure:[60,61,-1],note:'작은 이탈을 계속 조정하면 거래 비용이 누적될 수 있다.'},
 'portfolio.dual':{labels:['자산 A 수익률 (%)','자산 B 수익률 (%)','절대 기준 (%)'],normal:[8,3,0],failure:[-4,-8,0],note:'상대 승자도 절대 기준을 넘지 못할 수 있다.'},
 'portfolio.risk-parity':{labels:['A 변동성 (%)','B 변동성 (%)','상관계수'],normal:[10,20,.1],failure:[10,20,.95],note:'역변동성 비중 2:1 예시라도 상관 급등으로 포트폴리오 전체 변동성은 변한다.'},
 'quant.factor':{labels:['가치 표준점수','모멘텀 표준점수','동일가중 평균'],normal:[1,1.4,1.2],failure:[2,-2,0],note:'점수의 상쇄 및 표본 선택·정보 가용 시점을 검토한다.'},
 'quant.pairs':{labels:['표준화 스프레드 진입','관찰 후 값','변화'],normal:[2,.5,-1.5],failure:[2,4,2],note:'스프레드 확대가 지속될 수 있고 공적분 및 차입 비용은 별도 검증이 필요하다.'},
 'quant.stat-mean':{labels:['과거 평균','현재 잔차','새 체제 평균'],normal:[0,2,0],failure:[0,2,3],note:'평균이 바뀌면 과거 표준화 괴리 자체의 의미가 달라진다.'},
 'quant.covered':{labels:['주식 초기 100, 콜 행사가 110','만기 주가','만기 순손익 (프리미엄 3)'],normal:[110,108,11],failure:[110,60,-37],note:'손익=S_T−100+3−max(S_T−110,0). 주가 급등 시 최대 이익 13으로 제한된다.'},
 'quant.protective':{labels:['주식 초기 100, 풋 행사가 90','만기 주가','만기 순손익 (프리미엄 3)'],normal:[90,60,-13],failure:[90,100,-3],note:'손익=S_T−100−3+max(90−S_T,0). 풋 보호에는 비용이 든다.'}
};
