
const DB='chart-atlas-observatory-v1';
function open(){return new Promise((resolve,reject)=>{if(!globalThis.indexedDB){reject(Error('IndexedDB 미지원'));return;}const request=indexedDB.open(DB,1);request.onupgradeneeded=()=>request.result.createObjectStore('datasets');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);request.onblocked=()=>reject(Error('저장소 연결 차단'));});}
export async function datasetOperation(operation,value){
 const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('datasets',operation==='read'?'readonly':'readwrite'),store=tx.objectStore('datasets');let result;const request=operation==='read'?store.get('saved'):operation==='delete'?store.delete('saved'):store.put(value,'saved');request.onsuccess=()=>result=request.result;tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||Error('저장 트랜잭션 취소'));tx.onerror=()=>reject(tx.error||Error('저장 오류'));});}finally{db.close();}
}
