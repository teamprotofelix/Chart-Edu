
import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
import {observatory as O} from '../js/observatory/core.mjs';import {drawingTasks,gradeDrawing,assessment} from '../js/observatory/training.mjs';
const sandbox={window:{}};vm.runInNewContext(fs.readFileSync(new URL('../js/indicators.js',import.meta.url),'utf8'),sandbox);const L=sandbox.window.ATLAS_MATH;
const rows=O.synthetic(4,892),tasks=drawingTasks(rows,O);assert.equal(tasks.length,5);
for(const t of tasks){assert.ok(gradeDrawing(t,{kind:t.kind,points:t.points}).pass);assert.ok(!gradeDrawing(t,{kind:t.kind,points:t.points.map(p=>({...p,p:p.p*1.1}))}).pass);assert.ok(!gradeDrawing(t,null).pass);}
assert.equal(assessment(rows,O,L).length,4);
// Linear ramp: EMA steady-state lag (n-1)/2, SAR lag 4 with AF=.2 and previous extreme=c.
const b=Array.from({length:100},(_,i)=>({t:i*60000,o:99.5+i,h:101+i,l:99+i,c:100+i,v:100})),n=4,c=199,mean=197.5,sd=Math.sqrt(1.25),logs=[196,197,198,199].map(x=>Math.log(x/(x-1))),logMean=logs.reduce((a,x)=>a+x,0)/4;
const expected={'SMA':mean,'EMA':mean,'WMA':198,'HMA':199,'DEMA':199,'TEMA':199,'KAMA':197.75,'MFI':100,'TSI':100,'Keltner upper':mean+4,'Keltner lower':mean-4,'Parabolic SAR':195,'Supertrend':193,'MACD':7,'RSI':100,'ADX':100,'DI+':50,'DI-':0,'ATR':2,'ATR%':200/c,'Stochastic':80,'Stoch RSI':null,'ROC':100*(199/195-1),'Momentum':4,'CCI':100,'Williams %R':-20,'StdDev':sd,'Historical volatility':100*Math.sqrt(logs.reduce((a,x)=>a+(x-logMean)**2,0)/4),'BB upper':mean+2*sd,'BB lower':mean-2*sd,'BB width':400*sd/mean,'BB %B':(c-mean+2*sd)/(4*sd),'Donchian high':200,'Donchian low':195,'Volume':100,'Volume MA':100,'OBV':9900,'CMF':0,'VWAP':149.5,'AD line':0};
assert.equal(Object.keys(expected).length,O.indicators.length);
for(const id of O.indicators){const actual=O.indicator(id,b,n,L).at(-1),ref=expected[id];if(ref===null)assert.equal(actual,null,id);else assert.ok(Number.isFinite(actual)&&Math.abs(actual-ref)<1e-5,id+': '+actual+' vs '+ref);}
console.log('5 drawing grading fixtures, structured assessment and 40 indicator analytical reference series PASS');
