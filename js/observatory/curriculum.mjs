
export const lessonPresets=[
[2,0,'5','Volume','OHLCV 값과 몸통·꼬리를 비교'],[3,0,'3','SMA','같은 원본의 3·5·9분봉 비교'],[5,16,'15','Volume MA','거래량 평균과 변화 확인'],[7,0,'30','SMA','고점·저점과 평균 방향 비교'],[9,4,'5','ATR','도지 형태와 문맥 확인'],[10,7,'5','ATR','망치형의 선행 문맥 확인'],[11,6,'5','ATR','위꼬리 형태와 위치 확인'],[12,12,'5','Volume','장악형 후보와 거래량'],[14,10,'15','Donchian high','실패 돌파와 이전 범위 비교'],[15,13,'15','SMA','확정 스윙의 시각과 가격'],[16,4,'15','SMA','반복 반응 가격 영역 작도'],[17,6,'15','EMA','추세선과 채널 작도'],[18,0,'15','SMA','기간별 단순 평균 비교'],[19,2,'15','EMA','급변 구간의 EMA 반응'],[20,12,'15','EMA','기간을 바꿔 교차의 지연 관찰'],[21,7,'15','EMA','Professional에서 시간봉 비교'],[22,6,'15','RSI','RSI 14와 가격 구조 비교'],[23,2,'15','MACD','고정 12/26 EMA 차이 관찰'],[24,4,'15','Stochastic','최근 범위에서 종가 위치'],[26,2,'15','ROC','기간별 변화율 비교'],[27,5,'15','CCI','평균편차와 CCI 비교'],[29,15,'15','BB width','변동성 수축·확장 확인'],[30,19,'15','ATR','갭과 진폭 비교'],[31,3,'15','ADX','강도와 하락 방향 구분'],[32,16,'5','VWAP','세션 시작과 VWAP 비교'],[33,17,'15','OBV','가격 방향과 누적 거래량'],[34,16,'15','CMF','봉 위치와 거래량 비교'],[35,18,'15','ATR','갭의 영향 확인'],[86,4,'15','Donchian high','박스 상단과 하단 작도'],[88,7,'15','RSI','상하위 시간봉 상충 확인'],[91,2,'15','WMA','최근 가격 가중치 관찰'],[92,8,'15','Donchian high','채널 상단과 현재 가격'],[93,4,'15','Williams %R','범위 내 종가 위치'],[94,16,'15','MFI','대표 가격과 거래량 흐름'],[95,15,'15','Keltner upper','ATR 기반 채널 폭'],[126,6,'15','Parabolic SAR','추세 전환과 SAR 초기화'],[127,7,'15','Supertrend','ATR 기준선 전환'],[130,15,'15','BB width','밴드폭 수축·확장'],[144,6,'15','SMA','피보나치 되돌림 작도'],[146,5,'15','RSI','극단값 이후 재진입과 실패']
].map(([lesson,scenario,frame,indicator,instruction])=>({lesson,scenario,frame,indicator,instruction,seed:123,period:14,type:'Candlestick'}));
export function exercises(O,A,legacy){
 const categories=[
 {title:'추세 판독',scenario:[0,1,2,3,6],id:'SMA',prompt:'마지막 확정 종가와 SMA20의 차이 (종가−SMA)',calc:b=>b.at(-1).c-O.indicator('SMA',b,20,legacy).at(-1)},
 {title:'가격 구조',scenario:[4,5,8,9,12],id:'Donchian high',prompt:'최근 확정 20봉의 최고가',calc:b=>Math.max(...b.slice(-20).map(x=>x.h))},
 {title:'캔들 형태',scenario:[10,11,13,14,18],id:'ATR',prompt:'마지막 확정 봉의 몸통 크기 |C−O|',calc:b=>Math.abs(b.at(-1).c-b.at(-1).o)},
 {title:'모멘텀',scenario:[0,3,6,7,17],id:'ROC',prompt:'5봉 전 종가 대비 변화율 (%)',calc:b=>100*(b.at(-1).c/b.at(-6).c-1)},
 {title:'다중 시간봉',scenario:[0,1,6,7,12],id:'EMA',prompt:'마지막 확정 60분봉의 종가',frame:'60',calc:b=>b.at(-1).c},
 {title:'거래량',scenario:[4,8,15,16,17],id:'Volume MA',prompt:'마지막 확정 10봉의 평균 거래량',calc:b=>b.slice(-10).reduce((s,x)=>s+x.v,0)/10},
 {title:'변동성',scenario:[4,5,15,18,19],id:'StdDev',prompt:'마지막 확정 10봉 종가의 모집단 표준편차',calc:b=>{const v=b.slice(-10).map(x=>x.c),m=v.reduce((s,x)=>s+x,0)/v.length;return Math.sqrt(v.reduce((s,x)=>s+(x-m)**2,0)/v.length);}},
 {title:'지지·저항',scenario:[4,8,9,13,14],id:'Donchian low',prompt:'직전 20개 확정 봉의 최저가 (마지막 봉 제외)',calc:b=>Math.min(...b.slice(-21,-1).map(x=>x.l))},
 {title:'실패 돌파 검토',scenario:[8,9,10,11,12],id:'Donchian high',prompt:'마지막 확정 종가와 직전 20봉 최고가의 차이',calc:b=>b.at(-1).c-Math.max(...b.slice(-21,-1).map(x=>x.h))},
 {title:'위험 관찰',scenario:[2,3,5,18,19],id:'ATR',prompt:'마지막 확정 봉의 True Range (이전 종가 포함)',calc:b=>{const x=b.at(-1),p=b.at(-2).c;return Math.max(x.h-x.l,Math.abs(x.h-p),Math.abs(x.l-p));}}
 ];return categories.flatMap((g,j)=>g.scenario.map((scenario,k)=>({id:j*5+k+1,title:g.title+' '+(k+1),scenario,seed:710+j*5+k,frame:g.frame||'15',indicator:g.id,period:g.id==='ROC'?5:['Volume MA','StdDev'].includes(g.id)?10:20,type:'Candlestick',prompt:g.prompt,answer:rows=>g.calc(O.aggregate(rows,g.frame||'15').filter(x=>!x.partial))})));
}
