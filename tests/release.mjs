import assert from "node:assert/strict";
import {validateBackup,restore,snapshot,resolvedTheme,KEYS,emptyExpanded,validateExpanded,readExpanded,updateExpanded} from "../js/foundation/storage.mjs";
import {resolveRoute,validateOHLCV} from "../js/foundation/foundation.mjs";
const store=(initial={})=>{const m=new Map(Object.entries(initial));return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
const valid={app:"chart-atlas",schemaVersion:1,completed:[1,1,2],dojo:{total:2,missed:["C001"]},theme:"system",recent:null};
assert.deepEqual(validateBackup(valid,[1,2],["C001"]).completed,[1,2]);
for(const v of [null,{...valid,schemaVersion:2},{...valid,completed:[999]},{...valid,dojo:{total:0,missed:["C001"]}},{...valid,recent:{id:1,at:"bad"}},{...valid,theme:"other"}])assert.throws(()=>validateBackup(v,[1,2],["C001"]));
const s=store({unrelated:"keep"});restore(s,valid,[1,2],["C001"]);assert.equal(s.getItem("unrelated"),"keep");assert.deepEqual(snapshot(s,[1,2],["C001"]).completed,[1,2]);
const original=store({[KEYS.completed]:"[1]",[KEYS.dojo]:'{"total":1,"missed":[]}'});
const set=original.setItem;original.setItem=(k,v)=>{if(k===KEYS.theme)throw Error("quota");set(k,v);};
assert.throws(()=>restore(original,valid,[1,2],["C001"]),/기존 기록 유지/);assert.equal(original.getItem(KEYS.completed),"[1]");assert.equal(original.getItem(KEYS.dojo),'{"total":1,"missed":[]}');
assert.equal(resolvedTheme("system",true),"dark");assert.equal(resolvedTheme("system",false),"light");assert.equal(resolvedTheme("light",true),"light");
assert.equal(resolveRoute("#/lesson/22").lessonId,22);
assert.ok(validateOHLCV([{timestamp:1,open:2,high:3,low:1,close:2,volume:0,synthetic:true,source:"test"}]));
assert.ok(!validateOHLCV([{timestamp:1,open:2,high:1,low:3,close:2,volume:0,synthetic:true,source:"test"}]));
console.log("PASS: backup validation, rollback, theme, deep route, OHLCV");

const extra=store();assert.deepEqual(readExpanded(extra,[1,2]),emptyExpanded());const extended=updateExpanded(extra,[1,2],s=>({...s,lessonFavorites:[1],termFavorites:["RSI"],assessments:[{course:1,total:2,score:1,at:"2026-12-15T00:00:00Z",missed:[2]}]}));assert.deepEqual(readExpanded(extra,[1,2]),extended);restore(extra,valid,[1,2],["C001"]);assert.deepEqual(readExpanded(extra,[1,2]),extended,"legacy backup preserves extended data");assert.deepEqual(snapshot(extra,[1,2],["C001"]).expanded,extended);restore(extra,{...valid,expanded:emptyExpanded()},[1,2],["C001"]);assert.deepEqual(readExpanded(extra,[1,2]),emptyExpanded());assert.throws(()=>validateExpanded({...emptyExpanded(),lessonFavorites:[999]},[1,2]));extra.setItem(KEYS.expanded,"{broken");assert.throws(()=>updateExpanded(extra,[1,2],s=>s));assert.equal(extra.getItem(KEYS.expanded),"{broken");
