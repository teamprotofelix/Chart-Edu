const button=document.getElementById("foundation-install"),status=document.getElementById("foundation-pwa-status");
let install=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();install=e;button.hidden=false;});
button.addEventListener("click",async()=>{if(!install)return;const event=install;install=null;button.hidden=true;try{await event.prompt();await event.userChoice;}catch{status.textContent="브라우저 메뉴에서 설치를 시도하세요."; }});
window.addEventListener("appinstalled",()=>{button.hidden=true;install=null;});
if(!matchMedia("(display-mode: standalone)").matches)status.textContent="지원 브라우저의 메뉴에서 홈 화면에 추가할 수 있습니다.";
if("serviceWorker" in navigator&&window.isSecureContext){
 navigator.serviceWorker.register(new URL("../../sw.js",import.meta.url),{updateViaCache:"none"}).then(async registration=>{
  const watch=w=>{if(!w)return;const state=()=>{if(w.state==="installed")status.textContent=navigator.serviceWorker.controller?"새 버전 준비됨. 모든 앱 창을 닫고 다시 열면 적용됩니다.":"오프라인 학습 준비 완료";if(w.state==="redundant")status.textContent="오프라인 준비 실패. 온라인 학습은 가능합니다.";};w.addEventListener("statechange",state);state();};
  if(registration.waiting)status.textContent="새 버전 준비됨. 모든 앱 창을 닫고 다시 열면 적용됩니다.";
  watch(registration.installing);registration.addEventListener("updatefound",()=>watch(registration.installing));
  await navigator.serviceWorker.ready;if(!registration.waiting)status.textContent="오프라인 학습 준비 완료";
 }).catch(()=>{status.textContent="오프라인 기능을 준비하지 못했습니다. 온라인 학습은 가능합니다.";});
}
