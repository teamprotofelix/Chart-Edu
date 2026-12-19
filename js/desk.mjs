import {strategies} from './strategies/catalog.mjs'
import {preset,caseRows,otherCases} from './strategies/cases.mjs'

const root=document.querySelector('#deskbook'), back=document.querySelector('#deskback')
const {lessons,glossary,glossaryMeta}=window.ATLAS_DATA
const types=['전략','레슨','용어','복습']
const all=[strategies.map(s=>({title:s.title.ko,sub:s.title.en,s})),lessons.map(l=>({title:l.title,sub:l.category,l})),glossary.map(([title,sub,desc])=>({title,sub,desc}))]
let type=0,page=0,current=all[0][0],pair=null,step=0,choosing=false,answer=null

root.innerHTML=`
<div class="dbtop"><strong><i>▥</i> CHART ATLAS</strong><span>학습 스케치북</span><b></b><a class="arena-open" href="#/replay">▷ 실전 훈련</a><a href="#home">전체 메뉴 ↗</a></div>
<div class="dbwork">
<aside><div class="dbrow"><strong id="dbpick">학습 카드</strong><b></b><button id="dbclose">닫기 ×</button></div>
<div id="dbtabs"></div><input type="search" aria-label="학습 카드 검색" placeholder="이름으로 검색">
<div id="dblist"></div><div class="dbrow"><button id="dbprev" aria-label="이전 카드 목록">‹</button><output></output><button id="dbnext" aria-label="다음 카드 목록">›</button></div></aside>
<div class="dbstage"><div class="dbrow"><button id="dbopen">＋ 카드 선택</button><small id="dbwhere"></small><b></b><button id="dbcompare"></button></div>
<div id="dbsheet"></div><div class="dbrow" id="dbfoot"></div></div></div>`
const $=q=>root.querySelector(q), search=$('input')
function node(tag,label,cls=''){
 const n=document.createElement(tag)
 n.textContent=label
 n.className=cls
 return n
}
function button(label,fn,cls=''){
 const n=node('button',label,cls)
 n.onclick=fn
 return n
}
function link(label,href){
 const a=node('a',label)
 a.href=href
 return a
}
const favorites=()=>window.ATLAS_EXPANDED?.state()?.termFavorites||[]
function list(){
 const size=Math.max(1,Math.min(8,Math.floor($('#dblist').clientHeight/68)))
 const source=type===3?all[2].filter(x=>favorites().includes(x.title)):all[type]
 const items=source.filter(x=>(!choosing||x!==current)&&[x.title,x.sub].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()))
 const pages=Math.max(1,Math.ceil(items.length/size))
 page=Math.min(page,pages-1)
 $('#dbpick').textContent=choosing?'비교할 전략 선택':'학습 카드'
 $('#dbtabs').replaceChildren(...types.map((t,i)=>{
  const n=button(t,()=>{type=i;page=0;search.value='';list()})
  n.disabled=choosing&&i!==0
  n.setAttribute('aria-pressed',i===type)
  return n
 }))
 const cards=items.slice(page*size,(page+1)*size).map(x=>{
  const n=button('',()=>{
   if(choosing)pair=x
   else {current=x;pair=null}
   step=0;answer=null;close();render()
  },'dbitem')
  n.append(node('strong',x.title),node('small',x.sub))
  n.title=x.title
  n.setAttribute('aria-pressed',x===current||x===pair)
  return n
 })
 $('#dblist').replaceChildren(...cards)
 if(!items.length)$('#dblist').append(node('p',type===3&&!search.value?'용어 카드에서 ‘복습에 저장’을 누르면 여기에 모입니다.':'일치하는 카드가 없습니다.'))
 $('output').textContent=items.length+'장 · '+(page+1)+' / '+pages
 $('#dbprev').disabled=!page
 $('#dbnext').disabled=page>=pages-1
}
function open(){
 root.classList.add('picking')
 list()
 $('#dbclose').focus()
}
function close(){
 choosing=false
 root.classList.remove('picking')
 list()
 $('#dbopen').focus()
}
$('#dbopen').onclick=open
$('#dbclose').onclick=()=>{close();render()}
$('#dbprev').onclick=()=>{page--;list()}
$('#dbnext').onclick=()=>{page++;list()}
search.oninput=()=>{page=0;list()}
root.onkeydown=e=>{if(e.key==='Escape'){close();render()}}
new ResizeObserver(list).observe($('#dblist'))

function graph(box,s){
 const kind=step===1?'failure':'normal'
 if(!s.chartPreview){
  const data=otherCases[s.id]
  if(data) data.labels.forEach((label,i)=>box.append(node('p',label+' · '+data[kind][i])))
  box.append(node('p',data?.note||s.risk))
  return
 }
 const p=preset(s,kind), rows=caseRows(p)
 const end=Math.min(rows.length,(p.marker??rows.length-1)+12)
 const bars=rows.slice(Math.max(0,end-75),end)
 const label=node('small',''),canvas=node('canvas','')
 canvas.tabIndex=0
 canvas.setAttribute('aria-label','합성 차트 · 터치 또는 좌우 키로 봉 살펴보기')
 box.append(label,canvas)
 const cross=s.id==='trend.ma-cross'
 if(cross)box.insertBefore(node('small','10봉 평균(노랑) · 30봉 평균(민트) · 봉을 눌러 확인'),canvas)
 let index=p.marker==null?bars.length-1:p.marker-end+bars.length
 function paint(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  canvas.width=w*2;canvas.height=h*2
  const c=canvas.getContext('2d')
  c.scale(2,2)
  const high=Math.max(...bars.map(b=>b.h)),low=Math.min(...bars.map(b=>b.l))
  const y=v=>14+(high-v)/(high-low||1)*(h-30),dx=(w-50)/bars.length
  c.fillStyle='#93a9c1'
  for(let i=0;i<=4;i++){
   const v=low+(high-low)*i/4
   c.fillText(v.toFixed(2),w-44,y(v)+4)
   c.fillRect(0,y(v),w-50,.3)
  }
  bars.forEach((b,i)=>{
   const x=(i+.5)*dx
   c.fillStyle=b.c>=b.o?'#ff837c':'#57baff'
   c.fillRect(x,y(b.h),1,y(b.l)-y(b.h))
   c.fillRect(x-dx*.32,y(Math.max(b.o,b.c)),dx*.64,Math.max(1,Math.abs(y(b.o)-y(b.c))))
  })
  if(cross)for(const n of [10,30]){
   c.strokeStyle=n===10?'#ffd65b':'#59e6cc'
   c.lineWidth=1.7
   c.beginPath()
   bars.forEach((_,i)=>{
    const stop=end-bars.length+i+1
    const mean=rows.slice(stop-n,stop).reduce((v,b)=>v+b.c,0)/n
    c.lineTo((i+.5)*dx,y(mean))
   })
   c.stroke()
  }
  c.fillStyle='#ffd099';c.fillRect((index+.5)*dx,0,1,h)
  const b=bars[index]
  label.textContent='합성 '+(p.frame==='D'?'일봉':'15분봉')+' · '+(index+1)+'번째 봉 · 종가 '+b.c.toFixed(2)
 }
 canvas.onpointerdown=e=>{index=Math.max(0,Math.min(bars.length-1,Math.floor(e.offsetX*bars.length/(canvas.clientWidth-50))));paint()}
 canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();index=Math.max(0,Math.min(bars.length-1,index+(e.key==='ArrowLeft'?-1:1)));paint()}}
 canvas.repaint=paint
 observer.observe(canvas)
}
const observer=new ResizeObserver(entries=>entries.forEach(e=>e.target.repaint()))
function render(){
 observer.disconnect()
 const sheet=$('#dbsheet'),foot=$('#dbfoot'),compare=$('#dbcompare')
 const {s,l,title,desc}=current
 const stages=s?['관찰할 조건','실패하는 상황','다시 판단할 기준']:l?['핵심 개념','확인할 포인트','연습 문제']:['뜻 알아보기','뜻 떠올리기']
 $('#dbwhere').textContent=(pair?'전략 비교':s?'전략':l?'레슨':'용어')+'  /  '+(step+1)+' / '+stages.length
 compare.hidden=!s
 compare.textContent=pair?'비교 끝내기':choosing?'선택 취소':'＋ 전략 비교'
 compare.onclick=()=>{
  if(pair||choosing){pair=null;close();render();return}
  choosing=true;type=0;search.value='';page=0;render();open()
 }
 sheet.replaceChildren()
 sheet.classList.toggle('double',!!pair)
 for(const item of pair?[current,pair]:[current]){
  const box=node('article','')
  sheet.append(box)
  box.append(node('small',stages[step]),node('h2',item.title))
  if(item.s){
   const a=item.s
   box.append(node('p',[a.principle,a.failure,a.invalidation][step]))
   if(step!==2)graph(box,a)
   else{
    box.append(node('p',a.risk))
    for(const id of a.lessonIds)box.append(link('관련 수업 · '+lessons.find(x=>x.id===id)?.title,'#/lesson/'+id))
   }
  }else if(l){
   if(step===0)box.append(node('p',l.intro),node('p',l.subtitle,'dbnote'))
   if(step===1)for(const point of l.points)box.append(node('p','• '+point))
   if(step===2){
    box.append(node('p',l.quiz.question))
    l.quiz.options.forEach((opt,i)=>{
     const n=button(opt,()=>{answer=i;render()})
     n.setAttribute('aria-pressed',answer===i)
     box.append(n)
    })
    if(answer!==null)box.append(node('p',(answer===l.quiz.answer?'정답입니다. ':'다시 확인하세요. ')+l.quiz.explain,'dbnote'))
   }
   box.append(link('전체 수업과 진도 기록 ↗','#/lesson/'+l.id))
  }else{
   box.append(node('small',item.sub))
   if(!step)box.append(node('p',desc))
   else box.append(button('뜻 확인하기',e=>e.target.replaceWith(node('p',desc))))
   box.append(button(favorites().includes(title)?'✓ 복습에서 빼기':'☆ 복습에 저장',()=>{
    if(window.ATLAS_EXPANDED.toggleTerm(title)){list();render()}
    else box.append(node('p','저장 공간을 확인하세요.'))
   }))
   for(const id of glossaryMeta.get(title)?.lessonIds||[]){
    const lesson=all[1].find(x=>x.l.id===id)
    if(lesson)box.append(button('관련 레슨 · '+lesson.title,()=>{current=lesson;step=0;answer=null;render();list()}))
   }
  }
 }
 foot.replaceChildren()
 if(step)foot.append(button('← 이전',()=>{step--;render()}))
 else if(s)foot.append(link('차트 작도 ↗','#observatory'))
 foot.append(node('b',''))
 const next=stages[step+1]
 foot.append(button(next?next+' →':'다른 카드 고르기',()=>{if(next){step++;render()}else open()},'dbprimary'))
}
function route(){
 const active=['','#desk'].includes(location.hash)
 root.hidden=!active
 back.hidden=active
 document.documentElement.classList.toggle('desk-active',active)
 if(active){list();render()}
 else if(location.hash==='#observatory'||location.hash==='#home'){
  document.getElementById(location.hash.slice(1))?.scrollIntoView()
 }
}
window.addEventListener('hashchange',route,true)
route()
