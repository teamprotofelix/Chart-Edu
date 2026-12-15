// Exercise the actual legacy guards without a DOM.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const fakeStore=initial=>{const map=new Map(Object.entries(initial));return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};};
const events=[],win={dispatchEvent:e=>events.push(e.type)},Event=class{constructor(type){this.type=type}};
const completedKey='chart-atlas.completed.v1',dojoKey='chart-atlas.dojo.v2';
const app=read('js/app.js'),part=app.slice(app.indexOf('const completedKey='),app.indexOf('let completed=store.get()'));
const storage=fakeStore({[completedKey]:'{broken'}),guard=new Function('localStorage','window','Event',part+'\nreturn store;')(storage,win,Event);
guard.toggle(1,new Set());assert.equal(storage.getItem(completedKey),'{broken');assert.ok(events.includes('atlas-storage-error'));
storage.setItem(completedKey,'[1,2]');guard.toggle(3,new Set());assert.equal(storage.getItem(completedKey),'[1,2,3]');
const academy=read('js/academy.js'),part2=academy.slice(academy.indexOf('const readRecords='),academy.indexOf('const refreshHistory='));
const dojoStorage=fakeStore({[dojoKey]:'{bad'}),dojo=new Function('localStorage','window','Event','key',part2+'\nreturn {readRecords,save,records};')(dojoStorage,win,Event,dojoKey);
dojo.save();assert.equal(dojoStorage.getItem(dojoKey),'{bad');dojo.save(true);assert.equal(dojoStorage.getItem(dojoKey),'{"total":0,"missed":[]}');
console.log('PASS: corrupted legacy record protection, explicit reset, latest completion merge');
