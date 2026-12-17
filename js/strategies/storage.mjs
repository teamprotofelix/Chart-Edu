import {byId} from './catalog.mjs';
import {validateDefinition} from './rules.mjs';
export const STRATEGY_KEY='chart-atlas.strategy-library.v1';
export const fresh=()=>({schemaVersion:2,favorites:[],completed:[],notes:{},records:[],attempts:{}});
export function checkedState(x){
 if(!x||![1,2].includes(x.schemaVersion)||!Array.isArray(x.favorites)||!Array.isArray(x.completed)||x.favorites.length>50||x.completed.length>50||![...x.favorites,...x.completed].every(id=>byId(id))||!x.notes||typeof x.notes!=='object'||Array.isArray(x.notes))throw Error('연구 기록 형식 오류');
 const notes=Object.create(null),attempts=Object.create(null);
 for(const [id,n] of Object.entries(x.notes)){if(!byId(id)||typeof n!=='string'||n.length>4000)throw Error('노트 오류');notes[id]=n;}
 const src=x.schemaVersion===1?(x.saved==null?[]:[{id:'legacy-1',versions:[{version:1,definition:x.saved}]}]):x.records;
 if(!Array.isArray(src)||src.length>20)throw Error('전략 저장 개수 제한 20개');
 const ids=new Set(),records=src.map(r=>{
  if(!r||typeof r.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(r.id)||ids.has(r.id)||!Array.isArray(r.versions)||!r.versions.length||r.versions.length>10)throw Error('전략 버전 오류');
  ids.add(r.id);let last=0;const versions=r.versions.map(v=>{if(!v||!Number.isSafeInteger(v.version)||v.version<=last)throw Error('전략 버전 순서 오류');last=v.version;return {version:v.version,definition:validateDefinition(v.definition)};});return {id:r.id,versions};
 });
 if(x.schemaVersion===2&&(!x.attempts||typeof x.attempts!=='object'||Array.isArray(x.attempts)))throw Error('평가 기록 오류');
 for(const [id,v] of Object.entries(x.attempts??{})){if(!byId(id)||!Array.isArray(v)||v.length>4||v.some(a=>a!==null&&typeof a!=='boolean'))throw Error('평가 기록 오류');attempts[id]=v.slice();}
 const out={schemaVersion:2,favorites:[...new Set(x.favorites)],completed:[...new Set(x.completed)],notes,records,attempts};
 if(new TextEncoder().encode(JSON.stringify(out)).length>650000)throw Error('전략 기록 저장 한도 650KB');
 return out;
}
export function recordVersion(state,id,definition){
 const d=validateDefinition(definition),existing=state.records.find(r=>r.id===id);
 if(existing&&existing.versions.length>=10)throw Error('버전 10개 제한: 백업 후 새 전략으로 복제하세요.');
 const records=existing?state.records.map(r=>r.id!==id?r:{id,versions:[...r.versions,{version:r.versions.at(-1).version+1,definition:d}]}):[...state.records,{id,versions:[{version:1,definition:d}]}];
 return checkedState({...state,records});
}
export function readState(storage){const raw=storage.getItem(STRATEGY_KEY);return {raw,value:raw===null?fresh():checkedState(JSON.parse(raw))};}
export function writeState(storage,next,expectedRaw){
 const valid=checkedState(next),encoded=JSON.stringify(valid);
 if(storage.getItem(STRATEGY_KEY)!==expectedRaw)throw Error('다른 탭에서 변경된 기록이 있습니다. 새로고침 후 다시 시도하세요.');
 storage.setItem(STRATEGY_KEY,encoded);
 if(storage.getItem(STRATEGY_KEY)!==encoded)throw Error('저장 확인 실패');
 return {raw:encoded,value:valid};
}
