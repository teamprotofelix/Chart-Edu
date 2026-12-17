// Causal educational metrics on complete 15-minute synthetic KST sessions.
// Pattern rules are explicit simplified definitions, not universal technical standards.
export const metricIds=['MA deviation %','Channel width %','Channel support','Retest level','Fib 38.2','Fib 61.8','Swing low','Swing high','Higher lows','Double bottom neck','Head shoulders neck','Bull divergence','Structure turn','Bull engulfing','Session gap %','Session open','Previous close','Volatility trigger','Opening high','Opening low','Relative slot volume','Minutes into session','Near high %','Tenkan','Kijun','Cloud A','Cloud B','Intraday turn'];
const finite=Number.isFinite,day=86400000,minute=60000,mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
const maxH=x=>Math.max(...x.map(b=>b.h)),minL=x=>Math.min(...x.map(b=>b.l));
const mid=x=>(maxH(x)+minL(x))/2;
const valid=w=>w.length>0&&w.every(b=>!b.partial&&['o','h','l','c'].every(k=>finite(b[k])));
function windowAt(b,i,n){return i>=n-1?b.slice(i-n+1,i+1):[];}
function swings(b,i,n,field){const from=Math.max(2,i-n+1),out=[];for(let j=from;j<=i-2;j++){const w=b.slice(j-2,j+3);if(!valid(w))continue;const value=b[j][field];if(w.every((x,k)=>k===2||(field==='l'?value<x.l:value>x.h)))out.push({j,value});}return out;}
const dayOf=b=>Math.floor(b.t/day);
function session(b,i){const current=dayOf(b[i]);let start=i;while(start>0&&dayOf(b[start-1])===current)start--;let prev=start-1,first=prev;while(first>0&&dayOf(b[first-1])===dayOf(b[prev]))first--;const previous=prev>=0?b.slice(first,prev+1):[];return {start,previous,now:b.slice(start,i+1)};}
function fullSession(w){return w.length===26&&w.every((x,k)=>x.t%day===k*15*minute&&x.end-x.t===15*minute)&&valid(w);}
export function metricSeries(id,b,n,legacy){
 if(!metricIds.includes(id))throw Error('지원하지 않는 교육 지표');
 const rs=id==='Bull divergence'?legacy.rsi(b.map(x=>x.c),14):null;
 return b.map((x,i)=>{
  if(x.partial||!valid([x]))return null;
  const w=windowAt(b,i,n),past=windowAt(b,i-1,n),ok=valid(w)&&w.length===n,prior=valid(past)&&past.length===n;
  if(id==='MA deviation %')return ok?100*(x.c/mean(w.map(z=>z.c))-1):null;
  if(id==='Channel width %')return ok?100*(maxH(w)-minL(w))/mean(w.map(z=>z.c)):null;
  if(id==='Near high %')return prior?100*(x.c/maxH(past)-1):null;
  if(id==='Tenkan'||id==='Kijun'){const z=windowAt(b,i,id==='Tenkan'?9:26);return z.length===(id==='Tenkan'?9:26)&&valid(z)?mid(z):null;}
  if(id==='Cloud A'||id==='Cloud B'){const j=i-26,a=windowAt(b,j,9),z=windowAt(b,j,id==='Cloud A'?26:52);if(a.length!==9||z.length!==(id==='Cloud A'?26:52)||!valid(a)||!valid(z))return null;return id==='Cloud A'?(mid(a)+mid(z))/2:mid(z);}
  if(['Session gap %','Session open','Previous close','Volatility trigger','Opening high','Opening low','Relative slot volume','Minutes into session','Intraday turn'].includes(id)){
   if(x.end-x.t!==15*minute||x.t%day>=390*minute)return null;
   const {start,previous,now}=session(b,i);if(!valid(now)||now[0].t%day!==0||now.some((z,k)=>z.t%day!==k*15*minute))return null;
   if(id==='Session open')return now[0].o;
   if(id==='Minutes into session')return (x.end%day)/minute;
   if(id==='Opening high'||id==='Opening low')return now.length>2?(id==='Opening high'?maxH(now.slice(0,2)):minL(now.slice(0,2))):null;
   if(id==='Relative slot volume'){const vols=b.slice(0,start).filter(z=>z.t%day===x.t%day&&!z.partial).slice(-3).map(z=>z.v);return vols.length===3&&vols.every(finite)&&finite(x.v)&&mean(vols)>0?x.v/mean(vols):null;}
   if(id==='Intraday turn'){const z=swings(b,i,Math.min(n,now.length),'l').filter(p=>p.j>=start),h=swings(b,i,Math.min(n,now.length),'h').filter(p=>p.j>=start);return z.length>=2&&h.length>=1?Number(z.at(-1).value>z.at(-2).value&&x.c>h.at(-1).value):null;}
   if(!fullSession(previous))return null;
   const close=previous.at(-1).c;
   if(id==='Previous close')return close;
   if(id==='Session gap %')return 100*(now[0].o/close-1);
   return now[0].o+(maxH(previous)-minL(previous))*.5;
  }
  if(id==='Bull engulfing'){if(i<3||!valid(b.slice(i-3,i+1)))return null;const p=b[i-2],q=b[i-1];return Number(b[i-3].c>p.c&&p.c<p.o&&q.c>q.o&&q.o<=p.c&&q.c>=p.o&&x.c>q.h);}
  const lows=swings(b,i,n,'l'),highs=swings(b,i,n,'h'),a=lows.at(-2),z=lows.at(-1),h=highs.at(-1);
  if(id==='Swing low')return z?.value??null;
  if(id==='Swing high')return h?.value??null;
  if(id==='Higher lows')return a&&z?Number(z.value>a.value):null;
  if(id==='Channel support'){return a&&z&&z.value>a.value?z.value+(z.value-a.value)/(z.j-a.j)*(i-z.j):null;}
  if(id==='Retest level'){// Frozen resistance from bars preceding a prior confirmed breakout.
   for(let k=i-1;k>=Math.max(n,i-8);k--){const base=b.slice(k-n,k);if(valid(base)&&b[k].c>maxH(base)&&b[k-1].c<=maxH(base))return maxH(base);}return null;
  }
  if(id==='Fib 38.2'||id==='Fib 61.8'){const lo=h&&lows.filter(p=>p.j<h.j).at(-1);return lo&&h.value>lo.value?h.value-(h.value-lo.value)*(id==='Fib 38.2'?.382:.618):null;}
  if(id==='Double bottom neck'){if(!a||!z||Math.abs(z.value/a.value-1)>.012)return null;const between=b.slice(a.j+1,z.j);return valid(between)&&maxH(between)>Math.max(a.value,z.value)*1.003?maxH(between):null;}
  if(id==='Head shoulders neck'){const [l,m,r]=highs.slice(-3);if(!l||!m||!r||m.value<=Math.max(l.value,r.value)*1.003||Math.abs(l.value/r.value-1)>.02)return null;const x1=b.slice(l.j+1,m.j),x2=b.slice(m.j+1,r.j);if(!valid(x1)||!valid(x2))return null;return (minL(x1)+minL(x2))/2;}
  if(id==='Bull divergence')return a&&z&&finite(rs[a.j])&&finite(rs[z.j])?Number(z.value<a.value&&rs[z.j]>rs[a.j]):null;
  if(id==='Structure turn'){const prev=highs.at(-2);return a&&z&&prev&&h?Number(z.value>a.value&&h.value<prev.value&&x.c>h.value):null;}
  return null;
 });
}
