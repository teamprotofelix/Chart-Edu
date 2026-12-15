import assert from 'node:assert/strict';
import {analysis as A} from '../js/observatory/analysis.mjs';
import {observatory as O} from '../js/observatory/core.mjs';
assert.equal(A.guide.length,40);assert.equal(A.guide.filter(x=>x.auto).length,22);
const make=(i,o,h,l,c)=>({t:i*60000,end:(i+1)*60000,o,h,l,c,v:100,partial:false});
const b=[make(0,10,11,9,10),make(1,10,13,10,12),make(2,12,12.5,8,9),make(3,9,11,9,10)];
assert.equal(A.swings(b,1).find(x=>x.type==='high').confirmedAt,180000);
assert.ok(A.detect(b).some(x=>x.name==='Doji'&&x.t===0));
const s=O.aggregate(O.synthetic(0,42,2),'3');
for(let k of [20,50,100]){const cutoff=s[k-1].end;assert.deepEqual(A.swings(s).filter(x=>x.confirmedAt<=cutoff),A.swings(s.slice(0,k)));assert.deepEqual(A.detect(s).filter(x=>x.confirmedAt<=cutoff),A.detect(s.slice(0,k)));}
console.log('Pattern guide, confirmed swing and prefix causality PASS');