// CHART ATLAS Academy Foundation: additive registry; legacy data remains canonical.
export const rooms = Object.freeze([
  {id:"academy",title:"투자 교육관",en:"Investment Academy",target:"curriculum",links:[["커리큘럼","curriculum"],["금융 용어","glossary"]],state:"available",description:"기초부터 고급까지 기존 레슨과 용어를 학습합니다."},
  {id:"observatory",title:"차트 분석 관측소",en:"Chart Observatory",target:"observatory",links:[["고급 관측소","observatory"],["차트 실습","laboratory"],["캔들 도감","patterns"]],state:"available",description:"가상 시장과 보조지표를 관찰합니다."},
  {id:"strategies",title:"투자기법 도서관",en:"Strategy Library",target:"room-strategies",links:[["관련 레슨","curriculum"]],lessonIds:[14,17,20,29,69,70,77],state:"partial",description:"전략 도서관 개발판: 전략 가설, 합성 차트, 비교 및 조건 설계 실습을 제공합니다."},
  {id:"strategy-lab",title:"전략 검증 실험실",en:"Strategy Laboratory",target:"room-strategy-lab",links:[["관련 레슨","curriculum"]],lessonIds:[40,67,79,80],state:"partial",description:"백테스트와 기대값의 교육 개념을 학습합니다. 실행 엔진은 v2.7.0 예정입니다."},
  {id:"replay",title:"실전 차트 훈련소",en:"Market Replay",target:"dojo",links:[["차트 리플레이","laboratory"],["캔들 문제","dojo"],["챌린지","challenge"]],state:"available",description:"미래를 가린 차트에서 판단하고 복기합니다."},
  {id:"trading",title:"모의투자 거래소",en:"Virtual Trading Exchange",target:"room-trading",links:[],state:"planned",description:"v2.8.0 개발 예정입니다. 주문·체결·계좌 기능은 제공하지 않습니다."},
  {id:"risk",title:"위험관리 연구소",en:"Risk Intelligence",target:"products",links:[["금융 계산기","products"]],state:"available",description:"기존 금융상품 계산과 위험 교육을 이용합니다."},
  {id:"my-academy",title:"나의 투자 아카데미",en:"My Academy",target:"room-my-academy",links:[["이어서 학습","curriculum"],["오답 훈련","dojo"]],state:"partial",description:"기존 브라우저 학습 진도를 확인하고 기록을 백업·복원합니다."}
].map(r=>Object.freeze({...r,links:Object.freeze(r.links.map(Object.freeze)),lessonIds:Object.freeze(r.lessonIds||[])})));
export function resolveRoute(hash) {
  if(hash==="#/" || hash==="#") return {target:"home",room:null};
  if(!hash.startsWith("#/")) return null;
  const match=/^#\/lesson\/(\d+)$/.exec(hash);
  if(match&&Number.isSafeInteger(Number(match[1])))return {target:"curriculum",room:"academy",lessonId:Number(match[1])};
  const room=rooms.find(r=>hash==="#/"+r.id);
  return room?{target:room.target,room:room.id}:{target:"academy-rooms",room:null,unknown:true};
}
export function validateLegacy(data) {
  const errors=[];
  const list=(key,n)=>{const v=data?.[key];if(!Array.isArray(v)){errors.push(key+": missing");return [];}if(key==="patterns"?v.length!==n:v.length<n)errors.push(key+": expected at least "+n);return v;};
  const lessons=list("lessons",80), glossary=list("glossary",80), patterns=list("patterns",12);
  const unique=(items,field,label)=>{const seen=new Set();for(const item of items){const v=item?.[field];if(v===undefined||v===null||v===""||seen.has(v))errors.push(label+": "+String(v));seen.add(v);}};
  unique(lessons,"id","lesson id");unique(lessons,"slug","lesson slug");unique(patterns,"id","pattern id");
  unique(glossary,0,"glossary term");
  const ids=new Set(lessons.map(l=>l?.id));
  for(let i=1;i<=80;i++)if(!ids.has(i))errors.push("missing legacy lesson "+i);
  for(const l of lessons){
    if(!l||!Number.isInteger(l.id)||!l.title||!["초급","중급","고급"].includes(l.level)||!data.categories?.includes(l.category)||!Number.isFinite(l.minutes)||l.minutes<=0||!Array.isArray(l.points)||!Array.isArray(l.quiz?.options)||l.quiz.options.length!==4||!Number.isInteger(l.quiz.answer)||l.quiz.answer<0||l.quiz.answer>=4)errors.push("invalid lesson: "+l?.id);
  }
  for(const r of rooms)for(const id of r.lessonIds)if(!ids.has(id))errors.push("room "+r.id+": missing lesson "+id);
  return errors;
}
export function adaptLesson(l){
  return {schemaVersion:1,id:l.id,slug:l.slug,title:l.title,category:l.category,level:({"초급":"beginner","중급":"intermediate","고급":"advanced"})[l.level],estimatedMinutes:l.minutes,summary:l.intro,concepts:[...l.points],formula:l.formula??null,riskNotes:[l.trap].filter(Boolean),practice:[l.task].filter(Boolean),quiz:{...l.quiz,options:[...l.quiz.options]},legacy:l};
}
export function readProgress(storage,lessonIds,questionIds){
  const warnings=[];const read=(key)=>{try{return JSON.parse(storage.getItem(key)||"null");}catch{warnings.push(key);return null;}};
  const raw=read("chart-atlas.completed.v1"), dojo=read("chart-atlas.dojo.v2");
  const allowed=new Set(lessonIds), questions=new Set(questionIds);
  if(raw!==null&&!Array.isArray(raw))warnings.push("chart-atlas.completed.v1");
  if(dojo!==null&&(!Number.isInteger(dojo?.total)||dojo.total<0||!Array.isArray(dojo?.missed)))warnings.push("chart-atlas.dojo.v2");
  return {completed:[...new Set(Array.isArray(raw)?raw.filter(x=>allowed.has(x)):[])],total:Number.isInteger(dojo?.total)&&dojo.total>=0?dojo.total:0,missed:[...new Set(Array.isArray(dojo?.missed)?dojo.missed.filter(x=>questions.has(x)):[])],warnings:[...new Set(warnings)]};
}

export function validateBank(bank,patterns){
 const errors=[],ids=new Set(),pats=new Set(patterns.map(p=>p.id));
 if(!Array.isArray(bank)||bank.length!==75)return ["expected 75 questions"];
 for(const q of bank){if(!q||typeof q.id!=="string"||ids.has(q.id)||!["초급","중급","고급"].includes(q.level)||!Array.isArray(q.options)||q.options.length!==4||!Number.isInteger(q.answer)||q.answer<0||q.answer>=4||typeof q.q!=="string"||!q.explain||(q.pat!==null&&!pats.has(q.pat)))errors.push("invalid question "+q?.id);ids.add(q?.id);}
 return errors;
}
export const contentTypes=Object.freeze({Lesson:["id","slug","title","category","level"],Glossary:["term","definition"],Pattern:["id","ko","bars"],Question:["id","options","answer"],Challenge:["id","lessonIds"],LearningPath:["id","lessonIds"],Strategy:["id","description","availability"],Scenario:["id","source"],Experiment:["id","inputs"],Reference:["title","url"]});
export function validateOHLCV(bars){return Array.isArray(bars)&&bars.every((b,i)=>b&&Number.isFinite(b.timestamp)&&(!i||b.timestamp>bars[i-1].timestamp)&&[b.open,b.high,b.low,b.close,b.volume].every(Number.isFinite)&&b.high>=Math.max(b.open,b.close,b.low)&&b.low<=Math.min(b.open,b.close)&&b.volume>=0&&typeof b.synthetic==="boolean"&&typeof b.source==="string");}
