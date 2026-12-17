import {observatory as O} from '../observatory/core.mjs';
import {metricIds,metricSeries} from './metrics.mjs';
const finite=Number.isFinite;
export const indicators=['SMA','EMA','RSI','MACD','ADX','ATR','ATR%','Supertrend','BB upper','BB lower','BB width','VWAP','Volume MA','Donchian high','Donchian low','ROC','Momentum',...metricIds];
// Single compatibility contract for editing, importing and evaluating.
// Fixed period values retain the existing serialized schema; the displayed formula is authoritative.
const fixedSettings=Object.freeze({
 'MACD':[20,'고정 EMA 12/26 · 시그널 9 (MACD선)'],
 'VWAP':[20,'정규장 시작부터 누적 · 기간 없음'],
 'Tenkan':[40,'고정 9봉 전환선'],
 'Kijun':[40,'고정 26봉 기준선'],
 'Cloud A':[40,'고정 9/26봉 · 26봉 이동'],
 'Cloud B':[40,'고정 52봉 · 26봉 이동'],
 'Bull engulfing':[40,'고정 4봉 확인 패턴'],
 'Session gap %':[40,'전 정규장 종가 대비 당일 시가'],
 'Session open':[40,'당일 정규장 시가'],
 'Previous close':[40,'직전 완전한 정규장 종가'],
 'Volatility trigger':[40,'당일 시가 + 전일 범위 × 0.5'],
 'Opening high':[40,'고정 첫 30분 고가'],
 'Opening low':[40,'고정 첫 30분 저가'],
 'Relative slot volume':[40,'고정 과거 3세션 동일 시간대 평균'],
 'Minutes into session':[40,'정규장 시작 후 경과 분']
});
const sessionOnly=new Set(['VWAP','Session gap %','Session open','Previous close','Volatility trigger','Opening high','Opening low','Relative slot volume','Minutes into session','Intraday turn']);
export function indicatorSpec(id){
 if(!indicators.includes(id))throw Error('지원하지 않는 지표');
 const fixed=Object.hasOwn(fixedSettings,id)?fixedSettings[id]:null;
 return {id,frames:sessionOnly.has(id)?['15']:['15','D'],fixedPeriod:fixed?.[0]??null,description:fixed?.[1]??(id==='Bull divergence'?'탐색 기간 · RSI 자체는 고정 14봉':id==='Intraday turn'?'당일 확정 스윙 탐색 기간':'계산 또는 탐색 기간 (봉)')};
}
export const indicatorsForFrame=frame=>indicators.filter(id=>indicatorSpec(id).frames.includes(frame));
export const operators=['gt','lt','eq','crossAbove','crossBelow','between'];
const scalar=(kind,value)=>({kind,value});
export const price=(field='c',lag=0)=>({kind:'bar',field,lag});
export const ind=(id,period,lag=0)=>({kind:'indicator',id,period:period??(Object.hasOwn(fixedSettings,id)?fixedSettings[id][0]:20),lag});
export const num=value=>scalar('number',value);
export const cmp=(op,left,right,upper)=>({op,left,right,...(upper?{upper}:{})});
export const group=(op,...children)=>({op,children});
export function validateRule(root,frame){
 let count=0;const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 function operand(x){if(!obj(x))throw Error('잘못된 피연산자');
  const allowed=x.kind==='number'?['kind','value']:x.kind==='bar'?['kind','field','lag']:['kind','id','period','lag'];if(Object.keys(x).some(k=>!allowed.includes(k)))throw Error('알 수 없는 피연산자 필드');
  if(x.kind==='number'&&finite(x.value)&&Math.abs(x.value)<=1e9)return;
  if(!Number.isInteger(x.lag)||x.lag<0||x.lag>200)throw Error('시차 0–200');
  if(x.kind==='bar'&&['o','h','l','c','v'].includes(x.field))return;
  if(x.kind==='indicator'&&indicators.includes(x.id)&&Number.isInteger(x.period)&&x.period>=2&&x.period<=200){const spec=indicatorSpec(x.id);if(frame!==undefined&&!spec.frames.includes(frame))throw Error(x.id+' · '+frame+' 시간봉 미지원 (15분봉 전용)');if(spec.fixedPeriod!==null&&x.period!==spec.fixedPeriod)throw Error(x.id+' · 고정 설정: '+spec.description+' (저장 형식 기간 '+spec.fixedPeriod+')');return;}
  throw Error('지원하지 않는 피연산자');
 }
 function walk(n,d){if(++count>64||d>8||!obj(n))throw Error('조건 깊이·개수 제한');
  if(Object.keys(n).some(k=>!(['and','or','not'].includes(n.op)?['op','children']:n.op==='between'?['op','left','right','upper']:['op','left','right']).includes(k)))throw Error('알 수 없는 조건 필드');
  if(['and','or','not'].includes(n.op)){if(!Array.isArray(n.children)||!n.children.length||n.children.length>16||(n.op==='not'&&n.children.length!==1))throw Error('조건 그룹 오류');n.children.forEach(c=>walk(c,d+1));return;}
  if(!operators.includes(n.op)||Object.hasOwn(n,'children'))throw Error('지원하지 않는 연산자 또는 구조');operand(n.left);operand(n.right);if(n.op==='between')operand(n.upper);
 }
 walk(root,0);return true;
}
// Session values require confirmed 15-minute bars contiguous from the session open.
function completeSessionPrefix(bars,j){const b=bars[j],day=86400000,span=900000;if(!b||b.resolution==='D'||!Number.isSafeInteger(b.t)||b.end-b.t!==span)return false;const slot=(b.t%day)/span;if(!Number.isInteger(slot)||slot<0||slot>=26||j<slot)return false;for(let k=0;k<=slot;k++){const x=bars[j-slot+k];if(!x||x.partial||x.resolution==='D'||x.t!==b.t-(slot-k)*span||x.end-x.t!==span||!['o','h','l','c'].every(field=>finite(x[field])))return false;}return true;}
export function evaluate(root,bars,index,legacy){
 validateRule(root);if(!Array.isArray(bars)||!Number.isInteger(index)||index<0||index>=bars.length)throw Error('평가 시점 오류');
 const prefix=bars.slice(0,index+1);const cache=new Map();
 const details=[];
 function val(x,i){if(i<0||prefix[i]?.partial)return null;if(x.kind==='number')return x.value;let j=i-x.lag;if(j<0||prefix[j]?.partial)return null;
  if(x.kind==='bar')return finite(prefix[j]?.[x.field])?prefix[j][x.field]:null;
  if(prefix.slice(0,j+1).some(b=>b.partial))return null;
  if(sessionOnly.has(x.id)&&!completeSessionPrefix(prefix,j))return null;
  const key=x.id+':'+x.period;if(!cache.has(key))cache.set(key,metricIds.includes(x.id)?metricSeries(x.id,prefix,x.period,legacy):O.indicator(x.id,prefix,x.period,legacy));
  const v=cache.get(key)[j];return finite(v)?v:null;
 }
 function walk(n){if(['and','or','not'].includes(n.op)){const values=n.children.map(walk);
  if(n.op==='not')return values[0]===null?null:!values[0];
  if(n.op==='and')return values.includes(false)?false:values.includes(null)?null:true;
  return values.includes(true)?true:values.includes(null)?null:false;}
 const a=val(n.left,index),b=val(n.right,index),u=n.op==='between'?val(n.upper,index):null;
 let result=null;
 if(a!==null&&b!==null){
  if(n.op==='gt')result=a>b;else if(n.op==='lt')result=a<b;else if(n.op==='eq')result=a===b;
  else if(n.op==='between'){if(u!==null&&b<=u)result=a>=b&&a<=u;}
  else{const p=val(n.left,index-1),q=val(n.right,index-1);if(p!==null&&q!==null)result=n.op==='crossAbove'?p<=q&&a>b:p>=q&&a<b;}
 }
 details.push({op:n.op,left:a,right:b,upper:u,result});return result;
 }
 const result=prefix[index].partial?null:walk(root);return {result,details,timestamp:prefix[index].end??prefix[index].t,evidenceStatus:'educational'};
}
const c=price(),v=price('v'),lo=price('l'),hi=price('h'),sma=ind('SMA'),high=ind('Donchian high',20,1),low=ind('Donchian low',20,1),rsi=ind('RSI',14),adx=ind('ADX',14);
const gt=(a,b)=>cmp('gt',a,b),lt=(a,b)=>cmp('lt',a,b),up=(a,b)=>cmp('crossAbove',a,b),down=(a,b)=>cmp('crossBelow',a,b),eq=(a,b)=>cmp('eq',a,b),and=(...x)=>group('and',...x),or=(...x)=>group('or',...x),between=(a,b,z)=>cmp('between',a,b,z);
const met=(id,n=40,lag=0)=>ind(id,n,lag);
const range=lt(adx,num(25)),trend=gt(sma,ind('SMA',20,3));
const baseRisk=gt(ind('ATR%',14),num(5));
const swingLow=met('Swing low'),swingHigh=met('Swing high');
const sessionClose=gt(met('Minutes into session'),num(375));
function definition(entry,exit,invalidation,description,opts={}){
 return {schemaVersion:1,entry,exit,invalidation,risk:opts.risk??baseRisk,description,side:opts.side??'long',frame:opts.frame??'15',requiredData:['ohlcv'],evidenceStatus:'educational',executionAssumptions:{observation:'closed-bar',earliestExecution:'next-available-bar',riskMeaning:'true blocks candidate; unknown defers',levels:'rolling illustrative conditions, not persisted trade stops'}};
}
export const definitions={
 'trend.ma-cross':definition(up(ind('SMA',10),ind('SMA',30)),down(ind('SMA',10),ind('SMA',30)),lt(c,ind('SMA',30)),'10/30 평균 교차; 장기 평균 아래 가격은 가설 약화'),
 'trend.ma-stack':definition(and(gt(ind('SMA',10),sma),gt(sma,ind('SMA',50)),trend),down(ind('SMA',10),sma),lt(sma,ind('SMA',50)),'10/20/50 정배열과 20봉 평균 상승'),
 'trend.donchian':definition(gt(c,high),lt(c,ind('Donchian low',10,1)),lt(c,low),'직전 20봉 고가 상향, 직전 10봉 저가 청산 후보'),
 'trend.supertrend':definition(up(c,ind('Supertrend',10)),down(c,ind('Supertrend',10)),lt(c,ind('Supertrend',10)),'ATR 기반 10기간 Supertrend와 가격 교차'),
 'trend.ichimoku':definition(and(gt(met('Tenkan'),met('Kijun')),gt(c,met('Cloud A')),gt(c,met('Cloud B'))),down(c,met('Kijun')),or(lt(c,met('Cloud A')),lt(c,met('Cloud B'))),'9/26/52, 26봉 이전 계산값의 현재 구름; 미래 이동 금지'),
 'breakout.range':definition(and(lt(met('Channel width %',20,1),num(2)),up(c,high)),lt(c,sma),lt(c,low),'직전 20봉 범위폭 2% 미만 뒤 상단 교차'),
 'breakout.period-high':definition(up(c,ind('Donchian high',50,1)),down(c,ind('Donchian high',50,1)),lt(c,ind('Donchian low',20,1)),'직전 50봉 고점 돌파; 돌파 경계는 매 봉 갱신되는 관찰 수준'),
 'breakout.volatility':definition(and(gt(met('Minutes into session'),num(15)),up(c,met('Volatility trigger'))),sessionClose,lt(c,met('Session open')),'당일 시가 + 전 세션 폭 × 0.5; 15분봉 세션', {risk:or(baseRisk,gt(met('Session gap %'),num(2)))}),
 'breakout.volume-break':definition(and(up(c,high),gt(v,ind('Volume MA',20,1))),lt(c,sma),lt(c,low),'직전 20봉 고점과 직전 평균 거래량 동시 확인'),
 'breakout.orb':definition(and(gt(met('Minutes into session'),num(30)),gt(c,met('Opening high'))),sessionClose,lt(c,met('Opening low')),'첫 30분 확정 후 상단 이탈, 마감 후보'),
 'pullback.ma-pull':definition(and(trend,lt(price('c',1),ind('SMA',20,1)),up(c,sma)),gt(c,high),lt(c,swingLow),'상승 평균선 아래 조정 후 회복'),
 'pullback.channel-pull':definition(and(lt(price('l',1),met('Channel support',40,1)),gt(c,met('Channel support'))),gt(c,swingHigh),lt(c,met('Channel support')),'두 확정 상승 저점으로 연장한 지지선 재진입'),
 'pullback.retest':definition(and(lt(lo,met('Retest level')),gt(c,met('Retest level'))),gt(c,high),lt(c,met('Retest level')),'최근 8봉의 과거 돌파에서 고정한 저항 수준 재시험'),
 'pullback.fib':definition(and(between(price('c',1),met('Fib 61.8',40,1),met('Fib 38.2',40,1)),gt(c,met('Fib 38.2'))),gt(c,swingHigh),lt(c,met('Fib 61.8')),'확정 상승 스윙의 38.2~61.8% 구간 이탈 후 회복'),
 'pullback.higher-low':definition(and(eq(met('Higher lows'),num(1)),gt(c,swingHigh)),down(c,sma),lt(c,swingLow),'확정 저점 상승과 최근 확정 고점 상향'),
 'mean.rsi':definition(and(range,up(rsi,num(30))),gt(rsi,num(50)),lt(c,low),'ADX 25 미만, RSI 30 상향 회복'),
 'mean.bollinger':definition(and(range,up(c,ind('BB lower',20))),gt(c,sma),lt(c,low),'횡보 가정에서 밴드 하단 재진입'),
 'mean.deviation':definition(and(range,up(met('MA deviation %',20),num(-1))),gt(met('MA deviation %',20),num(0)),lt(met('MA deviation %',20),num(-3)),'20봉 평균 이격 -1% 회복, 평균 복귀 관찰'),
 'mean.vwap-mean':definition(and(range,lt(c,ind('VWAP',20)),gt(c,price('c',1)),lt(price('c',1),ind('VWAP',20,1))),gt(c,ind('VWAP',20)),lt(c,low),'VWAP 아래에서 가격 상승, 평균 도달을 청산 후보로 관찰'),
 'mean.range-mean':definition(and(lt(met('Channel width %',20,1),num(3)),lt(lo,low),gt(c,low)),gt(c,high),lt(c,low),'직전 20봉 좁은 범위 하단 재진입'),
 'reversal.double':definition(gt(c,met('Double bottom neck')),down(c,sma),lt(c,swingLow),'1.2% 이내 두 확정 저점 및 중간 고점 상향; 이중바닥 예시'),
 'reversal.head-shoulders':definition(lt(c,met('Head shoulders neck')),lt(c,low),gt(c,swingHigh),'세 확정 고점, 머리·어깨 비율 및 수평 근사 목선 하향; 숏 가정',{side:'short'}),
 'reversal.divergence':definition(and(eq(met('Bull divergence'),num(1)),gt(c,swingHigh)),down(rsi,num(50)),lt(c,swingLow),'가격 저점 하락·RSI 저점 상승 후 구조 확인; RSI 예시'),
 'reversal.structure':definition(eq(met('Structure turn'),num(1)),down(c,sma),lt(c,swingLow),'확정 고점 하락 후 고점 돌파와 저점 상승'),
 'reversal.candle':definition(eq(met('Bull engulfing'),num(1)),gt(c,high),lt(c,price('l',2)),'하락 후 상승 장악형 및 후속 봉 확인; 단일 패턴 예시'),
 'intraday.gap-follow':definition(and(gt(met('Session gap %'),num(.2)),gt(c,met('Session open'))),sessionClose,lt(c,met('Session open')),'전일 종가 대비 +0.2% 갭 이후 시가 유지'),
 'intraday.gap-fill':definition(and(lt(met('Session gap %'),num(-.2)),gt(c,met('Session open')),lt(c,met('Previous close'))),or(gt(c,met('Previous close')),eq(c,met('Previous close')),sessionClose),lt(c,met('Session open')),'하락 갭의 전일 종가 접근; 상승 갭의 반대 예시는 미구현'),
 'intraday.vwap-reclaim':definition(and(up(c,ind('VWAP',20)),gt(adx,num(20)),gt(met('Minutes into session'),num(30))),sessionClose,down(c,ind('VWAP',20)),'장 초반 제외, VWAP 상향 교차와 추세 강도'),
 'intraday.relative-volume':definition(and(gt(met('Relative slot volume'),num(1.5)),gt(c,price('c',1)),gt(met('Minutes into session'),num(15))),sessionClose,lt(met('Relative slot volume'),num(1)),'동일 시각 이전 3세션 평균 대비 1.5배'),
 'intraday.intraday-turn':definition(eq(met('Intraday turn'),num(1)),sessionClose,lt(c,swingLow),'당일 확정 저점 2개 상승 및 확정 고점 돌파'),
 'swing.near-high':definition(and(between(met('Near high %',50),num(-3),num(0)),trend),gt(c,ind('Donchian high',50,1)),lt(met('Near high %',50),num(-5)),'50일 고점 대비 -3~0%, 상승 평균; 일봉',{frame:'D'}),
 'swing.contraction':definition(and(lt(ind('BB width',20,1),ind('BB width',20,10)),up(c,high)),down(c,sma),lt(c,low),'일봉 밴드폭 수축 뒤 직전 20일 고점 돌파',{frame:'D'})
};
export const rules=Object.fromEntries(Object.entries(definitions).map(([id,d])=>[id,d.entry]));
export function evaluateDefinition(def,bars,index,legacy){
 const frame=def.frame??'15';if(!['15','D'].includes(frame))throw Error('지원하지 않는 시간봉');
 const bar=bars?.[index],expected=frame==='D'?390*60000:15*60000;if(bar&&((bar.end!==undefined&&bar.end-bar.t!==expected)||(frame==='15'&&bar.resolution==='D')))throw Error('전략과 데이터 시간봉 불일치');
 const result={};for(const phase of ['entry','exit','invalidation','risk']){if(def[phase])validateRule(def[phase],frame);result[phase]=def[phase]?evaluate(def[phase],bars,index,legacy):null;}
 const entry=result.entry?.result,risk=result.risk?.result,invalid=result.invalidation?.result;
 return {...result,eligibility:entry===false||risk===true||invalid===true?false:entry===true&&risk===false&&invalid===false?true:null};
}
export function validateDefinition(d){
 if(!d||d.schemaVersion!==1||typeof d.name!=='string'||!d.name.trim()||d.name.length>120)throw Error('전략 이름·버전 오류');
 if(d.frame!==undefined&&!['15','D'].includes(d.frame))throw Error('지원하지 않는 시간봉');if(d.side!==undefined&&!['long','short'].includes(d.side))throw Error('지원하지 않는 방향');
 const out={schemaVersion:1,name:d.name.trim(),evidenceStatus:'educational',frame:d.frame??'15',side:d.side??'long'};
 for(const phase of ['entry','exit','invalidation','risk']){if(phase==='entry'||d[phase]!=null){validateRule(d[phase],out.frame);out[phase]=JSON.parse(JSON.stringify(d[phase]));}else out[phase]=null;}
 return out;
}
