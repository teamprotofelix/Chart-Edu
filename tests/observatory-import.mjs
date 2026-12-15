import assert from 'node:assert/strict';
import {observatory as O} from '../js/observatory/core.mjs';
import {parseInput,guess,mappedRows,strictTimestamp} from '../js/observatory/importer.mjs';
const input=parseInput('\uFEFF"일시","시가","고가","저가","종가","거래량"\r\n"2024-01-02 09:00",100,102,99,101,1000','csv');
const r=mappedRows(input,guess(input.headers),'+09:00',O);assert.equal(r[0].t,Date.UTC(2024,0,2));assert.equal(r[0].c,101);
assert.throws(()=>strictTimestamp('2024-02-30 09:00','+09:00'));
assert.throws(()=>strictTimestamp('2024-01-02 09:00:01','+09:00'));
assert.throws(()=>parseInput('x,y\n"1,2','csv'));assert.throws(()=>mappedRows(input,{timestamp:'일시',open:'시가',high:'시가',low:'저가',close:'종가'},'+09:00',O));
console.log('CSV mapping, strict timestamps, malformed input PASS');
