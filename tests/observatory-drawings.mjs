import assert from 'node:assert/strict';
import {tools,validateDrawings} from '../js/observatory/drawings.mjs';
assert.equal(tools.length,15);
for(const [kind,,count] of tools){const x={kind,points:Array.from({length:count},(_,i)=>({t:1000+i,p:10+i})),label:'note',color:'#c78b25',locked:false,hidden:false};assert.deepEqual(validateDrawings([x]),[x]);assert.throws(()=>validateDrawings([{...x,points:[]} ]));}
assert.throws(()=>validateDrawings([{kind:'invalid'}]));
console.log('Drawing schema validation: 15 tools');
