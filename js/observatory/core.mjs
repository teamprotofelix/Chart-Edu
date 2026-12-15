import {dailySeries,resolution,aggregateDaily,weekdayCount} from './daily.mjs';
// v2.4.0 draft: independent market data and chart transforms; legacy indicator functions reused.
function observatoryCore(){
 const frames=['1','3','5','9','15','30','60','D','W','M'];
 const scenarios=['안정 상승','안정 하락','급상승','급하락','저변동 횡보','고변동 횡보','상승 눌림목','하락 반등','상향 돌파','하향 돌파','가짜 상향 돌파','가짜 하향 돌파','돌파 재시험','이중바닥','이중천장','변동성 수축·확장','거래량 증가 상승','거래량 감소 약화','갭 상승 조정','갭 하락 반등'];
 const finite=Number.isFinite, minute=60000, limit=100000;
 function validate(rows){
  if(!Array.isArray(rows)||!rows.length||rows.length>limit)throw Error('1–100,000개 봉 필요');
  return rows.map((b,i)=>{
   if(!b||typeof b!=='object'||!finite(b.t)||!Number.isSafeInteger(b.t)||Math.abs(b.t)>8.64e15||!['o','h','l','c'].every(k=>typeof b[k]==='number'&&finite(b[k])&&b[k]>=1e-9&&b[k]<=1e12)||b.h<Math.max(b.o,b.c)||b.l>Math.min(b.o,b.c)||b.h<b.l||!(b.v===null||typeof b.v==='number'&&finite(b.v)&&b.v>=0&&b.v<=1e15)||i&&b.t<=rows[i-1].t)throw Error('행 '+(i+1)+': 가격, 시간, 거래량 또는 순서 오류');
   if(b.resolution!==undefined&&b.resolution!=='D'||i&&b.resolution!==rows[0].resolution)throw Error('데이터 해상도 혼합 오류');return {t:b.t,o:b.o,h:b.h,l:b.l,c:b.c,v:b.v,...(b.resolution==='D'?{resolution:'D'}:{})};
  });
 }
 function synthetic(s=0,seed=123,days=65){
  if(!Number.isInteger(s)||s<0||s>=scenarios.length||!Number.isInteger(seed)||!Number.isInteger(days)||days<1||days>256)throw Error('시나리오 설정 오류');
  let x=(seed>>>0)||1,p=100,t=Date.UTC(2024,0,2),rows=[];
  const rnd=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296};
  for(let d=0;d<days;){let wd=new Date(t).getUTCDay();if(wd===0||wd===6){t+=86400000;continue;}
   for(let m=0;m<390;m++){
    const i=d*390+m,u=i/(days*390),wave=Math.sin(i/53),q=Math.sin(i/190);
    const drift=[.007,-.007,.035,-.035,0,0,q>0?.02:-.009,q>0?.009:-.02,u<.5?0:.026,u<.5?0:-.026,u<.45?0:u<.58?.045:-.014,u<.45?0:u<.58?-.045:.014,u<.35?0:u<.55?.035:u<.72?-.012:.014,Math.sin(u*4*Math.PI)*-.022,Math.sin(u*4*Math.PI)*.022,0,.016,.023*(1-u)-.005,u<.5?.003:-.008,u<.5?-.003:.008][s];
    const sigma=s===4?.012:s===5?.19:s===15?(u<.55?.012:.2):.075;
    const o=Math.max(1,p+(m===0&&d>0&&(s===18||s===19)?(s===18?1:-1)*.55:0));
    const c=Math.max(1,o+drift+sigma*(rnd()-.5)*2+.003*wave);
    const v=Math.round((500+rnd()*500+Math.abs(c-o)*6000)*(s===16?1+3*u:s===17?2-u:1));
    rows.push({t:t+m*minute,o,h:Math.max(o,c)+.01+rnd()*.06,l:Math.min(o,c)-.01-rnd()*.06,c,v});p=c;
   }d++;t+=86400000;
  }return rows;
 }
 // Synthetic sessions: 00:00–06:30 UTC, equivalent to 09:00–15:30 KST.
 // Imported bars are deliberately limited to the declared 1-minute grid and KST regular session.
 function aggregate(rows,tf,asOf=Infinity){
  if(!frames.includes(tf))throw Error('지원하지 않는 시간봉');if(resolution(rows)==='D')return aggregateDaily(rows,tf,asOf);
  let result=[],current=null;
  for(const b of rows){if(b.t+minute>asOf)break;
   const day=Math.floor(b.t/86400000)*86400000,dt=new Date(day),m=(b.t-day)/minute;
   if(!Number.isInteger(m)||m<0||m>=390||dt.getUTCDay()===0||dt.getUTCDay()===6)throw Error('정규장 1분봉만 지원 (KST 09:00–15:29, 평일)');
   let key,end,expected;
   if(tf==='M'){key=Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth(),1);end=Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth()+1,1);expected=390*weekdayCount(key,end);let d=end-86400000;while([0,6].includes(new Date(d).getUTCDay()))d-=86400000;end=d+390*minute;}
   else if(tf==='W'){key=day-((dt.getUTCDay()+6)%7)*86400000;end=key+7*86400000;expected=1950;end=key+4*86400000+390*minute;}
   else if(tf==='D'){key=day;end=day+390*minute;}
   else{const n=Number(tf);key=day+Math.floor(m/n)*n*minute;end=Math.min(key+n*minute,day+390*minute);}
   if(!current||current.t!==key){if(current)result.push(current);current={...b,t:key,end,expected:expected??(end-key)/minute,observations:1,last:b.t};}
   else{current.h=Math.max(current.h,b.h);current.l=Math.min(current.l,b.l);current.c=b.c;current.v=current.v===null||b.v===null?null:current.v+b.v;current.observations++;current.last=b.t;}
  }if(current)result.push(current);
  const cutoff=Math.min(asOf,(rows.at(-1)?.t??0)+minute);
  return result.map(b=>({...b,partial:b.end>cutoff||b.observations!==b.expected}));
 }
 function parse(text,kind){
  let rows;
  const number=x=>{if(typeof x==='number')return x;if(typeof x!=='string'||!x.trim())return NaN;return Number(x);};
  if(kind==='json')rows=JSON.parse(text);
  else{const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/),headers=lines.shift().split(',').map(x=>x.trim().toLowerCase());
   if(!['timestamp','open','high','low','close'].every(k=>headers.includes(k))||new Set(headers).size!==headers.length)throw Error('CSV 헤더 오류');
   rows=lines.map((line,i)=>{const v=line.split(',');if(v.length!==headers.length)throw Error('CSV 행 '+(i+2)+' 열 수 오류');return Object.fromEntries(headers.map((h,j)=>[h,v[j].trim()]));});
  }
  if(!Array.isArray(rows)||rows.length>limit)throw Error('배열 또는 행 수 오류');
  return validate(rows.map(b=>{const stamp=b.timestamp;return {t:typeof stamp==='string'&&/T.*(?:Z|[+-]\d\d:\d\d)$/.test(stamp)?Date.parse(stamp):NaN,o:number(b.open),h:number(b.high),l:number(b.low),c:number(b.close),v:b.volume===null||b.volume===undefined||b.volume===''?null:number(b.volume)};}));
 }
 const rolling=(v,n,f)=>v.map((_,i)=>{if(i<n-1)return null;const w=v.slice(i-n+1,i+1);return w.every(finite)?f(w):null;});
 const mean=w=>w.reduce((a,b)=>a+b,0)/w.length;
 const deviation=w=>{const m=mean(w);return Math.sqrt(mean(w.map(v=>(v-m)**2)));};
 function indicator(id,b,n,legacy){
  if(!Number.isInteger(n)||n<2||n>200)throw Error('기간 2–200');
  const c=b.map(x=>x.c),h=b.map(x=>x.h),l=b.map(x=>x.l),v=b.map(x=>x.v),typ=b.map(x=>(x.h+x.l+x.c)/3),map=(a,f)=>a.map((x,i)=>finite(x)?f(x,i):null),join=(a,z,f)=>a.map((x,i)=>finite(x)&&finite(z[i])?f(x,z[i]):null);
  const sma=(x,p=n)=>legacy.sma(x,p),ema=(x,p=n)=>legacy.ema(x,p),wma=(x,p=n)=>rolling(x,p,w=>w.reduce((a,x,i)=>a+x*(i+1),0)/(p*(p+1)/2));
  const compat=b.map(x=>({...x,day:Math.floor(x.t/86400000)}));
  // Missing volume must not change previously calculated values. Cumulative series reset at gaps.
  const cumulative=(contribution)=>{let sum=0;return b.map((x,i)=>{const y=contribution(x,i);if(!finite(y)){sum=0;return null;}sum+=y;return sum;});};
  switch(id){
   case 'KAMA':{let prev=null;return c.map((x,i)=>{if(i<n)return null;let noise=0;for(let j=i-n+1;j<=i;j++)noise+=Math.abs(c[j]-c[j-1]);const er=noise?Math.abs(x-c[i-n])/noise:0,sc=(er*(2/3-2/31)+2/31)**2;prev=(prev??c[i-1])+sc*(x-(prev??c[i-1]));return prev;});}
   case 'MFI':{const pos=typ.map((x,i)=>i&&v[i]!==null?(x>typ[i-1]?x*v[i]:0):null),neg=typ.map((x,i)=>i&&v[i]!==null?(x<typ[i-1]?x*v[i]:0):null);return join(sma(pos),sma(neg),(p,q)=>p+q===0?50:q===0?100:p===0?0:100*(p/(p+q)));}
   case 'TSI':{const d=c.map((x,i)=>i?x-c[i-1]:null),abs=d.map(x=>x===null?null:Math.abs(x));return join(ema(ema(d,n),Math.max(2,Math.round(n/2))),ema(ema(abs,n),Math.max(2,Math.round(n/2))),(x,y)=>y?100*x/y:null);}
   case 'Keltner upper':return join(ema(c),legacy.atrAndAdx(compat,n).atr,(x,y)=>x+2*y);
   case 'Keltner lower':return join(ema(c),legacy.atrAndAdx(compat,n).atr,(x,y)=>x-2*y);
   case 'Parabolic SAR':{let sar=null,ep=null,af=.02,bull=true;return b.map((x,i)=>{if(i===0)return null;if(i===1){bull=x.c>=b[0].c;sar=bull?Math.min(b[0].l,x.l):Math.max(b[0].h,x.h);ep=bull?Math.max(b[0].h,x.h):Math.min(b[0].l,x.l);return sar;}let next=sar+af*(ep-sar);if(bull){next=Math.min(next,b[i-1].l,b[i-2].l);if(x.l<next){bull=false;next=ep;ep=x.l;af=.02;}else if(x.h>ep){ep=x.h;af=Math.min(.2,af+.02);}}else{next=Math.max(next,b[i-1].h,b[i-2].h);if(x.h>next){bull=true;next=ep;ep=x.h;af=.02;}else if(x.l<ep){ep=x.l;af=Math.min(.2,af+.02);}}sar=next;return sar;});}
   case 'Supertrend':{const atr=legacy.atrAndAdx(compat,n).atr;let upper=null,lower=null,bull=false;return b.map((x,i)=>{if(!finite(atr[i]))return null;const mid=(x.h+x.l)/2,u=mid+3*atr[i],l=mid-3*atr[i],pu=upper,pl=lower;upper=pu===null||u<pu||b[i-1].c>pu?u:pu;lower=pl===null||l>pl||b[i-1].c<pl?l:pl;if(pu===null)bull=false;else if(bull&&x.c<lower)bull=false;else if(!bull&&x.c>upper)bull=true;return bull?lower:upper;});}
   case 'SMA':return sma(c);case 'EMA':return ema(c);case 'WMA':return wma(c);
   case 'HMA':return wma(join(wma(c,Math.max(1,Math.floor(n/2))),wma(c),(a,z)=>2*a-z),Math.max(1,Math.round(Math.sqrt(n))));
   case 'DEMA':{let a=ema(c);return join(a,ema(a),(x,y)=>2*x-y);}
   case 'TEMA':{let a=ema(c),z=ema(a),d=ema(z);return join(join(a,z,(x,y)=>3*x-3*y),d,(x,y)=>x+y);}
   case 'MACD':return legacy.macd(c).line;case 'RSI':return legacy.rsi(c,n);
   case 'ADX':return legacy.atrAndAdx(compat,n).adx;case 'DI+':return legacy.atrAndAdx(compat,n).plus;case 'DI-':return legacy.atrAndAdx(compat,n).minus;
   case 'ATR':return legacy.atrAndAdx(compat,n).atr;case 'ATR%':return legacy.atrAndAdx(compat,n).pct;
   case 'Stochastic':return legacy.stoch(compat,n).k;
   case 'Stoch RSI':return rolling(legacy.rsi(c,n),n,w=>{const lo=Math.min(...w),hi=Math.max(...w);return hi===lo?null:100*(w.at(-1)-lo)/(hi-lo);});
   case 'ROC':return c.map((x,i)=>i<n?null:100*(x/c[i-n]-1));
   case 'Momentum':return c.map((x,i)=>i<n?null:x-c[i-n]);
   case 'CCI':return rolling(typ,n,w=>{const m=mean(w),d=mean(w.map(x=>Math.abs(x-m)));return d?(w.at(-1)-m)/(.015*d):null;});
   case 'Williams %R':return c.map((x,i)=>{if(i<n-1)return null;const hi=Math.max(...h.slice(i-n+1,i+1)),lo=Math.min(...l.slice(i-n+1,i+1));return hi===lo?null:-100*(hi-x)/(hi-lo);});
   case 'StdDev':return rolling(c,n,deviation);
   case 'Historical volatility':return rolling(c.map((x,i)=>i?Math.log(x/c[i-1]):null),n,w=>100*deviation(w));
   case 'BB upper':return legacy.bollinger(c,n).top;case 'BB lower':return legacy.bollinger(c,n).bottom;
   case 'BB width':{let a=legacy.bollinger(c,n);return a.mid.map((x,i)=>finite(x)&&x!==0?100*(a.top[i]-a.bottom[i])/x:null);}
   case 'BB %B':{let a=legacy.bollinger(c,n);return a.mid.map((x,i)=>finite(x)&&a.top[i]!==a.bottom[i]?(c[i]-a.bottom[i])/(a.top[i]-a.bottom[i]):null);}
   case 'Donchian high':return rolling(h,n,w=>Math.max(...w));case 'Donchian low':return rolling(l,n,w=>Math.min(...w));
   case 'Volume':return v;case 'Volume MA':return sma(v);
   case 'OBV':return cumulative((x,i)=>x.v===null?null:i===0||b[i-1].v===null?0:Math.sign(x.c-b[i-1].c)*x.v);
   case 'CMF':return join(sma(b.map(x=>x.v===null?null:x.h===x.l?0:(2*x.c-x.h-x.l)/(x.h-x.l)*x.v)),sma(v),(x,y)=>y?x/y:null);
   case 'VWAP':{if(b.some(x=>x.resolution==='D'||(Number.isFinite(x.end)&&x.end-x.t>=390*minute)))return b.map(()=>null);let sum=0,vol=0,day=null,gap=false;return compat.map(x=>{if(x.day!==day){day=x.day;sum=0;vol=0;gap=false;}if(x.v===null)gap=true;if(gap)return null;sum+=(x.h+x.l+x.c)/3*x.v;vol+=x.v;return vol?sum/vol:null;});}
   case 'AD line':return cumulative(x=>x.v===null?null:x.h===x.l?0:(2*x.c-x.h-x.l)/(x.h-x.l)*x.v);
   default:throw Error('지원하지 않는 지표');
  }
 }
 const indicators=['KAMA','MFI','TSI','Keltner upper','Keltner lower','Parabolic SAR','Supertrend','SMA','EMA','WMA','HMA','DEMA','TEMA','MACD','RSI','ADX','DI+','DI-','ATR','ATR%','Stochastic','Stoch RSI','ROC','Momentum','CCI','Williams %R','StdDev','Historical volatility','BB upper','BB lower','BB width','BB %B','Donchian high','Donchian low','Volume','Volume MA','OBV','CMF','VWAP','AD line'];
 function transform(bars,type,brick=1){
  if(type==='Heikin-Ashi'){let prev=null;return bars.map(b=>{const c=(b.o+b.h+b.l+b.c)/4,o=prev?(prev.o+prev.c)/2:(b.o+b.c)/2;return prev={...b,o,c,h:Math.max(b.h,o,c),l:Math.min(b.l,o,c)};});}
  if(type==='Renko'){if(!finite(brick)||brick<=0)throw Error('벽돌 크기 오류');let p=bars[0]?.c,out=[];for(const b of bars){const count=Math.floor(Math.abs(b.c-p)/brick);if(count>10000||out.length+count>100000)throw Error('렌코 표시 제한');for(let i=0;i<count;i++){const o=p;p+=Math.sign(b.c-p)*brick;out.push({...b,o,c:p,h:Math.max(o,p),l:Math.min(o,p),v:null});}}return out;}
  return bars;
 }
 function commentary(b,legacy){
  const closed=b.filter(x=>!x.partial),last=closed.at(-1),prev=closed.at(-2);if(!last||!prev)return ['확정 봉 부족'];
  const avg=indicator('SMA',closed,20,legacy).at(-1),rsi=indicator('RSI',closed,14,legacy).at(-1),adx=indicator('ADX',closed,14,legacy).at(-1),atr=indicator('ATR',closed,14,legacy).at(-1),vol=indicator('Volume MA',closed,20,legacy).at(-1);
  return ['확정 봉 기준 '+new Date(last.t).toISOString(),finite(avg)?'종가 '+last.c.toFixed(2)+' / SMA20 '+avg.toFixed(2)+' · '+(last.c>avg?'평균 위':last.c<avg?'평균 아래':'평균과 동일'):'SMA20 준비 기간',finite(rsi)?'RSI14 '+rsi.toFixed(1)+' · 극단값도 반전을 보장하지 않음':'RSI 준비 기간',finite(adx)?'ADX14 '+adx.toFixed(1)+' · 방향이 아닌 강도':'ADX 준비 기간',finite(atr)?'ATR14 '+atr.toFixed(3)+' · 변동 범위':'ATR 준비 기간',finite(vol)&&finite(last.v)?'거래량 / 평균 '+(vol? (last.v/vol).toFixed(2):'계산 불가'):'거래량 근거 부족','이전 확정 종가 대비 '+(last.c-prev.c).toFixed(2)+' · 상충 근거와 지지·저항은 별도 확인','미래 가격·수익을 예측하지 않습니다.'];
 }
 return {frames,scenarios,validate,synthetic,dailySeries,resolution,aggregate,parse,indicators,indicator,transform,commentary};
}
export const observatory=observatoryCore();
