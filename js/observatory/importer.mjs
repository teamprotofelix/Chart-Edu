
const canonical=['timestamp','open','high','low','close','volume'];
const aliases=[['timestamp','time','datetime','date','일시','시간','날짜'],['open','o','시가'],['high','h','고가'],['low','l','저가'],['close','c','종가'],['volume','v','거래량']];
export function readCSV(text){
 const rows=[];let row=[],field='',quoted=false,after=false;const push=()=>{row.push(field);field='';after=false;};const line=()=>{push();if(row.some(x=>x!==''))rows.push(row);row=[];if(rows.length>100001)throw Error('100,000행 제한');};
 text=text.replace(/^\uFEFF/,'');
 for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;after=true;}}else field+=c;continue;}if(c==='"'&&!field&&!after){quoted=true;continue;}if(c===','){push();continue;}if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;line();continue;}if(after||c==='"')throw Error('CSV 따옴표 오류');field+=c;}
 if(quoted)throw Error('CSV 닫는 따옴표 누락');if(row.length||field||after)line();
 const headers=rows.shift()?.map(x=>x.trim());if(!headers?.length||headers.some(x=>!x)||new Set(headers).size!==headers.length)throw Error('열 이름 오류');if(rows.some(x=>x.length!==headers.length))throw Error('CSV 열 수 불일치');return {headers,rows:rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]])))};
}
export function parseInput(text,kind){
 if(kind==='csv')return readCSV(text);const rows=JSON.parse(text.replace(/^\uFEFF/,''));
 if(!Array.isArray(rows)||!rows.length||rows.length>100000||!rows.every(x=>x&&typeof x==='object'&&!Array.isArray(x)))throw Error('JSON 객체 배열 1–100,000개 필요');
 const headers=Object.keys(rows[0]);if(!headers.length||headers.length>100)throw Error('열 개수 제한');return {headers,rows};
}
export function guess(headers){return Object.fromEntries(canonical.map((key,i)=>[key,headers.find(h=>aliases[i].includes(h.toLowerCase().trim()))??'']));}
export function strictTimestamp(value,zone){
 if(typeof value!=='string')throw Error('문자열 날짜 필요');
 let s=value.trim().replace(' ','T');if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(s))s+=zone;
 const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:\d{2})$/.exec(s);
 if(!m)throw Error('ISO 날짜 형식 필요');const [y,mo,d,h,mi,sec]=m.slice(1,7).map(x=>Number(x??0));
 if(y<1900||y>2100||mo<1||mo>12||d<1||h>23||mi>59||sec!==0||d>new Date(Date.UTC(y,mo,0)).getUTCDate())throw Error('날짜·분봉 시각 오류');
 const t=Date.parse(s);if(!Number.isFinite(t)||t%60000!==0)throw Error('시간대 오류');return t;
}
export function mappedRows(input,mapping,zone,O){
 const selected=canonical.map(k=>mapping[k]).filter(Boolean);if(new Set(selected).size!==selected.length||canonical.slice(0,5).some(k=>!input.headers.includes(mapping[k]))||mapping.volume&&!input.headers.includes(mapping.volume))throw Error('필수 열 또는 중복 매핑 오류');
 const num=x=>typeof x==='number'?x:typeof x==='string'&&x.trim()&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(x.trim())?Number(x):NaN;
 const rows=input.rows.map((r,i)=>{try{const vol=mapping.volume?r[mapping.volume]:null;return {t:strictTimestamp(r[mapping.timestamp],zone),o:num(r[mapping.open]),h:num(r[mapping.high]),l:num(r[mapping.low]),c:num(r[mapping.close]),v:vol===null||vol===undefined||typeof vol==='string'&&!vol.trim()?null:num(vol)};}catch(e){throw Error('행 '+(i+1)+': '+e.message);}});
 const result=O.validate(rows);O.aggregate(result,'1');return result;
}
export function importWizard(root,O,onImport){
 const $=id=>root.querySelector('#obs-'+id);let pending=null,serial=0;
 const fields=Object.fromEntries(canonical.map(k=>[k,$('map-'+k)]));
 $('file').onchange=async()=>{const token=++serial;pending=null;$('import-apply').disabled=true;$('import-preview').textContent='';try{const f=$('file').files[0];if(!f)return;if(f.size>16*1024*1024||!/\.(csv|json)$/i.test(f.name))throw Error('16MB 이하 CSV 또는 JSON 필요');
 const input=parseInput(await f.text(),/\.json$/i.test(f.name)?'json':'csv');if(token!==serial)return;const g=guess(input.headers);for(const k of canonical){fields[k].replaceChildren(new Option('미선택',''),...input.headers.map(x=>new Option(x,x)));fields[k].value=g[k];}
 pending={input,name:f.name};$('import-preview').textContent=input.rows.length+'행 · 첫 행: '+JSON.stringify(input.rows[0]).slice(0,500);$('import-apply').disabled=false;$('import-status').textContent='열·시간대를 확인한 후 가져오세요.';
 }catch(e){if(token===serial)$('import-status').textContent=e.message;}finally{if(token===serial)$('file').value='';}};
 $('import-apply').onclick=()=>{try{if(!pending)return;const mapping=Object.fromEntries(canonical.map(k=>[k,fields[k].value]));const data=mappedRows(pending.input,mapping,$('import-zone').value,O);onImport(data,pending.name);$('import-status').textContent=data.length+'행 검증 및 가져오기 완료. 원본 순서 유지.';pending=null;$('import-apply').disabled=true;}catch(e){$('import-status').textContent=e.message;}};
}
