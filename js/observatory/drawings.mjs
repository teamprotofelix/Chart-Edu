
export const tools=[
 ['trend','추세선',2],['horizontal','수평선',1],['vertical','수직선',1],['ray','반직선',2],['extended','연장선',2],['channel','평행 채널',3],['rectangle','사각형',2],['zone','가격 영역',2],['fib','피보나치 되돌림',2],['extension','피보나치 확장',3],['price','가격 변화 측정',2],['date','시간 변화 측정',2],['risk','손익비 측정',3],['arrow','화살표',2],['text','메모',1]
];
const lookup=new Map(tools.map(x=>[x[0],x]));
export function validateDrawings(items){
 if(!Array.isArray(items)||items.length>200)throw Error('작도 객체 최대 200개');
 return items.map(x=>{
  const kind=lookup.get(x?.kind);
  if(!kind||!Array.isArray(x.points)||x.points.length!==kind[2]||!x.points.every(p=>Number.isSafeInteger(p?.t)&&Math.abs(p.t)<=8.64e15&&Number.isFinite(p?.p)&&p.p>0&&p.p<=1e12)||typeof x.label!=='string'||x.label.length>120||!/^#[0-9a-f]{6}$/i.test(x.color)||typeof x.locked!=='boolean'||typeof x.hidden!=='boolean')throw Error('잘못된 작도 객체');
  return {kind:x.kind,points:x.points.map(p=>({t:p.t,p:p.p})),label:x.label,color:x.color,locked:x.locked,hidden:x.hidden};
 });
}
export function createDrawingController(root,canvas,render,prefix="obs-d-",sessionOnly=false){
 const $=id=>root.querySelector('#'+prefix+id),copy=v=>JSON.parse(JSON.stringify(v));
 let dataset=null,items=[],undo=[],redo=[],draft=[],view=null,selected=-1;
 const datasets=new WeakMap();const hashCache=new WeakMap();
 const mode=$('mode'),list=$('objects'),status=$('status');
 for(const [id,label] of tools){let o=document.createElement('option');o.value=id;o.textContent=label;mode.append(o);}
 function refresh(){
  list.replaceChildren(new Option('선택 없음','-1'),...items.map((x,i)=>new Option((i+1)+'. '+lookup.get(x.kind)[1]+(x.locked?' 🔒':'')+(x.hidden?' (숨김)':''),String(i))));
  selected=Math.min(selected,items.length-1);list.value=String(selected);
  const item=items[selected];$('anchor').replaceChildren(...Array.from({length:item?.points.length??0},(_,i)=>new Option('기준점 '+(i+1),String(i))));
  $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
  if(item){$('color').value=item.color;$('label').value=item.label;}syncAnchor();
 }
 function syncAnchor(){const p=items[selected]?.points[Number($('anchor').value)];$('time').value=p?new Date(p.t).toISOString():'';$('price').value=p?String(p.p):'';}
 $('anchor').onchange=syncAnchor;
 $('anchor-apply').onclick=()=>{try{const item=items[selected],idx=Number($('anchor').value),time=Date.parse($('time').value),price=Number($('price').value);if(!item||item.locked||!item.points[idx]||!Number.isSafeInteger(time)||!Number.isFinite(price)||price<=0||price>1e12||!dataset?.length||time<dataset[0].t||time>dataset.at(-1).t)throw Error('잠금 상태, 가격 또는 데이터셋 시각 범위를 확인하세요.');commit(()=>item.points[idx]={t:time,p:price});status.textContent='기준점 직접 편집 완료';}catch(e){status.textContent=e.message;}};
 function save(){undo.push(copy(items));if(undo.length>100)undo.shift();redo=[];}
 function commit(fn){save();fn();draft=[];refresh();render();}
 function reset(rows){if(dataset===rows)return;if(dataset)datasets.set(dataset,{items,undo,redo});dataset=rows;const saved=datasets.get(rows);items=saved?.items??[];undo=saved?.undo??[];redo=saved?.redo??[];draft=[];selected=-1;mode.value='pan';refresh();}
 function position(e){if(!view||view.disabled||!view.b.length)return null;const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;if(x<view.left||x>view.right||y<20||y>240)return null;const i=Math.min(view.b.length-1,Math.max(0,Math.floor((x-view.left)/view.step)));return {t:sessionOnly?view.b[i].last:view.b[i].t,p:Math.max(Number.MIN_VALUE,view.inverse?view.inverse(y):view.hi-(y-20)/220*(view.hi-view.lo))};}
 function handle(e){
  if(mode.value==='pan')return false;
  if(view?.disabled){status.textContent='렌코에서는 시간축 기반 작도를 지원하지 않습니다.';return true;}
  const point=position(e);if(!point)return true;
  if(mode.value==='edit'){
   const item=items[selected],i=Number($('anchor').value);if(!item||item.locked||!item.points[i]){status.textContent='잠금 해제된 객체와 기준점을 선택하세요.';return true;}
   commit(()=>item.points[i]=point);status.textContent='기준점 수정 완료';return true;
  }
  const kind=lookup.get(mode.value);if(!kind)return true;
  draft.push(point);if(draft.length===kind[2]){
   if(items.length>=200){draft=[];status.textContent='최대 200개 객체';return true;}
   const points=copy(draft);commit(()=>{items.push({kind:kind[0],points,label:$('label').value.slice(0,120),color:$('color').value,locked:false,hidden:false});selected=items.length-1;});status.textContent='작도 완료';
  }else{status.textContent='기준점 '+draft.length+'/'+kind[2];render();}
  return true;
 }
 mode.addEventListener('change',()=>{draft=[];status.textContent=mode.value==='pan'?'차트 이동 모드':mode.value==='edit'?'선택 객체의 기준점 위치를 터치':'가격 영역에서 필요한 기준점을 순서대로 터치';render();});
 list.addEventListener('change',()=>{selected=Number(list.value);refresh();render();});
 $('undo').onclick=()=>{if(!undo.length)return;redo.push(copy(items));items=undo.pop();draft=[];refresh();render();};
 $('redo').onclick=()=>{if(!redo.length)return;undo.push(copy(items));items=redo.pop();draft=[];refresh();render();};
 $('delete').onclick=()=>{if(items[selected]&&!items[selected].locked)commit(()=>items.splice(selected,1));};
 $('clear').onclick=()=>{if(items.length&&confirm('현재 데이터셋의 작도를 모두 삭제합니까?'))commit(()=>{items=[];selected=-1;});};
 $('lock').onclick=()=>{if(items[selected])commit(()=>items[selected].locked=!items[selected].locked);};
 $('hide').onclick=()=>{if(items[selected])commit(()=>items[selected].hidden=!items[selected].hidden);};
 $('duplicate').onclick=()=>{if(items[selected]&&items.length<200)commit(()=>{items.push({...copy(items[selected]),locked:false});selected=items.length-1;});};
 $('apply').onclick=()=>{if(items[selected]&&!items[selected].locked)commit(()=>{items[selected].color=$('color').value;items[selected].label=$('label').value.slice(0,120);});};
 if(sessionOnly){
  for(const id of ['local-save','local-load','export','import'])$(id).disabled=true;
 }else{
 async function signature(rows){if(!crypto.subtle)throw Error('보안 컨텍스트 필요');if(!hashCache.has(rows))hashCache.set(rows,crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(rows))).then(d=>Array.from(new Uint8Array(d),b=>b.toString(16).padStart(2,'0')).join('')));return hashCache.get(rows);}
 $('local-save').onclick=async()=>{try{const rows=dataset,snapshot=copy(items),hash=await signature(rows);localStorage.setItem('chart-atlas.observatory.drawings.v1.'+hash,JSON.stringify({schema:1,hash,items:snapshot}));status.textContent='현재 데이터셋 작도를 기기에 저장했습니다.';}catch(e){status.textContent=e.message;}};
 $('local-load').onclick=async()=>{try{const rows=dataset,hash=await signature(rows);if(rows!==dataset)throw Error('데이터셋이 변경되었습니다.');const value=JSON.parse(localStorage.getItem('chart-atlas.observatory.drawings.v1.'+hash)||'null');if(!value||value.schema!==1||value.hash!==hash)throw Error('저장된 작도가 없습니다.');const next=validateDrawings(value.items);if(confirm('현재 데이터셋의 작도를 저장된 내용으로 교체할까요?'))commit(()=>{items=next;selected=-1;});status.textContent='작도 복원 처리 완료';}catch(e){status.textContent=e.message;}};
 $('export').onclick=async()=>{try{const rows=dataset,snapshot=copy(items),hash=await signature(rows);const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify({schema:1,hash,items:snapshot})],{type:'application/json'}));a.href=url;a.download='chart-atlas-drawings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){status.textContent=e.message;}};
 $('import').onchange=async()=>{try{const f=$('import').files[0];if(!f)return;if(f.size>1024*1024)throw Error('1MB 제한');const rows=dataset,parsed=JSON.parse(await f.text()),hash=await signature(rows);if(dataset!==rows||parsed.schema!==1||parsed.hash!==hash)throw Error('현재 데이터셋과 일치하지 않습니다.');const next=validateDrawings(parsed.items);if(confirm('현재 작도를 가져온 작도로 교체합니까?'))commit(()=>{items=next;selected=-1;});}catch(e){status.textContent=e.message;}finally{$('import').value='';}};
 }
 function paint(ctx,v){
  view=v;if(v.disabled||!v.b.length)return;
  const {b,left,right,step,Y}=v;
  const coord=p=>{const full=v.full||b;let lo=0,hi=full.length;while(lo<hi){let m=(lo+hi)>>1;if(full[m].t<=p.t)lo=m+1;else hi=m;}const i=lo-1-(v.first||0);return [left+(i+.5)*step,Y(p.p)];};
  const line=(a,z)=>{ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...z);ctx.stroke();};
  const hline=(y)=>line([left,y],[right,y]);
  const box=(a,z)=>{ctx.save();ctx.globalAlpha=.13;ctx.fillRect(Math.min(a[0],z[0]),Math.min(a[1],z[1]),Math.abs(a[0]-z[0]),Math.abs(a[1]-z[1]));ctx.restore();ctx.strokeRect(Math.min(a[0],z[0]),Math.min(a[1],z[1]),Math.abs(a[0]-z[0]),Math.abs(a[1]-z[1]));};
  ctx.save();ctx.beginPath();ctx.rect(left,20,right-left,220);ctx.clip();ctx.font='11px system-ui';
  for(const [i,item] of items.entries()){
   if(item.hidden)continue;
   const [a,z,c]=item.points.map(coord),[pa,pz,pc]=item.points;
   ctx.strokeStyle=ctx.fillStyle=item.color;ctx.lineWidth=i===selected?2:1.2;
   const slope=z&&z[0]!==a[0]?(z[1]-a[1])/(z[0]-a[0]):null;
   const at=x=>[x,a[1]+slope*(x-a[0])];
   switch(item.kind){
    case 'trend':line(a,z);break;
    case 'horizontal':hline(a[1]);break;
    case 'vertical':line([a[0],20],[a[0],240]);break;
    case 'ray':if(slope===null)line(a,[a[0],z[1]>=a[1]?240:20]);else line(a,at(z[0]>=a[0]?right:left));break;
    case 'extended':if(slope===null)line([a[0],20],[a[0],240]);else line(at(left),at(right));break;
    case 'channel':line(a,z);if(slope!==null){let dy=c[1]-at(c[0])[1];line([a[0],a[1]+dy],[z[0],z[1]+dy]);}break;
    case 'rectangle':box(a,z);break;
    case 'zone':box([left,a[1]],[right,z[1]]);break;
    case 'fib':for(const n of [0,.236,.382,.5,.618,.786,1]){const y=Y(pz.p+(pa.p-pz.p)*n);hline(y);ctx.fillText(String(n),left+3,y-2);}break;
    case 'extension':for(const n of [0,.618,1,1.272,1.618]){const y=Y(pc.p+(pz.p-pa.p)*n);hline(y);ctx.fillText(String(n),left+3,y-2);}break;
    case 'price':line(a,z);ctx.fillText((pz.p-pa.p).toFixed(2)+' / '+(100*(pz.p/pa.p-1)).toFixed(2)+'%',Math.min(a[0],z[0]),Math.min(a[1],z[1])-4);break;
    case 'date':line([a[0],a[1]],[z[0],a[1]]);line([a[0],20],[a[0],240]);line([z[0],20],[z[0],240]);ctx.fillText((Math.abs(pz.t-pa.t)/60000).toFixed(0)+'분 (달력 시간)',Math.min(a[0],z[0]),a[1]-3);break;
    case 'risk':hline(a[1]);hline(z[1]);hline(c[1]);ctx.fillText((pz.p-pa.p)*(pc.p-pa.p)<0&&pz.p!==pa.p?'보상/위험 '+(Math.abs(pc.p-pa.p)/Math.abs(pz.p-pa.p)).toFixed(2):'진입·손절·목표 방향 확인',left+3,a[1]-4);break;
    case 'arrow':line(a,z);{const ang=Math.atan2(z[1]-a[1],z[0]-a[0]);for(const d of [-.45,.45])line(z,[z[0]-10*Math.cos(ang+d),z[1]-10*Math.sin(ang+d)]);}break;
    case 'text':ctx.fillText(item.label||'메모',a[0],a[1]);break;
   }
   if(i===selected){for(const p of [a,z,c].filter(Boolean)){ctx.beginPath();ctx.arc(...p,4,0,Math.PI*2);ctx.fill();}}
  }
  ctx.fillStyle=$('color').value;for(const p of draft){ctx.beginPath();ctx.arc(...coord(p),4,0,Math.PI*2);ctx.fill();}
  ctx.restore();
 }
 refresh();return {setRange(rows){if(sessionOnly)dataset=rows;},snapshot:()=>copy(items),restore(list){items=validateDrawings(list);undo=[];redo=[];draft=[];selected=-1;if(sessionOnly){$("label").value="";$("status").textContent="";mode.value="pan";}refresh();},reset,handle,paint,getSelected:()=>items[selected]?copy(items[selected]):null,isPan:()=>mode.value==='pan'};
}
