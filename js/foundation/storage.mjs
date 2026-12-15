export const KEYS=Object.freeze({completed:"chart-atlas.completed.v1",dojo:"chart-atlas.dojo.v2",theme:"chart-atlas.theme.v1",recent:"chart-atlas.recent.v1"});
export const THEMES=Object.freeze(["light","dark","system"]);
export function validateBackup(v,lessonIds,questionIds){
 const fail=()=>{throw Error("지원하지 않거나 손상된 학습 기록입니다.");};
 if(!v||v.app!=="chart-atlas"||v.schemaVersion!==1||!Array.isArray(v.completed)||!v.dojo||!Number.isSafeInteger(v.dojo.total)||v.dojo.total<0||!Array.isArray(v.dojo.missed)||!THEMES.includes(v.theme))fail();
 const ls=new Set(lessonIds),qs=new Set(questionIds);
 if(v.completed.some(x=>!ls.has(x))||v.dojo.missed.some(x=>!qs.has(x))||new Set(v.dojo.missed).size>v.dojo.total)fail();
 if(v.recent!==null&&(!v.recent||!ls.has(v.recent.id)||typeof v.recent.at!=="string"||!Number.isFinite(Date.parse(v.recent.at))))fail();
 return {completed:[...new Set(v.completed)],dojo:{total:v.dojo.total,missed:[...new Set(v.dojo.missed)]},theme:v.theme,recent:v.recent===null?null:{id:v.recent.id,at:v.recent.at}};
}
export function snapshot(s,ls,qs){
 const parse=(k,f)=>{const v=s.getItem(k);return v===null?f:JSON.parse(v);};
 const v={app:"chart-atlas",schemaVersion:1,createdAt:new Date().toISOString(),completed:parse(KEYS.completed,[]),dojo:parse(KEYS.dojo,{total:0,missed:[]}),theme:s.getItem(KEYS.theme)||"light",recent:parse(KEYS.recent,null)};
 return {...v,...validateBackup(v,ls,qs)};
}
export function restore(s,v,ls,qs){
 const a=validateBackup(v,ls,qs),entries=[[KEYS.completed,JSON.stringify(a.completed)],[KEYS.dojo,JSON.stringify(a.dojo)],[KEYS.theme,a.theme],[KEYS.recent,JSON.stringify(a.recent)]],old=new Map(entries.map(([k])=>[k,s.getItem(k)])),changed=[];
 try{for(const [k,val] of entries){changed.push(k);s.setItem(k,val);if(s.getItem(k)!==val)throw Error("write verification failed");}}
 catch(e){let rollback=true;for(const k of changed.reverse()){const val=old.get(k);try{if(s.getItem(k)!==val){if(val===null)s.removeItem(k);else s.setItem(k,val);}if(s.getItem(k)!==val)rollback=false;}catch{rollback=false;}}throw Error(rollback?"저장 실패: 기존 기록 유지":"저장 및 복구 실패: 기존 백업으로 복원하세요.");}
 return a;
}
export function resolvedTheme(preference,prefersDark){return preference==="system"?(prefersDark?"dark":"light"):preference==="dark"?"dark":"light";}
