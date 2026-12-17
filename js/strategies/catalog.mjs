// Educational hypotheses, not empirical results. No execution or profitability claims.
export const categories=[
['trend','추세추종','Trend Following'],['breakout','돌파매매','Breakout'],['pullback','눌림목','Pullback'],['mean','평균회귀','Mean Reversion'],['reversal','추세전환','Reversal'],['intraday','장중 투자','Intraday'],['swing','스윙·포지션','Swing & Position'],['fundamental','기본적 분석','Fundamental'],['portfolio','ETF·자산배분','Portfolio'],['quant','퀀트·파생','Quant & Derivatives']];
const groups=[
[
['ma-cross','이동평균선 교차','Moving Average Cross','단기 평균이 장기 평균을 상향 교차하는지 관찰','상승 방향이 지속되는 구간','횡보 중 단기·장기 평균이 반복 교차','단기 평균의 하향 교차 또는 방향성 소멸','SMA',0,4],
['ma-stack','이동평균선 정배열','MA Alignment','단기·중기·장기 평균의 순서와 방향 확인','여러 평균이 같은 방향으로 움직이는 상승 추세','급락 이후 평균 정배열이 늦게 해소됨','평균 배열 붕괴 또는 가격 구조 하락','SMA',0,3],
['donchian','돈치안 채널 추세추종','Donchian Trend','현재 종가를 이전 N봉 최고가와 비교','신고가가 연속 형성되는 방향성 시장','좁은 채널에서 연속 손실','이전 N봉 저점 이탈','Donchian high',8,10],
['supertrend','Supertrend 추세추종','Supertrend','ATR 기반 추세선과 가격의 관계를 관찰','변동성을 수반한 지속 추세','변동성 급변에 따라 추세선이 잦게 전환','가격이 추세선 반대쪽으로 확정','Supertrend',0,5],
['ichimoku','일목균형표 추세 분석','Ichimoku','전환선·기준선 및 구름과 가격의 상대 위치 확인','가격과 구름이 상승 추세와 일치','구름 내부 가격 왕복 및 지연 신호','기준선·구름 이탈과 구조 약화','',0,4]
],[
['range','박스권 돌파','Range Breakout','사전 정의된 수평 가격 범위 상단 돌파 확인','압축된 범위 이후 종가가 상단을 유지','상단을 잠깐 넘은 뒤 범위 안으로 복귀','기존 범위 내부 복귀','',8,10],
['period-high','전고점·기간 고점 돌파','Prior High Breakout','현재 종가와 이전 확정 N봉 고점 비교','확정 고점 돌파 후 고점 갱신','장중 고점만 넘고 종가 하락','돌파 가격 아래로 종가 복귀','Donchian high',8,10],
['volatility','변동성 돌파','Volatility Breakout','당일 시가에 이전 세션 변동폭의 일정 비율을 더한 수준 관찰','전일 대비 방향성 있는 변동성 확대','넓은 갭과 역방향 움직임으로 기준 무력화','돌파 수준 이탈 또는 세션 종료','ATR',8,18],
['volume-break','거래량 확인형 돌파','Volume Confirmed Breakout','이전 고점 돌파와 평균 대비 거래량 증가를 함께 확인','가격 돌파와 상대 거래량 증가 동반','일회성 이벤트 거래량과 가격 반락','돌파 실패 또는 거래량 조건 소멸','Volume MA',16,10],
['orb','시초 범위 돌파','Opening Range Breakout','장 시작 일정 구간의 고저가가 확정된 뒤 범위 이탈 관찰','시초 범위 상단 돌파 후 방향성 유지','장 초반 스프레드와 양방향 급변','시초 범위 내부 복귀','',8,10]
],[
['ma-pull','이동평균선 눌림목','MA Pullback','상승 평균선 부근 조정 후 가격 회복 관찰','평균선 부근에서 Higher Low 유지','하락 전환을 단순 조정으로 오해','확정 저점 이탈','SMA',6,3],
['channel-pull','추세선·채널 눌림목','Channel Pullback','확정 저점으로 만든 상승 채널 하단 반응 관찰','채널 하단에서 가격 반등','채널 기울기 유지 가정 붕괴','채널 하단과 구조 저점 이탈','',6,3],
['retest','돌파 이후 재시험','Breakout Retest','기존 저항이 지지로 작용하는지 재시험 확인','돌파 수준을 지키고 반등','재시험 중 기존 범위 안으로 복귀','돌파 수준 아래 확정','',12,10],
['fib','피보나치 되돌림','Fibonacci Retracement','확정 스윙의 되돌림 비율과 가격 반응 비교','상승 스윙 내 조정 후 구조 유지','비율만 믿고 하락 추세 진입','기준 스윙 저점 이탈','',6,3],
['higher-low','Higher Low 전략','Higher Low','확정 저점이 이전 저점보다 높은지 관찰','높아지는 저점 이후 고점 갱신','미확정 저점을 확정된 것으로 오해','직전 확정 저점 이탈','',6,7]
],[
['rsi','RSI 평균회귀','RSI Mean Reversion','횡보 환경에서 낮은 RSI 이후 회복 확인','가격이 범위 하단에서 반등','강한 하락에서 RSI가 장기간 낮음','횡보 범위 붕괴','RSI',4,3],
['bollinger','볼린저밴드 평균회귀','Bollinger Mean Reversion','밴드 하단 밖 가격이 다시 밴드 내부로 복귀하는지 관찰','변동성 안정 구간에서 평균 접근','강한 추세에서 밴드 하단을 따라 하락','새로운 저점 또는 변동성 확장','BB lower',4,3],
['deviation','이동평균 이격도','MA Deviation','가격과 평균의 비율을 평소 이격 범위와 비교','안정된 평균 주변에서 극단값 완화','구조적 재평가로 평균 자체가 이동','추세 변화 또는 이격 확대','SMA',4,3],
['vwap-mean','VWAP 평균회귀','VWAP Mean Reversion','세션 VWAP과 가격 간 괴리 축소 관찰','유동성이 있는 방향성 약한 장중 시장','추세일에는 VWAP에서 계속 멀어짐','세션 종료 또는 추세 지속','VWAP',4,2],
['range-mean','횡보 범위 회귀','Range Reversion','사전 확정한 범위 하단과 상단의 반응 비교','범위 경계 반응이 반복됨','범위 이탈 후 추세가 형성됨','기존 범위 이탈','',4,9]
],[
['double','이중바닥·이중천장','Double Bottom / Top','두 저점 또는 고점과 중간 목선의 확인','두 번째 저점 이후 목선 상향 돌파','유사 저점 형성 후 하락 재개','패턴 극점 이탈','',13,3],
['head-shoulders','헤드앤숄더','Head and Shoulders','선행 추세와 세 극점 및 목선 구조 확인','우측 어깨 이후 목선 하향 이탈','목선 이탈 없이 상승 지속','우측 어깨 또는 머리 수준 회복','',14,0],
['divergence','RSI·MACD 다이버전스','Momentum Divergence','확정 가격 극점과 모멘텀 극점의 불일치 관찰','모멘텀 약화 이후 구조 전환 확인','다이버전스 이후 기존 추세 지속','새 극점 및 모멘텀 재강화','RSI',17,2],
['structure','추세선 붕괴·구조 전환','Structure Reversal','확정 스윙의 고저점 배열이 바뀌는지 확인','하락 구조가 고점·저점 상승으로 전환','일시적 반등 뒤 저점 갱신','전환 기준 저점 이탈','',7,3],
['candle','캔들 반전 패턴','Candle Reversal','선행 추세와 반전 캔들 이후 확인 봉 관찰','지지 영역 반전 형태 후 후속 반등','같은 형태가 무의미한 위치에 발생','반전 캔들 극점 이탈','',13,3]
],[
['gap-follow','시초가 갭 추종','Opening Gap Follow','이전 세션 종가와 시초가 차이 및 초기 방향 관찰','상승 갭 이후 가격 유지','갭 상승 후 매도 압력 확대','갭 방향 반전 또는 세션 종료','',18,19],
['gap-fill','갭 메우기','Gap Fill','시초 갭과 전일 종가 사이의 접근 여부 관찰','초기 갭이 축소됨','갭 확대와 강한 추세 지속','갭 방향 추가 확장','',19,18],
['vwap-reclaim','VWAP 회복·이탈','VWAP Reclaim','가격의 세션 VWAP 상향 교차 이후 유지 확인','VWAP 회복과 가격 구조 개선','VWAP 부근 반복 교차','VWAP 하향 이탈','VWAP',7,5],
['relative-volume','장중 상대 거래량 모멘텀','Intraday Relative Volume','같은 장중 시간대의 과거 평균 거래량과 비교','같은 시각의 평소보다 큰 거래량과 가격 상승','단순 개장 거래량을 이상 신호로 해석','거래량 둔화 및 구조 약화','Volume',16,17],
['intraday-turn','장중 추세전환','Intraday Trend Turn','장중 확정 스윙과 추세의 방향 변화 관찰','초기 하락 후 저점·고점 상승','일시적 장중 반등에 그침','직전 저점 이탈 또는 마감','',7,3]
],[
['relative-strength','상대강도 스윙','Relative Strength Swing','동일 기간 자산 수익률과 벤치마크 수익률 비교','시장 대비 지속적 상대 성과','시장 급락 중 상대 우위이나 절대 손실','상대 추세 하락','',null,null,'benchmark'],
['near-high','신고가 근접 모멘텀','Near High Momentum','현재 종가와 이전 N봉 최고가 간 거리 확인','고점 근처에서 조정 후 재상승','고점 부근 분산과 급락','고점 대비 허용 거리 확대','Donchian high',0,3],
['contraction','변동성 수축 패턴','Volatility Contraction','밴드 폭 축소와 가격 범위 압축을 관찰','압축 이후 방향성 확대','축소 뒤 방향 없는 진동 또는 하락','수축 가정 붕괴 또는 반대 돌파','BB width',15,5],
['earnings','실적 발표 후 가격 반응','Post Earnings Reaction','공개 시각 이후 실제 발표치와 기대치 차이 관찰','긍정적 차이와 지속 가격 반응','좋은 실적에도 기대 선반영으로 하락','발표 이후 가격 구조 붕괴','',null,null,'event,fundamental'],
['multi-frame','주봉·일봉 다중 시간봉','Weekly Daily Alignment','확정 주봉 방향과 일봉 조건의 일치 확인','확정 주봉 상승과 일봉 조정 회복','미확정 주봉을 확정값으로 오인','확정 상위 시간봉 방향 변화','SMA',6,3]
],[
['value','가치투자','Value Investing','보수적 추정 내재가치와 가격 비교','재무 안정성 유지와 가치 할인 축소','구조적 이익 감소로 가치 함정 발생','현금흐름 가정 붕괴','',null,null,'fundamental'],
['growth','성장주 투자','Growth Investing','매출·이익 성장의 지속성과 가격에 반영된 기대 비교','성장과 수익성이 함께 개선','높은 기대 대비 성장 둔화','성장 전망 하향 또는 자본비용 변화','',null,null,'fundamental'],
['garp','합리적 가격의 성장주','GARP','성장률과 밸류에이션 및 위험을 함께 비교','성장 지속과 합리적 가치평가','낮은 PEG만으로 질 낮은 성장 선택','성장률·이익 품질 악화','',null,null,'fundamental'],
['quality','퀄리티 투자','Quality Investing','ROIC·현금 전환·부채와 이익 안정성 비교','높은 자본 효율과 지속적 현금창출','우수 기업이라도 과도한 가격 지불','경쟁력 또는 자본 효율 악화','',null,null,'fundamental'],
['dividend','배당성장 투자','Dividend Growth','배당 증가율과 잉여현금흐름의 지속성 확인','현금흐름 증가가 배당 성장 뒷받침','차입 배당과 배당 삭감','배당 여력 악화','',null,null,'fundamental']
],[
['index','시장지수 장기 보유','Index Buy and Hold','저비용 분산 지수의 장기 노출 유지','광범위 기업 성장과 낮은 비용','장기 침체 및 큰 최대 낙폭','투자 목적·위험 예산 변경','',null,null,'portfolio'],
['dca','정기 적립식 투자','Dollar Cost Averaging','정해진 주기에 동일 금액 매입 가정','현금흐름에 맞춘 규칙적 투자','장기 하락 시장에서 누적 손실','재무 여건이나 목적 변화','',null,null,'portfolio'],
['rebalance','정기·임계값 리밸런싱','Rebalancing','목표 비중과 현재 비중 편차 관리','비중 이탈을 통제하고 위험 구성 회복','잦은 거래 비용 또는 추세 자산 조기 매도','목표 위험 구성 재설정','',null,null,'portfolio'],
['dual','듀얼 모멘텀 자산배분','Dual Momentum','상대 모멘텀 순위와 절대 모멘텀 기준 함께 비교','추세 지속 및 자산 간 차별화','동시 하락과 잦은 신호 반전','절대 기준 또는 순위 변화','',null,null,'portfolio,benchmark'],
['risk-parity','위험균형 자산배분','Risk Parity','자산별 변동성과 공분산에 따른 위험 기여 균형','안정적 공분산과 분산 효과','상관관계 급변 또는 레버리지 비용','공분산·위험 예산 변화','',null,null,'portfolio']
],[
['factor','다중 팩터 투자','Multi Factor','가치·모멘텀·퀄리티 등 사전 정의 점수 결합','서로 다른 가정의 분산 효과','팩터 동반 부진 및 데이터 편향','팩터 정의나 가정 붕괴','',null,null,'fundamental,universe'],
['pairs','페어 트레이딩','Pairs Trading','두 자산의 경제적 관계와 스프레드 안정성 검토','안정적인 관계에서 일시적 괴리 축소','구조적 관계 붕괴 및 차입 비용','스프레드 구조 변화','',null,null,'paired'],
['stat-mean','통계적 평균회귀','Statistical Mean Reversion','안정적 시계열 잔차의 분포와 표준화 괴리 확인','정상성 가정하에 잔차 축소','분포 변화와 비정상 시계열','정상성 가정 위반','',null,null,'paired'],
['covered','커버드콜','Covered Call','주식 보유와 콜 매도의 만기 손익 결합','횡보 또는 제한적 상승에서 프리미엄 기여','급등 시 상승 제한·급락 시 주식 손실','만기 또는 옵션 포지션 변경','',null,null,'options'],
['protective','보호적 풋','Protective Put','주식 보유와 풋 매수의 만기 손익 결합','급락 시 풋의 하방 보호','횡보·상승에서 보험료 비용 누적','만기 또는 헤지 목적 변경','',null,null,'options']
]];
const lessonMap={"ma-cross":[18,20,134],"ma-stack":[18,133,135],"donchian":[92,137,138],"supertrend":[30,127,136],"ichimoku":[74,7,21],"range":[86,141,69],"period-high":[14,140,69],"volatility":[132,142,35],"volume-break":[5,70,83],"orb":[35,96,100],"ma-pull":[18,97,145],"channel-pull":[17,90,145],"retest":[87,143,145],"fib":[15,144,145],"higher-low":[15,17,97],"rsi":[22,98,146],"bollinger":[29,98,147],"deviation":[18,98,148],"vwap-mean":[32,72,98],"range-mean":[86,98,123],"double":[99,149,15],"head-shoulders":[150,151,15],"divergence":[25,129,23],"structure":[15,17,90],"candle":[12,67,68],"gap-follow":[35,100,132],"gap-fill":[35,100,132],"vwap-reclaim":[32,72,100],"relative-volume":[5,70,100],"intraday-turn":[15,21,100],"relative-strength":[139,152,173],"near-high":[140,152,139],"contraction":[130,29,152],"earnings":[102,110,152],"multi-frame":[3,21,88],"value":[103,164,165],"growth":[102,162,163],"garp":[103,163,165],"quality":[105,157,159],"dividend":[46,48,105],"index":[44,112,113],"dca":[85,153,118],"rebalance":[118,167,180],"dual":[139,167,180],"risk-parity":[167,172,180],"factor":[174,175,109],"pairs":[76,175,180],"stat-mean":[98,175,176],"covered":[55,56,58],"protective":[55,64,75]};
const allocationSource={title:'Investor.gov: Asset Allocation and Diversification',url:'https://www.investor.gov/introduction-investing/getting-started/asset-allocation'};
const optionSources={covered:{title:'Options Industry Council: Covered Call',url:'https://www.optionseducation.org/strategies/all-strategies/covered-call-buy-write'},protective:{title:'Options Industry Council: Protective Put',url:'https://www.optionseducation.org/strategies/all-strategies/protective-put-married-put'}};
export const strategies=groups.flatMap((group,g)=>group.map(([slug,ko,en,principle,normal,failure,invalidation,indicator,good,bad,extra],i)=>({
 schemaVersion:1,id:categories[g][0]+'.'+slug,slug,title:{ko,en},category:categories[g][0],difficulty:g<2?'intermediate':'advanced',
 principle,normal,failure,invalidation,indicator:indicator||null,good,bad,
 requiredData:extra?(g===6?['ohlcv',...extra.split(',')]:extra.split(',')):['ohlcv'],
 horizon:g===5||slug==='orb'||slug==='vwap-mean'||slug==='volatility'?'intraday':g>=7?'position':'swing',evidenceStatus:'educational',backtest:false,
 chartPreview:good!==null,lessonIds:lessonMap[slug],sources:g===8?[allocationSource]:optionSources[slug]?[optionSources[slug]]:[],
 risk:'거래 비용과 슬리피지, 데이터 품질 및 가정 변화에 따라 결과가 달라질 수 있습니다.'
})));
export const byId=id=>strategies.find(s=>s.id===id);
