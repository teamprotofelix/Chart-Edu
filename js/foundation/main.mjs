import {rooms,resolveRoute,validateLegacy,adaptLesson,readProgress} from "./foundation.mjs";
const host=document.getElementById("academy-rooms");
const data=window.ATLAS_DATA;
const errors=validateLegacy(data);
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n;};
const link=(label,href)=>{const a=el("a",label);a.href=href;return a;};
const states={available:"기존 기능 연결",partial:"일부 제공",planned:"개발 예정"};
const grid=el("div","","foundation-grid");
for(const r of rooms){
  const card=el("article","","foundation-card");
  card.append(el("small",r.en),el("h3",r.title),el("p",r.description),el("span",states[r.state],"foundation-state"));
  const a=link("교육관 열기","#/"+r.id);a.dataset.room=r.id;card.append(a);grid.append(card);
}
host.append(grid);
if(errors.length){host.append(el("p","교육 콘텐츠 검증 오류: 일부 기능을 제한합니다.","foundation-warning"));console.error(errors);}
for(const r of rooms.filter(r=>r.target.startsWith("room-"))){
  const section=el("section","","foundation-room");section.id=r.target;section.tabIndex=-1;
  section.append(el("h3",r.title),el("p",r.description));
  if(!errors.length&&r.lessonIds.length){
    const ul=el("ul");for(const id of r.lessonIds){const l=adaptLesson(data.lessons.find(x=>x.id===id));const li=el("li");li.append(el("span",l.title+" · "),link("커리큘럼에서 찾아보기","#curriculum"));ul.append(li);}section.append(ul);
  }
  if(r.id==="my-academy"){const p=el("p");p.id="foundation-progress";section.append(p);}
  const nav=el("div","","foundation-links");for(const [label,id] of r.links)nav.append(link(label,"#"+id));section.append(nav);host.append(section);
}
function refresh(){
  const p=document.getElementById("foundation-progress");
  if(errors.length){p.textContent="학습 기록 표시 불가: 콘텐츠 검증 오류";return;}
  try{
    const result=readProgress(localStorage,data.lessons.map(l=>l.id),(window.ATLAS_ACADEMY?.bank||[]).map(q=>q.id));
    p.textContent=result.warnings.length?"일부 기록을 읽지 못했습니다. 원본은 변경하지 않았습니다.":result.completed.length+" / "+data.lessons.length+" 레슨 완료 · "+result.total+" 문제 풀이 · "+result.missed.length+" 오답";
  }catch{p.textContent="저장소를 사용할 수 없습니다.";}
}
function route(){
  const next=resolveRoute(location.hash);
  for(const a of grid.querySelectorAll("a[data-room]")){if(next?.room===a.dataset.room)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current");}
  if(!next)return;
  refresh();
  const target=document.getElementById(next.target);
  if(target){if(!target.hasAttribute("tabindex"))target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView();}
  const msg=document.getElementById("foundation-route-status");
  msg.textContent=next.unknown?"찾을 수 없는 교육관입니다. 아래에서 선택하세요.":"";
}
window.addEventListener("hashchange",route);
window.addEventListener("storage",refresh);
window.addEventListener("pageshow",refresh);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh();});
refresh();route();
