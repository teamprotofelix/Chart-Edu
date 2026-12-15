import {calculate,experiments} from "./expanded-math.mjs";
const data=window.ATLAS_DATA,host=document.getElementById("expanded-courses"),labs=document.getElementById("expanded-labs");
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
const link=(l)=>{const a=el("a",l.title);a.href="#/lesson/"+l.id;return a;};
const number=x=>x===null?"계산 불가 / 해당 없음":Number.isFinite(x)?x.toLocaleString("ko-KR",{maximumFractionDigits:4}):"범위 초과";
function shuffle(xs){const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const progress=new Map();
for(const c of data.courses){
 const lessons=data.lessons.filter(l=>l.course===c.id),card=el("article",undefined,"foundation-card expanded-course");
 card.append(el("small","LEVEL "+String(c.id).padStart(2,"0")+" · "+c.en),el("h3",c.title));
 const meter=el("progress");meter.max=lessons.length||1;meter.setAttribute("aria-label",c.title+" 학습 진도");const label=el("p");progress.set(c.id,{meter,label,lessons});card.append(label,meter);
 const details=el("details"),summary=el("summary","레슨 목록 ("+lessons.length+")"),list=el("ul");for(const l of lessons){const li=el("li");li.append(link(l));list.append(li);}details.append(summary,list);card.append(details);
 const start=el("button","과정 평가 시작","btn btn-outline"),panel=el("div",undefined,"expanded-assessment");panel.hidden=true;start.type="button";card.append(start,panel);
 start.addEventListener("click",()=>{let deck=shuffle(lessons),pos=0,score=0,missed=[];panel.hidden=false;
 function draw(){panel.replaceChildren();if(pos===deck.length){panel.append(el("h4","평가 결과 "+score+" / "+deck.length));if(missed.length){panel.append(el("p","복습할 레슨"));const ul=el("ul");for(const l of missed){const li=el("li");li.append(link(l));ul.append(li);}panel.append(ul);}panel.append(el("p","평가 결과는 현재 세션에만 유지됩니다."));return;}
 const l=deck[pos],q=l.quiz;panel.append(el("small",(pos+1)+" / "+deck.length),el("p",q.question));const choices=shuffle(q.options.map((label,index)=>({label,index}))),buttons=[];const feedback=el("p");feedback.setAttribute("aria-live","polite");const next=el("button","다음","btn btn-outline");next.type="button";next.disabled=true;let answered=false;
 for(const o of choices){const b=el("button",o.label,"quiz-option");b.type="button";buttons.push(b);b.addEventListener("click",()=>{if(answered)return;answered=true;const right=o.index===q.answer;score+=Number(right);if(!right)missed.push(l);buttons.forEach((btn,i)=>{btn.disabled=true;if(choices[i].index===q.answer)btn.classList.add("correct");else if(btn===b)btn.classList.add("incorrect");});feedback.textContent=(right?"정답. ":"오답. ")+q.explain;next.disabled=false;next.focus();});panel.append(b);}
 next.addEventListener("click",()=>{if(!answered)return;pos++;draw();});panel.append(feedback,next);}
 draw();});host.append(card);
}
function refresh(){let done=new Set();try{const raw=JSON.parse(localStorage.getItem("chart-atlas.completed.v1")||"[]");if(Array.isArray(raw))done=new Set(raw);}catch{}for(const {meter,label,lessons} of progress.values()){meter.value=lessons.filter(l=>done.has(l.id)).length;label.textContent=meter.value+" / "+lessons.length+" 레슨 완료";}}
for(const event of ["atlas-progress","storage","pageshow"])window.addEventListener(event,refresh);refresh();
for(const [kind,title,fields,labels,note] of experiments){
 const card=el("article",undefined,"foundation-card expanded-experiment"),form=el("form"),out=el("div",undefined,"expanded-output");card.append(el("h3",title),el("p",note),form,out);out.setAttribute("aria-live","polite");
 const inputs=fields.map(([name,value])=>{const label=el("label",name),input=el("input");input.type="number";input.step="any";input.required=true;input.value=String(value);label.append(input);form.append(label);return input;});
 const reset=el("button","초기값 복원","btn btn-outline");reset.type="button";form.append(reset);
 function update(){out.replaceChildren();try{const r=calculate(kind,inputs.map(x=>x.value.trim()===""?NaN:Number(x.value)));
 if(kind==="ma"){const table=el("table"),head=el("thead"),tr=el("tr");for(const name of ["봉","종가","단기 SMA","장기 SMA"]){const th=el("th",name);th.scope="col";tr.append(th);}head.append(tr);table.append(head);const body=el("tbody");r.prices.forEach((price,i)=>{const row=el("tr");for(const v of [i+1,price,r.short[i],r.long[i]])row.append(el("td",v===null?"—":number(v)));body.append(row);});table.append(body);out.append(table);}
 else{const list=el("dl");labels.forEach((label,i)=>list.append(el("dt",label),el("dd",number(r[i]))));out.append(list);}}
 catch(e){out.append(el("p",e.message,"foundation-warning"));}}
 form.addEventListener("submit",e=>e.preventDefault());form.addEventListener("input",update);reset.addEventListener("click",()=>{inputs.forEach((input,i)=>input.value=String(fields[i][1]));update();});update();labs.append(card);
}

// Local integrated search. Reuse the canonical registry; render only the first 15 matches in each group.
const search=document.getElementById("expanded-search-input"),results=document.getElementById("expanded-search-results");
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
 for(const group of ["레슨","용어","과정"]){const matches=hits.filter(x=>x.group===group);if(!matches.length)continue;results.append(el("h4",group+" · "+matches.length+"건 (최대 15개 표시)"));const list=el("ul");for(const x of matches.slice(0,15)){const li=el("li"),a=el("a",x.label);if(x.href)a.href=x.href;else if(x.term){a.href="#glossary";a.addEventListener("click",()=>{const field=document.getElementById("glossary-search");field.value=x.term;field.dispatchEvent(new Event("input"));});}else{a.href="#expanded-courses";a.addEventListener("click",()=>{const card=host.children[x.course-1];card.querySelector("details").open=true;card.scrollIntoView({block:"center"});});}li.append(a);list.append(li);}results.append(list);}
}
search.addEventListener("input",searchNow);searchNow();
