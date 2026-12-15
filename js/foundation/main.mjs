import {rooms,resolveRoute,validateLegacy,validateBank,readProgress} from "./foundation.mjs";
import {KEYS,THEMES,snapshot,restore,validateBackup,resolvedTheme,emptyExpanded} from "./storage.mjs";
const $=id=>document.getElementById(id),host=$("academy-rooms"),data=window.ATLAS_DATA;
const questions=window.ATLAS_ACADEMY?.bank||[],ls=data.lessons.map(l=>l.id),qs=questions.map(q=>q.id);
const errors=[...validateLegacy(data),...validateBank(questions,data.patterns)];
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n;};
const link=(label,href)=>{const a=el("a",label);a.href=href;return a;};
const status=$("foundation-route-status"),notice=$("foundation-storage-status");const say=s=>notice.textContent=s;
const states={available:"이용 가능",partial:"기존 콘텐츠 제공 · 확장 예정",planned:"개발 예정"},grid=el("div","","foundation-grid");
for(const [i,r] of rooms.entries()){const card=el("article","","foundation-card");card.append(el("small",String(i+1).padStart(2,"0")+" / "+r.en),el("h3",r.title),el("p",r.description),el("span",states[r.state],"foundation-state"));const a=link("교육관 열기 →","#/"+r.id);a.dataset.room=r.id;card.append(a);grid.append(card);}host.append(grid);
if(errors.length){host.append(el("p","콘텐츠 검증 오류: 일부 기능이 제한됩니다.","foundation-warning"));console.error(errors);}
for(const r of rooms.filter(r=>r.target.startsWith("room-"))){
 const section=el("section","","foundation-room");section.id=r.target;section.tabIndex=-1;section.append(el("h3",r.title),el("p",r.description));
 if(!errors.length&&r.lessonIds.length){const ul=el("ul");for(const id of r.lessonIds){const l=data.lessons.find(x=>x.id===id);const li=el("li");li.append(link(l.title,"#/lesson/"+l.id));ul.append(li);}section.append(ul);}
 if(r.id==="my-academy"){section.append($("foundation-dashboard"));}
 const nav=el("div","","foundation-links");for(const [label,id] of r.links)nav.append(link(label,"#"+id));section.append(nav);host.append(section);
}
$("foundation-dashboard").hidden=false;
function refresh(){
 try{if(errors.length)throw Error("콘텐츠 검증 오류");
 const r=readProgress(localStorage,ls,qs),done=new Set(r.completed);
 $("foundation-progress").textContent=r.completed.length+" / "+ls.length+" 레슨 완료 · "+r.total+" 문제 풀이 · "+r.missed.length+" 오답";
 if(r.warnings.length)say("일부 기록을 읽지 못했습니다. 원본은 변경하지 않았습니다.");
 const breakdown=$("foundation-breakdown");breakdown.replaceChildren();
 for(const [label,subset] of [...["초급","중급","고급"].map(k=>[k,data.lessons.filter(l=>l.level===k)]),...data.categories.filter(k=>k!=="전체").map(k=>[k,data.lessons.filter(l=>l.category===k)])]){const n=subset.filter(l=>done.has(l.id)).length,row=el("div",label+" · "+n+" / "+subset.length),bar=el("progress");bar.max=subset.length||1;bar.value=n;bar.setAttribute("aria-label",label+" 학습 진도");row.append(bar);breakdown.append(row);}
 const list=$("foundation-completed");list.replaceChildren();for(const l of data.lessons.filter(l=>done.has(l.id))){const li=el("li");li.append(link(l.title,"#/lesson/"+l.id));list.append(li);}
 const wrong=$("foundation-wrong");wrong.replaceChildren();for(const id of r.missed){const q=questions.find(x=>x.id===id);if(q)wrong.append(el("li",q.q));}
 const next=data.lessons.find(l=>!done.has(l.id)),nextLink=$("foundation-next");nextLink.hidden=!next;if(next){nextLink.href="#/lesson/"+next.id;nextLink.textContent="다음 학습: "+next.title;}
 let recent=null;try{recent=JSON.parse(localStorage.getItem(KEYS.recent)||"null");}catch{}
 const last=data.lessons.find(l=>l.id===recent?.id),recentLink=$("foundation-recent");recentLink.hidden=!last;if(last){recentLink.href="#/lesson/"+last.id;recentLink.textContent="최근 학습: "+last.title;}
 }catch(e){$("foundation-progress").textContent="학습 기록을 표시할 수 없습니다.";say(e.message);}
}
const theme=$("foundation-theme"),media=matchMedia("(prefers-color-scheme: dark)");let preference=document.documentElement.dataset.preference||"light";
function applyTheme(){const value=resolvedTheme(preference,media.matches);document.documentElement.dataset.theme=value;document.documentElement.dataset.preference=preference;theme.value=preference;document.querySelector('meta[name="theme-color"]').content=value==="dark"?"#081525":"#f3f6fa";}
theme.addEventListener("change",()=>{if(!THEMES.includes(theme.value))return;preference=theme.value;try{localStorage.setItem(KEYS.theme,preference);}catch{say("테마는 현재 세션에만 적용됩니다.");}applyTheme();});media.addEventListener("change",()=>{if(preference==="system")applyTheme();});applyTheme();
$("foundation-backup").addEventListener("click",()=>{try{if(errors.length)throw Error("콘텐츠 검증 오류");const value=snapshot(localStorage,ls,qs),url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:"application/json"})),a=el("a");a.href=url;a.download="chart-atlas-learning.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);say("백업 파일을 생성했습니다.");}catch(e){say("백업 실패: "+e.message);}});
const input=$("foundation-restore");input.addEventListener("change",async()=>{try{if(errors.length)throw Error("콘텐츠 검증 오류");const f=input.files[0];if(!f)return;if(f.size>1024*1024)throw Error("파일 크기가 1MB를 초과합니다.");const v=JSON.parse(await f.text());validateBackup(v,ls,qs);if(!confirm("현재 학습 기록과 설정을 백업 파일로 교체할까요?"))return;restore(localStorage,v,ls,qs);location.reload();}catch(e){say("복원 실패: "+e.message);}finally{input.value="";}});
$("foundation-reset").addEventListener("click",()=>{try{if(errors.length)throw Error("콘텐츠 검증 오류");if(!confirm("이 브라우저의 레슨 완료와 문제 풀이 기록을 초기화할까요?"))return;restore(localStorage,{app:"chart-atlas",schemaVersion:1,completed:[],dojo:{total:0,missed:[]},theme:preference,recent:null,expanded:emptyExpanded()},ls,qs);location.reload();}catch(e){say("초기화 실패: "+e.message);}});
const roomSelect=$("foundation-room-select");
for(const r of rooms){const option=el("option",r.title);option.value="#/"+r.id;roomSelect.append(option);}
roomSelect.addEventListener("change",()=>{if(roomSelect.value){if(location.hash===roomSelect.value)route();else location.hash=roomSelect.value;}});
function route(){
 const next=resolveRoute(location.hash),validLesson=next?.lessonId!==undefined&&ls.includes(next.lessonId);
 const dialog=$("lesson-dialog");if(dialog?.open&&!validLesson)dialog.close();
 for(const a of document.querySelectorAll("a[data-room]")){if(next?.room===a.dataset.room)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current");}
 roomSelect.value=next?.room?"#/"+next.room:"";status.textContent="";
 if(!next)return;
 refresh();
 const missingLesson=next.lessonId!==undefined&&!validLesson,target=$(missingLesson?"academy-rooms":next.target);
 if(target){if(!target.hasAttribute("tabindex"))target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({behavior:"instant"});}
 if(missingLesson)status.textContent="존재하지 않는 레슨입니다. 교육관을 선택하세요.";
 else if(validLesson){if(!window.ATLAS_LESSON_NAV?.open(next.lessonId))status.textContent="레슨을 열 수 없습니다.";}
 else if(next.unknown)status.textContent="찾을 수 없는 교육관입니다. 아래에서 선택하세요.";
}
window.addEventListener("hashchange",route);document.addEventListener("click",e=>{const a=e.target.closest('a[href^="#/lesson/"]');if(a&&a.hash===location.hash){e.preventDefault();route();}});
window.addEventListener("storage",e=>{refresh();if(e.key===KEYS.theme||e.key===null){try{const v=localStorage.getItem(KEYS.theme);preference=THEMES.includes(v)?v:"light";applyTheme();}catch{}}});window.addEventListener("atlas-progress",refresh);window.addEventListener("atlas-storage-error",()=>{const msg="저장 실패: 기존 기록은 보존되며 변경 내용은 저장되지 않았을 수 있습니다.";say(msg);$("foundation-save-alert").hidden=false;$("foundation-save-message").textContent=msg;});$("foundation-save-dismiss").addEventListener("click",()=>{$("foundation-save-alert").hidden=true;});window.addEventListener("pageshow",refresh);document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh();});refresh();route();
