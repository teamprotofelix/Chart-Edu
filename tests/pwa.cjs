const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8'));
assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');assert.equal(manifest.display,'standalone');
for(const icon of manifest.icons){const png=fs.readFileSync(path.join(root,icon.src));assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes);}
const src=fs.readFileSync(path.join(root,'sw.js'),'utf8');
const paths=JSON.parse(src.match(/const paths=(\[[^\n]+\]);/)[1]);
for(const p of paths)assert.ok(fs.existsSync(path.join(root,p)),p);
for(const scope of ['https://example.test/','https://example.test/Chart-Edu/']){
const handlers={};const cached=new Map();let deleted=[];const self={registration:{scope},location:{origin:new URL(scope).origin},clients:{claim:async()=>{}},addEventListener:(k,f)=>handlers[k]=f};
const caches={open:async n=>({addAll:async reqs=>{for(const r of reqs)cached.set(r.url,r.url);},match:async u=>cached.get(typeof u==='string'?u:u.url)}),keys:async()=>['other-app','chart-atlas:'+scope+':old'],delete:async n=>{deleted.push(n);}};
vm.runInNewContext(src,{self,caches,URL,Request,fetch:async()=>{throw Error('offline');}});
(async()=>{let p;handlers.install({waitUntil:v=>p=v});await p;assert.equal(cached.size,paths.length);handlers.activate({waitUntil:v=>p=v});await p;assert.deepEqual(deleted,['chart-atlas:'+scope+':old']);handlers.fetch({request:{url:scope,mode:'navigate',method:'GET'},respondWith:v=>p=v});assert.equal(await p,new URL('index.html',scope).href);let intercepted=false;handlers.fetch({request:{url:'https://other.test/x',mode:'cors',method:'GET'},respondWith:()=>intercepted=true});assert.equal(intercepted,false);})().catch(e=>{console.error(e);process.exitCode=1;});
}
console.log('PWA manifest, cache paths and simulated service-worker lifecycle');
