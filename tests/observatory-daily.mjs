import assert from 'node:assert/strict';
import {observatory as O} from '../js/observatory/core.mjs';
import {observedEnd,weekdayCount} from '../js/observatory/daily.mjs';
const daily=O.dailySeries(0,42,5);assert.ok(daily.length>1200);assert.deepEqual(daily,O.dailySeries(0,42,5));assert.equal(O.resolution(O.validate(daily)),'D');assert.equal(O.aggregate(daily,'1').length,0);
const monthly=O.aggregate(daily,'M');assert.equal(monthly.length,60);assert.ok(monthly.every(b=>!b.partial));const weekly=O.aggregate(daily,'W');assert.ok(weekly.slice(1,-1).every(b=>!b.partial));
const p=O.aggregate(daily,'M',observedEnd(O.aggregate(daily,'D')[10]));assert.ok(p.at(-1).partial);assert.equal(p.at(-1).observations,11);
const minute=O.synthetic(0,42,10);const full=O.aggregate(minute,'W');assert.ok(full[0].partial);assert.ok(!full[1].partial);
const missing=minute.filter((_,i)=>i!==450);assert.ok(O.aggregate(missing,'W')[0].partial);
console.log('Daily 5-year dataset, calendar cutoffs and incomplete period checks PASS');