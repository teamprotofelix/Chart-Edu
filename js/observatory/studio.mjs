
import {observatory as O} from './core.mjs';
import {createDrawingController} from './drawings.mjs';
import {analysis as A} from './analysis.mjs';
import {initExtras} from './extras.mjs';
import {importWizard} from './importer.mjs';
import {observedEnd} from './daily.mjs';
import {datasetOperation} from './dataset-store.mjs';
const root=document.querySelector('#observatory');
const $=id=>root.querySelector('#obs-'+id);
const options=(el,values)=>values.forEach((v,i)=>{const o=document.createElement('option');o.value=Array.isArray(v)?v[0]:v;o.textContent=Array.isArray(v)?v[1]:v;el.append(o);});
options($('scenario'),O.scenarios.map((x,i)=>[i,x]));options($('frame'),O.frames);options($('type'),['Candlestick','Line','OHLC','Area','Heikin-Ashi','Renko']);options($('indicator'),O.indicators);$('frame').value='15';$('indicator').value='SMA';
let rows=O.synthetic(),source='합성 데이터 · 가상 평일 정규장',offset=0,span=100,drag=null,pointers=new Map(),pinch=null;
const canv=$('canvas'),ctx=canv.getContext('2d');
const drawings=createDrawingController(root,canv,render);
const extras=initExtras(root,{O,A,getRows:()=>rows,getDrawing:()=>drawings.getSelected(),onCross:t=>{if(!lastView?.b.length)return;const i=lastView.b.findIndex(b=>b.t<=t&&observedEnd(b)>=t);if(i>=0){cross=i;render();}},apply:(p)=>{if(p.scenario!==undefined){$('scenario').value=String(p.scenario);$('seed').value=String(p.seed??123);$('dataset-kind').value='minute';rows=O.synthetic(p.scenario,p.seed??123);source='합성 데이터 · 가상 평일 정규장';}if(p.frame)$('frame').value=p.frame;if(p.indicator)$('indicator').value=p.indicator;if(p.type)$('type').value=p.type;if(p.period)$('period').value=p.period;reset();}});
let cache=null,analysisCache=null,scheduled=false,cross=null,lastView=null;
function scheduleRender(){if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;render();});}}
function chartData(){const tf=$('frame').value,type=$('type').value,id=$('indicator').value,n=Number($('period').value);if(cache?.rows===rows&&cache.tf===tf&&cache.type===type&&cache.id===id&&cache.n===n)return cache;const raw=O.aggregate(rows,tf),data=O.transform(raw,type,1),values=id==='VWAP'&&['D','W','M'].includes(tf)?raw.map(()=>null):O.indicator(id,raw,n,window.ATLAS_MATH);return cache={rows,tf,type,id,n,raw,data,values};}
function render(){
 try{
 drawings.reset(rows);
 const {tf,type,id,n,raw,data,values}=chartData(),last=Math.max(0,data.length-offset),first=Math.max(0,last-span),b=data.slice(first,last);
 const info=$('source');info.textContent=source+' · '+raw.length+' 집계 봉 · '+raw.filter(x=>x.partial).length+' 미완성/결손 후보 · '+(type==='Renko'?'종가 기준 1단위 벽돌, 1벽돌 반전 가정; 봉 내부 경로·거래량 미복원':type==='Heikin-Ashi'?'변환 가격 (실제 체결가 아님)':'원본 집계 가격');
 const width=Math.max(260,canv.clientWidth),height=410,dpr=Math.min(2,devicePixelRatio||1);canv.width=width*dpr;canv.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
 const css=getComputedStyle(root),fg=css.getPropertyValue('--obs-fg').trim(),bg=css.getPropertyValue('--obs-bg').trim();ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);ctx.font='12px system-ui';ctx.fillStyle=fg;
 if(!b.length){lastView=null;ctx.fillText('표시할 봉이 없습니다',18,30);$('summary').textContent='표시 데이터 없음';$('analysis').replaceChildren();drawings.paint(ctx,{b,disabled:true});extras.update([],0,tf);return;}
 let lo=Math.min(...b.map(x=>x.l)),hi=Math.max(...b.map(x=>x.h));if(hi===lo){hi*=1.001;lo*=.999;}
 const logarithmic=$('scale').value==='log',a=logarithmic?Math.log(lo):lo,z=logarithmic?Math.log(hi):hi;
 const left=56,right=width-12,step=(right-left)/b.length,X=i=>left+(i+.5)*step,Y=p=>20+(z-(logarithmic?Math.log(p):p))/(z-a)*220,inverse=y=>logarithmic?Math.exp(z-(y-20)/220*(z-a)):z-(y-20)/220*(z-a);lastView={b,left,right,step};
 ctx.strokeStyle=fg;ctx.globalAlpha=.18;for(let i=0;i<=4;i++){const y=20+i*55;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();}ctx.globalAlpha=1;
 for(let i=0;i<=4;i++)ctx.fillText(inverse(20+i*55).toFixed(2),4,24+i*55);
 if(type==='Line'||type==='Area'){ctx.beginPath();b.forEach((x,i)=>i?ctx.lineTo(X(i),Y(x.c)):ctx.moveTo(X(i),Y(x.c)));ctx.strokeStyle='#c78b25';ctx.lineWidth=2;ctx.stroke();if(type==='Area'){ctx.lineTo(X(b.length-1),240);ctx.lineTo(X(0),240);ctx.closePath();ctx.fillStyle='#c78b2540';ctx.fill();}}
 else b.forEach((x,i)=>{const up=x.c>=x.o,xx=X(i);ctx.strokeStyle=ctx.fillStyle=up?'#dc4141':'#387dd7';ctx.lineWidth=1;ctx.setLineDash(x.partial?[2,2]:[]);ctx.beginPath();ctx.moveTo(xx,Y(x.h));ctx.lineTo(xx,Y(x.l));ctx.stroke();if(type==='OHLC'){ctx.beginPath();ctx.moveTo(xx-step*.3,Y(x.o));ctx.lineTo(xx,Y(x.o));ctx.moveTo(xx,Y(x.c));ctx.lineTo(xx+step*.3,Y(x.c));ctx.stroke();}else ctx.fillRect(xx-step*.31,Math.min(Y(x.o),Y(x.c)),Math.max(1,step*.62),Math.max(1,Math.abs(Y(x.o)-Y(x.c))));ctx.setLineDash([]);});
 drawings.paint(ctx,{b,full:data,first,left,right,step,Y,inverse,hi,lo,disabled:type==='Renko'});
 const maxV=Math.max(1,...b.map(x=>x.v??0));b.forEach((x,i)=>{if(x.v!==null){ctx.fillStyle='#7895b4';ctx.fillRect(X(i)-step*.3,300-48*x.v/maxV,step*.6,48*x.v/maxV);}});
 ctx.fillStyle=fg;ctx.fillText('거래량',4,270);
 
 const displayed=type==='Renko'?[]:values.slice(first,last),valid=displayed.filter(Number.isFinite);
 ctx.fillText(id,4,335);if(valid.length){const min=Math.min(...valid),max=Math.max(...valid),y=v=>390-(v-min)/(max-min||1)*64;ctx.strokeStyle='#c78b25';ctx.beginPath();let started=false;displayed.forEach((v,i)=>{if(!Number.isFinite(v)){started=false;return;}if(started)ctx.lineTo(X(i),y(v));else ctx.moveTo(X(i),y(v));started=true;});ctx.stroke();ctx.fillStyle=fg;ctx.fillText(valid.at(-1).toFixed(2),4,355);}
 if(cross!==null){const i=Math.min(b.length-1,Math.max(0,cross)),q=b[i];ctx.save();ctx.strokeStyle=fg;ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(X(i),20);ctx.lineTo(X(i),390);ctx.moveTo(left,Y(q.c));ctx.lineTo(right,Y(q.c));ctx.stroke();ctx.restore();$('cross-info').textContent=new Date(q.t).toISOString()+' · O '+q.o.toFixed(2)+' H '+q.h.toFixed(2)+' L '+q.l.toFixed(2)+' C '+q.c.toFixed(2)+' V '+(q.v??'없음');}else $('cross-info').textContent='십자선 모드에서 봉을 터치하거나 방향키로 탐색합니다.';
 const selected=b.at(-1);$('summary').textContent='마지막 표시 봉 · '+new Date(selected.t).toISOString()+(selected.partial?' · 미완성/결손 후보':' · 확정')+' · O '+selected.o.toFixed(2)+' / H '+selected.h.toFixed(2)+' / L '+selected.l.toFixed(2)+' / C '+selected.c.toFixed(2)+' / V '+(selected.v??'없음');
 const prefix=type==='Renko'?raw.filter(x=>x.t<=selected.t):raw.slice(0,last); const analysisKey=[rows,tf,prefix.at(-1)?.t,prefix.length];if(!analysisCache||analysisKey.some((x,i)=>x!==analysisCache.key[i])){const sample=prefix.slice(-2000),s=A.structure(sample);analysisCache={key:analysisKey,lines:[...O.commentary(sample,window.ATLAS_MATH),'최근 최대 2,000개 집계 봉 기준 시장 구조', '시장 구조: '+s.direction,...A.regime(sample,O,window.ATLAS_MATH),...s.breaks,...s.candidates.map(z=>(z.type==='high'?'저항':'지지')+' 후보 '+z.lo.toFixed(2)+'–'+z.hi.toFixed(2)+' · '+z.count+'회')]};} $('analysis').replaceChildren(...[...analysisCache.lines].map(x=>{const li=document.createElement('li');li.textContent=x;return li;}));$('status').textContent=type==='Renko'?'렌코와 원본 지표의 시간축 차이로 지표 선을 숨겼습니다.':tf==='D'||tf==='W'||tf==='M'?'장기 봉에서는 세션 VWAP을 계산하지 않습니다.':'가격·지표는 별도 축입니다. 미완성 봉은 해설에서 제외합니다.';
 extras.update(prefix.slice(-2000),observedEnd(selected),tf,cross===null?null:observedEnd(b[Math.min(b.length-1,Math.max(0,cross))]));
 }catch(e){$('status').textContent=e.message;}
}
function reset(){const daily=O.resolution(rows)==='D';for(const opt of $('frame').options)opt.disabled=daily&&!['D','W','M'].includes(opt.value);if($('frame').selectedOptions[0]?.disabled)$('frame').value='D';offset=0;span=100;cross=null;$('period').disabled=['MACD','Volume','OBV','VWAP','AD line','Parabolic SAR'].includes($('indicator').value);render();}
$('scenario').addEventListener('change',()=>{ $('regenerate').click(); });
$('regenerate').addEventListener('click',()=>{try{const daily=$('dataset-kind').value==='daily';rows=daily?O.dailySeries(Number($('scenario').value),Number($('seed').value)):O.synthetic(Number($('scenario').value),Number($('seed').value));source=daily?'합성 데이터 · 독립 5년 일봉 (가상 평일)':'합성 데이터 · 가상 평일 정규장';reset();}catch(e){$('status').textContent=e.message;}});
for(const name of ['frame','type','indicator','period'])$(name).addEventListener('change',()=>{ $('period').disabled=['MACD','Volume','OBV','VWAP','AD line','Parabolic SAR'].includes($('indicator').value);reset();});
$('older').addEventListener('click',()=>{offset=Math.min(Math.max(0,chartData().data.length-1),offset+Math.floor(span/2));render();});
$('newer').addEventListener('click',()=>{offset=Math.max(0,offset-Math.floor(span/2));render();});
$('zoom-in').addEventListener('click',()=>{span=Math.max(10,Math.floor(span*.75));render();});$('zoom-out').addEventListener('click',()=>{span=Math.min(500,Math.ceil(span*1.3));render();});$('reset').addEventListener('click',reset);
canv.addEventListener('pointerdown',e=>{if(drawings.handle(e))return;if($('cross').checked&&lastView){const x=e.clientX-canv.getBoundingClientRect().left;cross=Math.max(0,Math.min(lastView.b.length-1,Math.floor((x-lastView.left)/lastView.step)));render();return;}canv.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e.clientX);if(pointers.size===1)drag={x:e.clientX,offset};if(pointers.size===2){let v=[...pointers.values()];pinch={d:Math.max(1,Math.abs(v[0]-v[1])),span};}});
canv.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,e.clientX);if(pointers.size===2&&pinch){let v=[...pointers.values()];span=Math.min(500,Math.max(10,Math.round(pinch.span*pinch.d/Math.max(1,Math.abs(v[0]-v[1])))));scheduleRender();}else if(drag&&!pinch){offset=Math.min(Math.max(0,chartData().data.length-1),Math.max(0,drag.offset+Math.round((e.clientX-drag.x)*span/canv.clientWidth)));scheduleRender();}});
for(const name of ['pointerup','pointercancel','lostpointercapture'])canv.addEventListener(name,e=>{pointers.delete(e.pointerId);if(!pointers.size){drag=null;pinch=null;}});
importWizard(root,O,(parsed,name)=>{$('dataset-kind').value='minute';rows=parsed;source='사용자 파일 · '+name+' · 출처/수정주가 미확인';reset();});
$('export').addEventListener('click',()=>{const a=document.createElement('a');a.download='chart-atlas-observatory.png';a.href=canv.toDataURL('image/png');a.click();});
$('scale').onchange=()=>render();$('cross').onchange=()=>{cross=null;render();};
 canv.addEventListener('keydown',e=>{if(!lastView||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();cross=Math.max(0,Math.min(lastView.b.length-1,(cross??lastView.b.length-1)+(e.key==='ArrowLeft'?-1:1)));render();});
 $('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen();}catch(e){$('status').textContent='전체 화면을 지원하지 않는 환경입니다.';}};
 $('dataset-save').onclick=async()=>{try{await datasetOperation('write',{schema:1,rows,source});$('dataset-status').textContent='현재 데이터셋 기기 저장 완료';}catch(e){$('dataset-status').textContent=e.message;}};
 $('dataset-load').onclick=async()=>{try{const saved=await datasetOperation('read');if(!saved||saved.schema!==1||typeof saved.source!=='string')throw Error('저장 데이터 없음');const next=O.validate(saved.rows);O.aggregate(next,O.resolution(next)==='D'?'D':'1');if(!confirm('현재 시장 데이터와 표시 중인 작도를 저장 데이터로 전환할까요?'))return;rows=next;source=saved.source;$('dataset-kind').value=O.resolution(rows)==='D'?'daily':'minute';reset();$('dataset-status').textContent='저장 데이터셋 복원 완료';}catch(e){$('dataset-status').textContent=e.message;}};
 $('dataset-delete').onclick=async()=>{if(!confirm('기기에 저장한 시장 데이터셋을 삭제합니까?'))return;try{await datasetOperation('delete');$('dataset-status').textContent='저장 데이터셋 삭제 완료';}catch(e){$('dataset-status').textContent=e.message;}};
 const observer=new ResizeObserver(()=>render());observer.observe(canv);
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});render();

// Strategy library sends the exact deterministic teaching dataset, not a live signal.
document.addEventListener('atlas-strategy-preset',e=>{try{const p=e.detail;if(!p||!['15','D'].includes(p.frame)||!O.indicators.includes(p.indicator))throw Error('전략 프리셋 오류');const daily=p.frame==='D',next=daily?O.dailySeries(p.scenario,p.seed,1):O.synthetic(p.scenario,p.seed,5);$('scenario').value=String(p.scenario);$('seed').value=String(p.seed);$('dataset-kind').value=daily?'daily':'minute';$('frame').value=p.frame;$('indicator').value=p.indicator;rows=next;source='전략 교육용 합성 데이터 · seed '+p.seed;reset();}catch(e){$('status').textContent=e.message;}});
