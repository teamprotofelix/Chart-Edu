import {STRATEGY_KEY,checkedState} from '../strategies/storage.mjs';
export const KEYS=Object.freeze({completed:"chart-atlas.completed.v1",dojo:"chart-atlas.dojo.v2",theme:"chart-atlas.theme.v1",recent:"chart-atlas.recent.v1",expanded:"chart-atlas.expanded.v1",strategies:STRATEGY_KEY});
export function emptyExpanded(){return {version:1,lessonFavorites:[],termFavorites:[],recentSearches:[],assessments:[]};}
export function validateExpanded(value,lessonIds){
 const fail=()=>{throw Error("지원하지 않거나 손상된 확장 학습 기록입니다.");};const ids=new Set(lessonIds);
 if(!value||value.version!==1||!Array.isArray(value.lessonFavorites)||!Array.isArray(value.termFavorites)||!Array.isArray(value.recentSearches)||!Array.isArray(value.assessments))fail();
 if(value.lessonFavorites.length>lessonIds.length||value.lessonFavorites.some(id=>!ids.has(id)))fail();
 const strings=(a,max)=>a.length<=max&&a.every(x=>typeof x==="string"&&x.length>=1&&x.length<=120);
 if(!strings(value.termFavorites,500)||!strings(value.recentSearches,10)||value.assessments.length>100)fail();
 const records=value.assessments.map(r=>{if(!r||!Number.isInteger(r.course)||r.course<1||r.course>6||!Number.isInteger(r.total)||r.total<1||r.total>lessonIds.length||!Number.isInteger(r.score)||r.score<0||r.score>r.total||typeof r.at!=="string"||!Number.isFinite(Date.parse(r.at))||!Array.isArray(r.missed)||new Set(r.missed).size!==r.missed.length||r.missed.length!==r.total-r.score||r.missed.some(id=>!ids.has(id)))fail();return {course:r.course,total:r.total,score:r.score,at:r.at,missed:[...r.missed]};});
 return {version:1,lessonFavorites:[...new Set(value.lessonFavorites)],termFavorites:[...new Set(value.termFavorites)],recentSearches:[...new Set(value.recentSearches)],assessments:records};
}
export function readExpanded(s,ls){const raw=s.getItem(KEYS.expanded);return raw===null?emptyExpanded():validateExpanded(JSON.parse(raw),ls);}
export function updateExpanded(s,ls,mutate){const original=s.getItem(KEYS.expanded),next=validateExpanded(mutate(readExpanded(s,ls)),ls),encoded=JSON.stringify(next);try{s.setItem(KEYS.expanded,encoded);if(s.getItem(KEYS.expanded)!==encoded)throw Error("write verification failed");}catch(e){try{if(s.getItem(KEYS.expanded)!==original){if(original===null)s.removeItem(KEYS.expanded);else s.setItem(KEYS.expanded,original);}}catch{throw Error("확장 기록 복구 실패: 기존 백업을 확인하세요.");}throw Error("확장 기록 저장 실패");}return next;}
export const THEMES=Object.freeze(["light","dark","system"]);
export function validateBackup(v,lessonIds,questionIds){
 const fail=()=>{throw Error("지원하지 않거나 손상된 학습 기록입니다.");};
 if(!v||v.app!=="chart-atlas"||v.schemaVersion!==1||!Array.isArray(v.completed)||!v.dojo||!Number.isSafeInteger(v.dojo.total)||v.dojo.total<0||!Array.isArray(v.dojo.missed)||!THEMES.includes(v.theme))fail();
 const ls=new Set(lessonIds),qs=new Set(questionIds);
 if(v.completed.some(x=>!ls.has(x))||v.dojo.missed.some(x=>!qs.has(x))||new Set(v.dojo.missed).size>v.dojo.total)fail();
 if(v.recent!==null&&(!v.recent||!ls.has(v.recent.id)||typeof v.recent.at!=="string"||!Number.isFinite(Date.parse(v.recent.at))))fail();
 return {completed:[...new Set(v.completed)],dojo:{total:v.dojo.total,missed:[...new Set(v.dojo.missed)]},theme:v.theme,recent:v.recent===null?null:{id:v.recent.id,at:v.recent.at},...(Object.hasOwn(v,"expanded")?{expanded:validateExpanded(v.expanded,lessonIds)}:{}),...(Object.hasOwn(v,"strategies")?{strategies:checkedState(v.strategies)}:{})};
}
export function snapshot(s,ls,qs){
 const parse=(k,f)=>{const v=s.getItem(k);return v===null?f:JSON.parse(v);};
 const v={app:"chart-atlas",schemaVersion:1,createdAt:new Date().toISOString(),completed:parse(KEYS.completed,[]),dojo:parse(KEYS.dojo,{total:0,missed:[]}),theme:s.getItem(KEYS.theme)||"light",recent:parse(KEYS.recent,null),...(s.getItem(KEYS.expanded)!==null?{expanded:readExpanded(s,ls)}:{}),...(s.getItem(KEYS.strategies)!==null?{strategies:checkedState(parse(KEYS.strategies,null))}:{})};
 return {...v,...validateBackup(v,ls,qs)};
}
export function restore(s,v,ls,qs){
 const a=validateBackup(v,ls,qs),entries=[[KEYS.completed,JSON.stringify(a.completed)],[KEYS.dojo,JSON.stringify(a.dojo)],[KEYS.theme,a.theme],[KEYS.recent,JSON.stringify(a.recent)],...(a.expanded?[[KEYS.expanded,JSON.stringify(a.expanded)]]:[]),...(a.strategies?[[KEYS.strategies,JSON.stringify(a.strategies)]]:[])],old=new Map(entries.map(([k])=>[k,s.getItem(k)])),changed=[];
 try{for(const [k,val] of entries){changed.push(k);s.setItem(k,val);if(s.getItem(k)!==val)throw Error("write verification failed");}}
 catch(e){let rollback=true;for(const k of changed.reverse()){const val=old.get(k);try{if(s.getItem(k)!==val){if(val===null)s.removeItem(k);else s.setItem(k,val);}if(s.getItem(k)!==val)rollback=false;}catch{rollback=false;}}throw Error(rollback?"저장 실패: 기존 기록 유지":"저장 및 복구 실패: 기존 백업으로 복원하세요.");}
 return a;
}
export function resolvedTheme(preference,prefersDark){return preference==="system"?(prefersDark?"dark":"light"):preference==="dark"?"dark":"light";}
