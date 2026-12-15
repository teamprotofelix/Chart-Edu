
export function drawingTasks(rows,O){
 const b=O.aggregate(rows,'15').filter(x=>!x.partial).slice(-21);if(b.length<21)throw Error('확정 15분봉 21개 필요');
 const prior=b.slice(0,-1),lo=prior.reduce((a,x)=>x.l<a.l?x:a),hi=prior.reduce((a,x)=>x.h>a.h?x:a),first=prior[0],last=prior.at(-1),entry=b.at(-1),d=Math.max(entry.c*.005,entry.h-entry.l);
 return [
 {id:'support',title:'지지선',kind:'horizontal',points:[{t:lo.t,p:lo.l}],prompt:'직전 20개 확정 봉의 최저가에 수평선을 그리세요. 시간 위치는 자유입니다.'},
 {id:'resistance',title:'저항선',kind:'horizontal',points:[{t:hi.t,p:hi.h}],prompt:'직전 20개 확정 봉의 최고가에 수평선을 그리세요. 시간 위치는 자유입니다.'},
 {id:'trend',title:'추세선',kind:'trend',points:[{t:first.t,p:first.c},{t:last.t,p:last.c}],prompt:'직전 20개 확정 봉 중 첫 봉의 종가와 마지막 봉의 종가를 추세선으로 연결하세요.'},
 {id:'range',title:'가격 범위',kind:'rectangle',points:[{t:first.t,p:hi.h},{t:last.t,p:lo.l}],prompt:'직전 20개 확정 봉 전체의 최고·최저가를 포함하는 사각형을 그리세요.'},
 {id:'risk',title:'손익비',kind:'risk',points:[{t:entry.t,p:entry.c},{t:entry.t,p:entry.c-d},{t:entry.t,p:entry.c+2*d}],prompt:'마지막 종가를 진입가, 위험폭 max(종가×0.5%, 고가−저가)를 손절 폭, 목표는 위험폭의 두 배로 설정하세요. 시간 위치는 자유입니다.'}];
}
export function gradeDrawing(task,item){
 if(!item||item.kind!==task.kind||item.hidden||item.points.length!==task.points.length)return {pass:false,feedback:'선택 객체의 종류와 기준점 수를 확인하세요.'};
 const a=item.points,t=task.points,free=['horizontal','risk'].includes(task.kind);
 const matches=(p,q)=>Math.abs(p.p-q.p)<=Math.max(.000001,q.p*.001)&&(free||Math.abs(p.t-q.t)<=900000);
 let candidates=[a];if(task.kind==='trend')candidates.push([...a].reverse());
 if(task.kind==='rectangle')candidates.push([...a].reverse(),[{t:a[0].t,p:a[1].p},{t:a[1].t,p:a[0].p}],[{t:a[1].t,p:a[0].p},{t:a[0].t,p:a[1].p}]);
 const count=Math.max(...candidates.map(p=>p.filter((x,i)=>matches(x,t[i])).length));
 return {pass:count===t.length,feedback:count+'/'+t.length+' 기준점 충족 · 가격 오차 0.1%, 시간 15분 허용'};
}
export function assessment(rows,O,L){
 const b=O.aggregate(rows,'15').filter(x=>!x.partial);if(b.length<40)throw Error('확정 봉 부족');const end=b.at(-1),sma=O.indicator('SMA',b,20,L).at(-1),adx=O.indicator('ADX',b,14,L).at(-1),prior=b.slice(-21,-1);
 return [{q:'종가와 SMA20의 관계',options:['종가가 평균 위','종가가 평균 아래','동일'],answer:end.c>sma?0:end.c<sma?1:2,why:'종가 '+end.c.toFixed(3)+' / SMA20 '+sma.toFixed(3)},{q:'ADX14 교육용 강도 구간',options:['20 미만','20 이상 25 미만','25 이상'],answer:adx<20?0:adx<25?1:2,why:'ADX '+adx.toFixed(3)+' (방향과 별개)'},{q:'직전 20봉 범위와 마지막 종가',options:['상단 초과','하단 미만','범위 안'],answer:end.c>Math.max(...prior.map(x=>x.h))?0:end.c<Math.min(...prior.map(x=>x.l))?1:2,why:'마지막 종가와 직전 범위 비교'},{q:'이 관찰로 미래 수익을 보장할 수 있나요?',options:['예','아니오'],answer:1,why:'합성 데이터와 지표만으로 수익을 보장할 수 없습니다.'}];
}
