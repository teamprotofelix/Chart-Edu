function analytics(){
 const finite=Number.isFinite;
 const range=b=>b.h-b.l, body=b=>Math.abs(b.c-b.o), upper=b=>b.h-Math.max(b.o,b.c), lower=b=>Math.min(b.o,b.c)-b.l, up=b=>b.c>b.o, down=b=>b.c<b.o;
 function swings(b,n=3){
  if(!Number.isInteger(n)||n<1||n>20)throw Error('스윙 기간 1–20');
  const out=[];for(let i=n;i<b.length-n;i++){const w=b.slice(i-n,i+n+1);if(w.some(x=>x.partial))continue;
   for(const [key,type,cmp] of [['h','high',(a,z)=>a>z],['l','low',(a,z)=>a<z]])if(w.every((x,j)=>j===n||cmp(b[i][key],x[key])))out.push({type,t:b[i].t,p:b[i][key],confirmedAt:b[i+n].end??b[i+n].t});}
  return out;
 }
 function structure(b,n=3){
  const points=swings(b,n),high=points.filter(x=>x.type==='high').slice(-2),low=points.filter(x=>x.type==='low').slice(-2);
  const direction=high.length<2||low.length<2?'근거 부족':high[1].p>high[0].p&&low[1].p>low[0].p?'고점·저점 상승':high[1].p<high[0].p&&low[1].p<low[0].p?'고점·저점 하락':'혼합·횡보 후보';
  const recent=b.filter(x=>!x.partial).at(-1),zones=[];
  for(const type of ['high','low']){for(const p of points.filter(x=>x.type===type).slice(-60)){let z=zones.find(z=>z.type===type&&Math.abs(z.p-p.p)/z.p<=.003);if(z){z.p=(z.p*z.count+p.p)/(z.count+1);z.count++;z.last=p.confirmedAt;}else zones.push({type,p:p.p,count:1,last:p.confirmedAt});}}
  const candidates=zones.filter(z=>z.count>=2).sort((a,z)=>z.count-a.count||z.last-a.last).slice(0,5).map(z=>({...z,lo:z.p*.997,hi:z.p*1.003}));
  const latestHigh=high.at(-1),latestLow=low.at(-1);const breaks=[];if(recent&&latestHigh&&recent.c>latestHigh.p)breaks.push('최근 확정 스윙 고가 상회');if(recent&&latestLow&&recent.c<latestLow.p)breaks.push('최근 확정 스윙 저가 하회');
  return {points,direction,candidates,breaks};
 }
 const rules=[
 ['Doji','몸통 ≤ 범위 10%',1,(a,b)=>range(b)>0&&body(b)<=range(b)*.1],
 ['Long-legged doji','도지, 양쪽 꼬리 각각 ≥ 범위 35%',1,(a,b)=>range(b)>0&&body(b)<=range(b)*.1&&upper(b)>=range(b)*.35&&lower(b)>=range(b)*.35],
 ['Dragonfly doji','도지, 아래꼬리 ≥ 70%',1,(a,b)=>range(b)>0&&body(b)<=range(b)*.1&&lower(b)>=range(b)*.7],
 ['Gravestone doji','도지, 위꼬리 ≥ 70%',1,(a,b)=>range(b)>0&&body(b)<=range(b)*.1&&upper(b)>=range(b)*.7],
 ['Hammer','하락 문맥, 아래꼬리 ≥ 몸통 2배, 위꼬리 ≤ 몸통',1,(a,b,c,d,trend)=>trend<0&&body(b)>0&&lower(b)>=2*body(b)&&upper(b)<=body(b)],
 ['Hanging man','상승 문맥의 망치형',1,(a,b,c,d,trend)=>trend>0&&body(b)>0&&lower(b)>=2*body(b)&&upper(b)<=body(b)],
 ['Inverted hammer','하락 문맥, 위꼬리 ≥ 몸통 2배',1,(a,b,c,d,trend)=>trend<0&&body(b)>0&&upper(b)>=2*body(b)&&lower(b)<=body(b)],
 ['Shooting star','상승 문맥, 위꼬리 ≥ 몸통 2배',1,(a,b,c,d,trend)=>trend>0&&body(b)>0&&upper(b)>=2*body(b)&&lower(b)<=body(b)],
 ['Bullish engulfing','음봉 몸통을 다음 양봉 몸통이 포괄',2,(a,b)=>down(a)&&up(b)&&b.o<=a.c&&b.c>=a.o],
 ['Bearish engulfing','양봉 몸통을 다음 음봉 몸통이 포괄',2,(a,b)=>up(a)&&down(b)&&b.o>=a.c&&b.c<=a.o],
 ['Bullish harami','음봉 몸통 안의 작은 양봉',2,(a,b)=>down(a)&&up(b)&&b.o>=a.c&&b.c<=a.o&&body(b)<body(a)*.6],
 ['Bearish harami','양봉 몸통 안의 작은 음봉',2,(a,b)=>up(a)&&down(b)&&b.o<=a.c&&b.c>=a.o&&body(b)<body(a)*.6],
 ['Piercing line','음봉 뒤 양봉, 이전 몸통 중간을 넘되 시가 미만',2,(a,b)=>down(a)&&up(b)&&b.o<=a.c&&b.c>(a.o+a.c)/2&&b.c<a.o],
 ['Dark cloud cover','양봉 뒤 음봉, 이전 몸통 중간 아래',2,(a,b)=>up(a)&&down(b)&&b.o>=a.c&&b.c<(a.o+a.c)/2&&b.c>a.o],
 ['Morning star','음봉·작은 몸통·양봉, 첫 몸통 중간 상회 (갭 필수 아님)',3,(a,b,c)=>down(c)&&body(a)<body(c)*.4&&up(b)&&b.c>(c.o+c.c)/2&&Math.max(a.o,a.c)<=Math.min(c.o,c.c)+body(c)*.3],
 ['Evening star','양봉·작은 몸통·음봉, 첫 몸통 중간 하회 (갭 필수 아님)',3,(a,b,c)=>up(c)&&body(a)<body(c)*.4&&down(b)&&b.c<(c.o+c.c)/2&&Math.min(a.o,a.c)>=Math.max(c.o,c.c)-body(c)*.3],
 ['Three white soldiers','3개 연속 양봉·종가 상승, 몸통 ≥ 범위 절반',3,(a,b,c)=>[c,a,b].every(x=>up(x)&&body(x)>=range(x)*.5)&&c.c<a.c&&a.c<b.c&&a.o>=c.o&&a.o<=c.c&&b.o>=a.o&&b.o<=a.c],
 ['Three black crows','3개 연속 음봉·종가 하락, 몸통 ≥ 범위 절반',3,(a,b,c)=>[c,a,b].every(x=>down(x)&&body(x)>=range(x)*.5)&&c.c>a.c&&a.c>b.c&&a.o<=c.o&&a.o>=c.c&&b.o<=a.o&&b.o>=a.c],
 ['Tweezer top','반대 색 두 봉, 고가 차이 ≤ 평균 가격 0.1%',2,(a,b)=>up(a)&&down(b)&&Math.abs(a.h-b.h)<=b.c*.001],
 ['Tweezer bottom','반대 색 두 봉, 저가 차이 ≤ 평균 가격 0.1%',2,(a,b)=>down(a)&&up(b)&&Math.abs(a.l-b.l)<=b.c*.001],
 ['Marubozu','몸통 ≥ 범위 90%',1,(a,b)=>range(b)>0&&body(b)>=range(b)*.9],
 ['Spinning top','몸통 10–30%, 양쪽 꼬리 ≥ 25%',1,(a,b)=>range(b)>0&&body(b)>range(b)*.1&&body(b)<=range(b)*.3&&upper(b)>=range(b)*.25&&lower(b)>=range(b)*.25]
 ];
 const manual=[
 ['Double top','두 고점의 유사성 및 중간 저점 이탈 확인'],['Double bottom','두 저점의 유사성 및 중간 고점 돌파 확인'],['Triple top','세 고점과 지지 구간을 확인'],['Triple bottom','세 저점과 저항 구간을 확인'],['Head and shoulders','중앙 고점이 높고 양쪽 어깨가 낮은 구조와 목선'],['Inverse head and shoulders','중앙 저점이 낮고 양쪽 저점이 높은 구조와 목선'],['Ascending triangle','수평 저항과 상승 저점'],['Descending triangle','수평 지지와 하락 고점'],['Symmetrical triangle','낮아지는 고점과 높아지는 저점'],['Rising wedge','상승 고점·저점의 폭 수렴'],['Falling wedge','하락 고점·저점의 폭 수렴'],['Bull flag','상승 충격 후 완만한 조정 채널'],['Bear flag','하락 충격 후 완만한 반등 채널'],['Pennant','급격한 움직임 이후 짧은 수렴'],['Rectangle','반복되는 수평 지지·저항'],['Cup and handle','둥근 회복 이후 얕은 조정'],['Rounding bottom','기울기가 완만하게 하락에서 상승으로 전환'],['Rounding top','기울기가 완만하게 상승에서 하락으로 전환']
 ];
 function detect(b){
  const out=[];for(let i=0;i<b.length;i++){const x=b[i],a=b[i-1],c=b[i-2],d=b[i-4];if(x.partial)continue;
   for(const [name,definition,k,fn] of rules){if(i<k-1||b.slice(i-k+1,i+1).some(x=>x.partial))continue;
    const trend=d&&a&&!b.slice(i-4,i).some(x=>x.partial)?a.c-d.c:0;
    if(fn(a,x,c,d,trend))out.push({name,definition,t:x.t,start:b[i-k+1].t,confirmedAt:x.end??x.t,status:'형태 후보',invalidation:'후속 가격과 문맥이 가설에 반대되는 경우'});
   }
  }return out;
 }
 function regime(b,O,L){const closed=b.filter(x=>!x.partial);if(closed.length<40)return ['시장 국면: 확정 봉 부족 (최소 40개)'];const last=closed.at(-1),s=structure(b),adx=O.indicator('ADX',closed,14,L).at(-1),diP=O.indicator('DI+',closed,14,L).at(-1),diM=O.indicator('DI-',closed,14,L).at(-1),atr=O.indicator('ATR%',closed,14,L),width=O.indicator('BB width',closed,20,L),baseline=atr.slice(-21,-1).filter(finite),avg=baseline.reduce((a,z)=>a+z,0)/baseline.length;const strong=adx>=25,weak=adx<20;let label=strong&&s.direction==='고점·저점 상승'&&diP>diM?'상승 추세 후보':strong&&s.direction==='고점·저점 하락'&&diM>diP?'하락 추세 후보':weak&&s.direction==='혼합·횡보 후보'?'횡보 후보':'혼합/전환 후보';const ratio=avg>0?atr.at(-1)/avg:null;return ['시장 국면: '+label+' (교육용 ADX 20/25 및 확정 스윙 규칙)','ADX '+adx.toFixed(2)+' · +DI '+diP.toFixed(2)+' / −DI '+diM.toFixed(2),'ATR% '+atr.at(-1).toFixed(3)+' · 이전 20봉 평균 대비 '+(finite(ratio)?ratio.toFixed(2)+'배':'근거 부족')+' · '+(ratio>=1.5?'변동성 확대 후보':finite(ratio)&&ratio<=.67?'변동성 수축 후보':'중간 변동성'),'BB 폭 '+width.at(-1).toFixed(3)+'% · 조건 변경: 다음 확정 스윙 또는 DI 관계 변화','반대 근거: 지표는 동일 가격에서 파생되며 독립 증거가 아님'];}
 return {swings,structure,detect,regime,guide:[...rules.map(([name,definition])=>({name,definition,auto:true})),...manual.map(([name,definition])=>({name,definition,auto:false}))]};
}
export const analysis=analytics();
