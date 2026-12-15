import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {observatory as O} from '../js/observatory/core.mjs';
import {lessonPresets,exercises} from '../js/observatory/curriculum.mjs';
const sandbox={window:{}};vm.runInNewContext(fs.readFileSync(new URL('../js/indicators.js',import.meta.url),'utf8'),sandbox);const L=sandbox.window.ATLAS_MATH;
const tasks=exercises(O,null,L);assert.equal(tasks.length,50);assert.equal(new Set(tasks.map(t=>t.id)).size,50);for(const t of tasks)assert.ok(Number.isFinite(t.answer(O.synthetic(t.scenario,t.seed))));
assert.ok(lessonPresets.length>=30);assert.equal(new Set(lessonPresets.map(t=>t.lesson)).size,lessonPresets.length);for(const p of lessonPresets){assert.ok(O.frames.includes(p.frame));assert.ok(O.indicators.includes(p.indicator));assert.ok(O.scenarios[p.scenario]);}
const b=[{t:0,o:10,h:12,l:9,c:11,v:100},{t:60000,o:11,h:13,l:10,c:12,v:200},{t:120000,o:12,h:14,l:11,c:13,v:300}];assert.equal(O.indicator('Momentum',b,2,L)[2],2);assert.ok(Math.abs(O.indicator('ROC',b,2,L)[2]-100*2/11)<1e-9);assert.ok(Math.abs(O.indicator('MFI',b,2,L)[2]-100)<1e-9);assert.ok(Math.abs(O.indicator('WMA',b,2,L)[2]-38/3)<1e-9);
console.log('50 numeric exercises, lesson links, indicator reference examples PASS');