import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {strategies,categories} from '../js/strategies/catalog.mjs';
import {evaluate,evaluateDefinition,definitions,validateDefinition,validateRule,price,ind,num,cmp,group,rules,indicators,indicatorSpec,indicatorsForFrame} from '../js/strategies/rules.mjs';
import {observatory as O} from '../js/observatory/core.mjs';
assert.equal(strategies.length,50);assert.equal(categories.length,10);
assert.equal(new Set(strategies.map(s=>s.id)).size,50);assert.equal(new Set(strategies.map(s=>s.slug)).size,50);
for(const s of strategies){assert.ok(s.principle&&s.normal&&s.failure&&s.invalidation);assert.equal(s.backtest,false);if(s.chartPreview){assert.ok(O.scenarios[s.good]);assert.ok(O.scenarios[s.bad]);}}
for(const r of Object.values(rules))assert.equal(validateRule(r),true);
const bars=[{t:1,c:1,v:null},{t:2,c:3,v:10},{t:3,c:4,v:20}];
assert.equal(evaluate(cmp('crossAbove',price(),num(2)),bars,1).result,true);
assert.equal(evaluate(cmp('gt',price('v'),num(0)),bars,0).result,null);
assert.equal(evaluate(group('and',cmp('gt',price('v'),num(0)),cmp('lt',price(),num(0))),bars,0).result,false);
assert.equal(evaluate(group('or',cmp('gt',price('v'),num(0)),cmp('gt',price(),num(0))),bars,0).result,true);
assert.equal(evaluate(group('not',cmp('gt',price('v'),num(0))),bars,0).result,null);
assert.equal(evaluate(cmp('between',price(),num(1),num(3)),bars,1).result,true);
assert.equal(evaluate(cmp('gt',price(),num(0)),[{...bars[0],partial:true}],0).result,null);
assert.throws(()=>validateRule({op:'eval'}));assert.throws(()=>validateRule(cmp('gt',price(),ind('untrusted'))));
assert.throws(()=>validateRule({...cmp('gt',price(),num(1)),children:[]}));
assert.throws(()=>validateRule(cmp('gt',price('c',-1),num(1))));
assert.throws(()=>validateDefinition({schemaVersion:9,name:'bad',entry:rules['trend.ma-cross']}));
let nested=cmp('gt',price(),num(1));for(let i=0;i<10;i++)nested=group('not',nested);assert.throws(()=>validateRule(nested));
const context={window:{}};runInNewContext(readFileSync(new URL('../js/indicators.js',import.meta.url),'utf8'),context);
const legacy=context.window.ATLAS_MATH;
assert.ok(legacy);
const rows=O.aggregate(O.synthetic(0,123,5),'15');
for(const rule of Object.values(rules))for(const i of [0,19,45,rows.length-2])assert.deepEqual(evaluate(rule,rows,i,legacy),evaluate(rule,rows.slice(0,i+1),i,legacy));
console.log('Strategy catalog and causal rule checks passed');

import {metricSeries} from '../js/strategies/metrics.mjs';
import {preset,caseRows,otherCases,caseMarkers} from '../js/strategies/cases.mjs';
import {fresh,checkedState,recordVersion,readState,writeState,STRATEGY_KEY} from '../js/strategies/storage.mjs';
import {snapshot,restore} from '../js/foundation/storage.mjs';
assert.equal(Object.keys(definitions).length,32);
assert.equal(new Set(Object.values(definitions).map(d=>JSON.stringify(d.entry))).size,32);
assert.equal(Object.keys(otherCases).length,17);
const seeds=new Set();
for(const s of strategies){
 if(s.chartPreview){for(const kind of ['normal','failure']){const p=preset(s,kind);const key=[p.scenario,p.seed,p.frame].join(':');assert.ok(!seeds.has(key),s.id);seeds.add(key);const data=caseRows(p);assert.ok(data.length>50);assert.ok(data.every(b=>!b.partial));}}
 else{const c=otherCases[s.id];assert.ok(c&&c.labels.length===c.normal.length&&c.labels.length===c.failure.length&&c.normal.every(Number.isFinite)&&c.failure.every(Number.isFinite),s.id);}
 if(definitions[s.id]){const d=definitions[s.id],data=caseRows(preset(s));assert.ok(['15','D'].includes(d.frame));assert.ok(d.description);
 for(const phase of ['entry','exit','invalidation','risk'])assert.equal(validateRule(d[phase]),true);
 for(const i of [0,19,45,data.length-2]){const a=evaluateDefinition(d,data,i,legacy),z=evaluateDefinition(d,data.slice(0,i+1),i,legacy);assert.deepEqual(a,z,s.id);assert.equal(a.entry.timestamp,data[i].end);}}
}
assert.equal(seeds.size,66);assert.equal(Object.keys(caseMarkers).length,32);
for(const s of strategies){assert.ok(s.lessonIds.length===3&&s.lessonIds.every(id=>Number.isInteger(id)&&id>=1&&id<=180));const d=definitions[s.id];if(!d)continue;for(const kind of ['normal','failure']){const p=preset(s,kind),data=caseRows(p),i=p.marker;assert.ok(Number.isInteger(i)&&i+5<data.length,s.id);assert.equal(evaluate(d.entry,data,i,legacy).result,true,s.id+' '+kind);const pct=100*(data[i+5].c/data[i].c-1)*(d.side==='short'?-1:1);assert.ok(kind==='normal'?pct>=.1:pct<=-.1,s.id+' '+kind);if(s.horizon==='intraday')assert.equal(Math.floor(data[i].t/86400000),Math.floor(data[i+5].t/86400000));}}
const fixed=Array.from({length:26*4},(_,i)=>{const d=Math.floor(i/26),slot=i%26,t=Date.UTC(2024,0,2+d)+slot*900000,o=100+d*2;return {t,end:t+900000,o,h:o+2,l:o-1,c:o+1,v:(d===3?200:100),partial:false};});
const m=(id,i,n=20)=>metricSeries(id,fixed.slice(0,i+1),n,legacy).at(-1);
assert.equal(m('Opening high',1),null);
assert.equal(m('Opening high',2),102);
assert.equal(m('Opening low',2),99);
assert.equal(m('Previous close',26),101);
assert.equal(m('Volatility trigger',26),103.5);
assert.equal(m('Minutes into session',25),390);
assert.equal(m('Relative slot volume',78),2);
assert.equal(m('Relative slot volume',52),null);
assert.equal(m('Session gap %',26),100*(102/101-1));
assert.equal(m('Cloud A',49),null);
assert.equal(m('Cloud B',77),101.5);
assert.throws(()=>validateDefinition({schemaVersion:1,name:'bad',entry:rules['trend.ma-cross'],frame:'W'}));
assert.throws(()=>validateRule({...rules['trend.ma-cross'],unexpected:{}}));
const d=validateDefinition({...definitions['trend.ma-cross'],name:'교육용'});
const migrated=checkedState({schemaVersion:1,favorites:[],completed:[],notes:{},saved:d});
assert.equal(migrated.records[0].versions.length,1);
let state=recordVersion(fresh(),'test-id',d);
state=recordVersion(state,'test-id',{...d,name:'changed'});
assert.equal(state.records[0].versions[0].definition.name,'교육용');
assert.equal(state.records[0].versions[1].version,2);
let store=new Map();const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
const original=readState(storage),saved=writeState(storage,state,original.raw);
assert.equal(readState(storage).value.records.length,1);
assert.throws(()=>writeState(storage,fresh(),null),/다른 탭/);
assert.equal(storage.getItem(STRATEGY_KEY),saved.raw);
const backup=snapshot(storage,[1],[]);assert.equal(backup.strategies.records.length,1);
const before=storage.getItem(STRATEGY_KEY);assert.throws(()=>restore(storage,{...backup,strategies:{...state,records:[{id:'bad',versions:[]}]}},[1],[]));assert.equal(storage.getItem(STRATEGY_KEY),before);
const {strategies:omit,...old}=backup;restore(storage,old,[1],[]);assert.equal(storage.getItem(STRATEGY_KEY),before);
restore(storage,{...backup,strategies:fresh()},[1],[]);assert.equal(readState(storage).value.records.length,0);
console.log('32 strategy phase definitions, 66 unique case presets, 17 numerical case pairs, session references and storage tests passed');

/* Regression gate: editing, imports, all phases and runtime share the same contract. */
const phases=['entry','exit','invalidation','risk'];
const sessionIds=indicators.filter(id=>!indicatorSpec(id).frames.includes('D'));
assert.equal(sessionIds.length,10);
assert.equal(indicators.filter(id=>indicatorSpec(id).fixedPeriod!==null).length,15);
const daily=O.aggregate(O.dailySeries(0,123,1),'D');
const frameRule=id=>cmp('gt',price(),ind(id));
for(const id of indicators){
 const spec=indicatorSpec(id);
 assert.ok(spec.description&&spec.frames.includes('15'));
 assert.equal(indicatorsForFrame('D').includes(id),spec.frames.includes('D'));
 assert.equal(validateRule(frameRule(id),'15'),true);
 if(spec.fixedPeriod!==null){
  assert.equal(ind(id).period,spec.fixedPeriod);
  assert.throws(()=>validateRule(cmp('gt',price(),ind(id,spec.fixedPeriod===20?40:20))),/고정 설정/);
 }
 if(!spec.frames.includes('D')){
  assert.equal(evaluate(frameRule(id),daily,70,legacy).result,null,id+' daily runtime');
  for(const phase of phases){
   const def={schemaVersion:1,name:'unsupported '+id,frame:'D',entry:cmp('gt',price(),num(1)),[phase]:frameRule(id)};
   assert.throws(()=>validateDefinition(def),/시간봉 미지원/,id+' '+phase);
   assert.throws(()=>evaluateDefinition(def,daily,70,legacy),/시간봉 미지원/,id+' '+phase);
  }
 }else assert.equal(validateRule(frameRule(id),'D'),true);
}
for(const def of Object.values(definitions))for(const phase of phases)assert.equal(validateRule(def[phase],def.frame),true);
assert.ok(O.indicator('VWAP',daily,20,legacy).every(x=>x===null));
for(const tf of ['D','W','M'])assert.ok(O.indicator('VWAP',O.aggregate(O.synthetic(0,123,10),tf),20,legacy).every(x=>x===null));
const intraday=O.aggregate(O.synthetic(0,123,5),'15');
const vwap=frameRule('VWAP');
const vwapFirst=evaluate(vwap,intraday,0,legacy);
assert.ok(Math.abs(vwapFirst.details[0].right-(intraday[0].h+intraday[0].l+intraday[0].c)/3)<1e-10);
const firstTwo=intraday.slice(0,2),sum=firstTwo.reduce((total,b)=>total+(b.h+b.l+b.c)/3*b.v,0),vol=firstTwo.reduce((total,b)=>total+b.v,0);
assert.ok(Math.abs(evaluate(vwap,intraday,1,legacy).details[0].right-sum/vol)<1e-10);
assert.equal(evaluate(vwap,intraday.slice(1),5,legacy).result,null,'missing opening bar');
assert.equal(evaluate(vwap,[intraday[0],...intraday.slice(2)],5,legacy).result,null,'missing interior bar');
assert.equal(evaluate(vwap,[{...intraday[0],v:null},...intraday.slice(1)],5,legacy).result,null,'missing volume');
assert.equal(evaluate(vwap,[{...intraday[0],partial:true},...intraday.slice(1)],5,legacy).result,null,'partial bar');
assert.ok(Math.abs(evaluate(vwap,intraday.slice(1),25,legacy).details[0].right-(intraday[26].h+intraday[26].l+intraday[26].c)/3)<1e-10,'next session reset');
const macd=frameRule('MACD');
assert.equal(evaluate(macd,intraday,70,legacy).details[0].right,legacy.macd(intraday.slice(0,71).map(b=>b.c)).line[70]);
assert.throws(()=>validateDefinition({schemaVersion:1,name:'wrong MACD',entry:cmp('gt',price(),ind('MACD',5))}),/고정 설정/);
const shortSma=evaluate(cmp('gt',price(),ind('SMA',5)),intraday,70,legacy).details[0].right;
const longSma=evaluate(cmp('gt',price(),ind('SMA',50)),intraday,70,legacy).details[0].right;
assert.ok(shortSma!==longSma);
assert.throws(()=>evaluateDefinition({frame:'D',entry:frameRule('SMA')},intraday,70,legacy),/시간봉 불일치/);
assert.throws(()=>evaluateDefinition({frame:'15',entry:frameRule('SMA')},daily,70,legacy),/시간봉 불일치/);
const invalidImport={schemaVersion:1,name:'daily vwap',frame:'D',entry:vwap};
assert.throws(()=>recordVersion(fresh(),'invalid-id',invalidImport),/시간봉 미지원/);
assert.throws(()=>checkedState({...fresh(),records:[{id:'invalid-id',versions:[{version:1,definition:invalidImport}]}]}),/시간봉 미지원/);
console.log('Indicator contract, fixed settings, timeframe and session-boundary regression checks passed');
