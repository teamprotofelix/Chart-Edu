import {calculate,experiments} from "./expanded-math.mjs";
import {readExpanded,updateExpanded} from "./foundation/storage.mjs";
const data=window.ATLAS_DATA,host=document.getElementById("expanded-courses"),labs=document.getElementById("expanded-labs");
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
const link=(l)=>{const a=el("a",l.title);a.href="#/lesson/"+l.id;return a;};
const number=x=>x===null?"계산 불가 / 해당 없음":Number.isFinite(x)?x.toLocaleString("ko-KR",{maximumFractionDigits:4}):"범위 초과";
function shuffle(xs){const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const lessonIds=data.lessons.map(l=>l.id),progress=new Map();
const safeState=()=>{try{return readExpanded(localStorage,lessonIds);}catch{return null;}};
function change(fn){try{const state=updateExpanded(localStorage,lessonIds,fn);window.dispatchEvent(new Event("atlas-expanded"));return state;}catch(e){window.dispatchEvent(new Event("atlas-storage-error"));return null;}}
window.ATLAS_EXPANDED=Object.freeze({state:safeState,toggleTerm:name=>data.glossary.some(t=>t[0]===name)&&change(s=>({...s,termFavorites:toggle(s.termFavorites,name)}))});
function toggle(list,value){return list.includes(value)?list.filter(x=>x!==value):[...list,value];}

for(const c of data.courses){
 const lessons=data.lessons.filter(l=>l.course===c.id),card=el("article",undefined,"foundation-card expanded-course");
 card.append(el("small","LEVEL "+String(c.id).padStart(2,"0")+" · "+c.en),el("h3",c.title));
 const meter=el("progress");meter.max=lessons.length||1;meter.setAttribute("aria-label",c.title+" 학습 진도");const label=el("p");progress.set(c.id,{meter,label,lessons});const history=el("p");progress.get(c.id).history=history;card.append(label,meter,history);
 const details=el("details"),summary=el("summary","레슨 목록 ("+lessons.length+")"),list=el("ul");for(const l of lessons){const li=el("li");li.append(link(l));list.append(li);}details.append(summary,list);card.append(details);
 const start=el("button","과정 평가 시작","btn btn-outline"),panel=el("div",undefined,"expanded-assessment");panel.hidden=true;start.type="button";card.append(start,panel);
 start.addEventListener("click",()=>{let deck=shuffle(lessons),pos=0,score=0,missed=[];panel.hidden=false;
 function draw(){panel.replaceChildren();if(pos===deck.length){panel.append(el("h4","평가 결과 "+score+" / "+deck.length));if(missed.length){panel.append(el("p","복습할 레슨"));const ul=el("ul");for(const l of missed){const li=el("li");li.append(link(l));ul.append(li);}panel.append(ul);}const saved=change(s=>({...s,assessments:[...s.assessments,{course:c.id,total:deck.length,score,at:new Date().toISOString(),missed:missed.map(l=>l.id)}].slice(-100)}));panel.append(el("p",saved?"평가 기록이 이 브라우저에 저장되었습니다.":"평가 결과는 현재 세션에만 유지됩니다. 저장 오류를 확인하세요."));return;}
 const l=deck[pos],q=l.quiz;panel.append(el("small",(pos+1)+" / "+deck.length),el("p",q.question));const choices=shuffle(q.options.map((label,index)=>({label,index}))),buttons=[];const feedback=el("p");feedback.setAttribute("aria-live","polite");const next=el("button","다음","btn btn-outline");next.type="button";next.disabled=true;let answered=false;
 for(const o of choices){const b=el("button",o.label,"quiz-option");b.type="button";buttons.push(b);b.addEventListener("click",()=>{if(answered)return;answered=true;const right=o.index===q.answer;score+=Number(right);if(!right)missed.push(l);buttons.forEach((btn,i)=>{btn.disabled=true;if(choices[i].index===q.answer)btn.classList.add("correct");else if(btn===b)btn.classList.add("incorrect");});feedback.textContent=(right?"정답. ":"오답. ")+q.explain;next.disabled=false;next.focus();});panel.append(b);}
 next.addEventListener("click",()=>{if(!answered)return;pos++;draw();});panel.append(feedback,next);}
 draw();});host.append(card);
}
function refresh(){let done=new Set();try{const raw=JSON.parse(localStorage.getItem("chart-atlas.completed.v1")||"[]");if(Array.isArray(raw))done=new Set(raw);}catch{}for(const [course,{meter,label,lessons,history}] of progress){meter.value=lessons.filter(l=>done.has(l.id)).length;label.textContent=meter.value+" / "+lessons.length+" 레슨 완료";const record=safeState()?.assessments.filter(r=>r.course===course).at(-1);history.textContent=record?"최근 평가 "+record.score+" / "+record.total:"최근 평가 기록 없음";}}
for(const event of ["atlas-progress","storage","pageshow","atlas-expanded"])window.addEventListener(event,refresh);refresh();
for(const [kind,title,fields,labels,note] of experiments){
 const card=el("article",undefined,"foundation-card expanded-experiment"),form=el("form"),out=el("div",undefined,"expanded-output");card.append(el("h3",title),el("p",note),form,out);out.setAttribute("aria-live","polite");
 const inputs=fields.map(([name,value])=>{const label=el("label",name),input=el("input");input.type="number";input.step="any";input.required=true;input.value=String(value);label.append(input);form.append(label);return input;});
 const reset=el("button","초기값 복원","btn btn-outline");reset.type="button";form.append(reset);
 function update(){out.replaceChildren();try{const r=calculate(kind,inputs.map(x=>x.value.trim()===""?NaN:Number(x.value)));
 if(kind==="ma"){const table=el("table"),head=el("thead"),tr=el("tr");for(const name of ["봉","종가","단기 SMA","장기 SMA"]){const th=el("th",name);th.scope="col";tr.append(th);}head.append(tr);table.append(head);const body=el("tbody");r.prices.forEach((price,i)=>{const row=el("tr");for(const v of [i+1,price,r.short[i],r.long[i]])row.append(el("td",v===null?"—":number(v)));body.append(row);});table.append(body);out.append(table);}
 else{const list=el("dl");labels.forEach((label,i)=>list.append(el("dt",label),el("dd",kind==="compound"&&i===1&&r[i]===null?"모형 적용 범위 초과":number(r[i]))));out.append(list);if(kind==="compound"&&r[1]===null)out.append(el("p","단리 산술 결과가 음수입니다. 무차입 잔액 모형에서 유효한 비교가 아니며, 실제 부채나 추가 손실을 뜻하지 않습니다.","foundation-warning"));}}
 catch(e){out.append(el("p",e.message,"foundation-warning"));}}
 form.addEventListener("submit",e=>e.preventDefault());form.addEventListener("input",update);reset.addEventListener("click",()=>{inputs.forEach((input,i)=>input.value=String(fields[i][1]));update();});update();labs.append(card);
}

// Local integrated search. Reuse the canonical registry; render only the first 15 matches in each group.
const search=document.getElementById("expanded-search-input"),results=document.getElementById("expanded-search-results");
function openGlossary(term){const field=document.getElementById("glossary-search");document.getElementById("glossary-category").value="0";document.getElementById("glossary-favorites-only").checked=false;field.value=term;field.dispatchEvent(new Event("input"));}
function normalize(s){return String(s).normalize("NFKC").toLocaleLowerCase("ko-KR").replace(/\s+/g,"");}
const initialLetters="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
function initials(s){return Array.from(String(s)).map(c=>{const n=c.charCodeAt(0)-44032;return n>=0&&n<11172?initialLetters[Math.floor(n/588)]:c;}).join("");}
const searchItems=[
...data.lessons.map(l=>({group:"레슨",label:l.title,keys:[l.title,l.subtitle,l.intro,l.formula,l.usage,l.trap,l.task,l.category,...l.points].join(" "),href:"#/lesson/"+l.id})),
...data.glossary.map(t=>({group:"용어",label:t[0]+" · "+t[1],keys:t.join(" "),term:t[0]})),
...data.courses.map(c=>({group:"과정",label:c.title,keys:c.title+" "+c.en,course:c.id}))];
for(const item of searchItems){item.key=normalize(item.keys);item.initial=initials(item.label);}
function searchNow(){results.replaceChildren();const raw=search.value.trim(),q=normalize(raw);if(!q){results.append(el("p","제목, 본문, 영어 명칭, 약어 또는 한글 초성을 입력하세요."));return;}
 const isInitial=/^[ㄱ-ㅎ]+$/.test(raw.replace(/\s/g,""));
 const hits=searchItems.filter(x=>x.key.includes(q)||(isInitial&&x.initial.replace(/\s/g,"").includes(raw.replace(/\s/g,""))));if(!hits.length){results.append(el("p","검색 결과가 없습니다. 다른 용어 또는 약어를 입력해 보세요."));return;}
 for(const group of ["레슨","용어","과정"]){const matches=hits.filter(x=>x.group===group).sort((a,b)=>Number(normalize(b.term||b.label)===q)-Number(normalize(a.term||a.label)===q));if(!matches.length)continue;results.append(el("h4",group+" · "+matches.length+"건 (최대 15개 표시)"));const list=el("ul");for(const x of matches.slice(0,15)){const li=el("li"),a=el("a",x.label);if(x.href)a.href=x.href;else if(x.term){a.href="#glossary";a.addEventListener("click",()=>{openGlossary(x.term);});}else{a.href="#expanded-courses";a.addEventListener("click",()=>{const card=host.children[x.course-1];card.querySelector("details").open=true;card.scrollIntoView({block:"center"});});}li.append(a);list.append(li);}results.append(list);}
}
search.addEventListener("input",searchNow);searchNow();

const pathHost=document.getElementById("expanded-paths");for(const path of data.learningPaths){const card=el("article",undefined,"foundation-card expanded-path"),list=el("ol");card.append(el("h4",path.title));for(const id of path.lessonIds){const lesson=data.lessons.find(l=>l.id===id);if(lesson){const li=el("li");li.append(link(lesson));list.append(li);}}card.append(list);pathHost.append(card);}
const glossaryCategory=document.getElementById("glossary-category");
for(const c of data.courses){const option=el("option",c.title);option.value=String(c.id);glossaryCategory.append(option);}
const glossarySearch=document.getElementById("glossary-search"),recentHost=document.getElementById("glossary-recent");
const dashboard=document.getElementById("foundation-dashboard"),extra=el("section",undefined,"foundation-room");extra.append(el("h3","즐겨찾기 및 과정 평가"));const favoriteList=el("div"),historyList=el("div");extra.append(favoriteList,historyList);dashboard.append(extra);
function showExpanded(){const state=safeState();recentHost.replaceChildren();favoriteList.replaceChildren();historyList.replaceChildren();if(!state){favoriteList.append(el("p","확장 학습 기록을 읽을 수 없습니다. 원본을 변경하지 않았습니다."));return;}
 for(const q of state.recentSearches){const b=el("button",q);b.type="button";b.addEventListener("click",()=>{openGlossary(q);});recentHost.append(b);}
 const ul=el("ul");favoriteList.append(el("h4","즐겨찾는 레슨 · "+state.lessonFavorites.length));for(const id of state.lessonFavorites){const l=data.lessons.find(x=>x.id===id);if(l){const li=el("li");li.append(link(l));ul.append(li);}}favoriteList.append(ul);
 const terms=el("ul");favoriteList.append(el("h4","즐겨찾는 용어 · "+state.termFavorites.length));for(const t of state.termFavorites){if(!data.glossary.some(x=>x[0]===t))continue;const a=el("a",t),li=el("li");a.href="#glossary";a.addEventListener("click",()=>{openGlossary(t);});li.append(a);terms.append(li);}favoriteList.append(terms);
 historyList.append(el("h4","최근 과정 평가 (최대 10회 표시)"));for(const r of state.assessments.slice(-10).reverse()){const item=el("article");item.append(el("p","LEVEL "+r.course+" · "+r.score+" / "+r.total+" · "+new Date(r.at).toLocaleString("ko-KR")));if(r.missed.length){const list=el("ul");for(const id of r.missed){const l=data.lessons.find(x=>x.id===id);if(l){const li=el("li");li.append(link(l));list.append(li);}}item.append(list);}historyList.append(item);}
 document.querySelectorAll("[data-lesson-favorite]").forEach(b=>{const active=state.lessonFavorites.includes(Number(b.dataset.lessonFavorite));b.setAttribute("aria-pressed",String(active));b.textContent=active?"★ 즐겨찾기 해제":"☆ 즐겨찾기";});
}
glossarySearch.addEventListener("change",()=>{const q=glossarySearch.value.trim().slice(0,120);if(q)change(s=>({...s,recentSearches:[q,...s.recentSearches.filter(x=>x!==q)].slice(0,10)}));});
document.addEventListener("click",e=>{const term=e.target.closest("button[data-term-favorite]");if(term){const name=term.dataset.termFavorite;if(data.glossary.some(t=>t[0]===name)){const saved=change(s=>({...s,termFavorites:toggle(s.termFavorites,name)}));if(saved){const next=[...document.querySelectorAll("[data-term-favorite]")].find(b=>b.dataset.termFavorite===name);next?.focus({preventScroll:true});}}return;}const lesson=e.target.closest("button[data-lesson-favorite]");if(lesson){const id=Number(lesson.dataset.lessonFavorite);if(lessonIds.includes(id))change(s=>({...s,lessonFavorites:toggle(s.lessonFavorites,id)}));}});
window.addEventListener("atlas-expanded",showExpanded);window.addEventListener("storage",()=>{showExpanded();document.getElementById("glossary-search").dispatchEvent(new Event("input"));});showExpanded();window.dispatchEvent(new Event("atlas-expanded"));
