import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {observatory as O} from '../js/observatory/core.mjs';
const sandbox={window:{}};vm.runInNewContext(fs.readFileSync(new URL('../js/indicators.js',import.meta.url),'utf8'),sandbox);const legacy=sandbox.window.ATLAS_MATH;
const a=O.synthetic(0,42,2);assert.equal(a.length,780);assert.deepEqual(a,O.synthetic(0,42,2));
for(let i=0;i<20;i++)assert.equal(O.validate(O.synthetic(i,42,2)).length,780);
for(const f of O.frames){const b=O.aggregate(a,f);assert.ok(b.length&&b.every(x=>x.h>=x.c&&x.l<=x.c));}
const five=O.aggregate(a,'5')[0];assert.equal(five.o,a[0].o);assert.equal(five.c,a[4].c);assert.equal(five.v,a.slice(0,5).reduce((s,x)=>s+x.v,0));
assert.ok(O.aggregate(a,'5',a[2].t+60000)[0].partial);
const b=O.aggregate(a,'3');
for(const id of O.indicators){const all=O.indicator(id,b,14,legacy);const prefix=O.indicator(id,b.slice(0,100),14,legacy);assert.equal(all.length,b.length,id);assert.ok(all.every(x=>x===null||Number.isFinite(x)),id);assert.deepEqual(Array.from(all.slice(0,100)),Array.from(prefix),id);}
assert.equal(O.indicator('SMA',b,2,legacy)[1],(b[0].c+b[1].c)/2);
assert.equal(O.transform(a.slice(0,2),'Heikin-Ashi')[0].c,(a[0].o+a[0].h+a[0].l+a[0].c)/4);
assert.equal(O.parse('timestamp,open,high,low,close,volume\n2024-01-02T09:00:00+09:00,1,3,1,2,10','csv')[0].c,2);
assert.throws(()=>O.validate([a[0],a[0]]));assert.throws(()=>O.parse('timestamp,open,high,low,close\ninvalid,1,2,1,2','csv'));
console.log('Observatory draft data, transform and indicator prefix checks passed');

const withGap=b.map((x,i)=>i===105?{...x,v:null}:x);
for(const id of O.indicators){const all=O.indicator(id,withGap,14,legacy), prefix=O.indicator(id,withGap.slice(0,100),14,legacy);assert.deepEqual(Array.from(all.slice(0,100)),Array.from(prefix),id+' missing-volume prefix');}
