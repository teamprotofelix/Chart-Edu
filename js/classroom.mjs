// Each row contains open, high, low, close and volume for a simulated day.
const tasks=[
 ['양봉 찾기','시가와 종가 비교','어느 날 종가가 시가보다 높았나요?','몸통의 두 끝은 시가와 종가입니다. 빨간 봉은 상승, 파란 봉은 하락입니다.',
 [[105,108,98,101,40],[101,109,99,107,60],[107,110,102,104,42]],1,'B는 101에 시작해 107에 마쳤습니다. 전날 종가가 아닌 당일 시가와 비교합니다.'],
 ['윗꼬리 읽기','고점에서 밀린 폭','윗꼬리가 가장 긴 봉은 어느 것인가요?','고가에서 몸통 위쪽 끝까지의 길이를 비교하세요.',
 [[100,111,98,103,30],[103,107,100,101,40],[101,109,99,108,20]],0,'A의 고가 111과 몸통 위 103의 차이는 8입니다. B는 4, C는 1입니다.'],
 ['거래량 비교','가격과 거래량 구별','거래가 가장 많았던 날은 언제인가요?','아래 막대의 높이는 거래량입니다. 위쪽 캔들의 길이와 구분하세요.',
 [[100,110,99,108,40],[108,109,102,104,25],[104,107,103,105,90]],2,'C의 거래량은 90주입니다. 몸통이 작아도 거래량은 클 수 있습니다.'],
 ['돌파 확인','장중 고가와 마감 가격','종가가 106을 처음 넘긴 날은 언제인가요?','점선은 이전 고점 106입니다. 빨간 몸통 위쪽이 종가입니다. 꼬리만 넘으면 제외하세요.',
 [[100,108,98,104,20],[104,110,102,108,45],[108,111,105,109,35]],1,'A는 장중 108까지 올랐지만 104에 마쳤습니다. B에서 처음으로 106 위에 마감했습니다.']
]
const letters='ABC'
function drawing(i,selected=-1){
 const bars=tasks[i][4], y=v=>12+(112-v)*8
 return `<svg viewBox="0 0 300 190" aria-hidden="true">
 ${[100,104,108,112].map(v=>`<path d="M6 ${y(v)}h250" stroke="#456179" stroke-width=".6"/><text x="265" y="${y(v)+4}">${v}</text>`).join('')}
 ${bars.map(([o,h,l,c,v],j)=>{
 const x=48+j*82,color=c>o?'#ff837c':'#62bcff'
 return `<g fill="${color}"><rect x="${x-30}" y="2" width="60" height="185" rx="9" fill="${selected===j?'#32536b':'transparent'}"/>
 <path d="M${x} ${y(h)}V${y(l)}" stroke="${color}" stroke-width="3"/>
 <rect x="${x-14}" y="${y(Math.max(o,c))}" width="28" height="${8*Math.abs(c-o)}"/>
 ${i===2?`<rect x="${x-16}" y="${166-v*.4}" width="32" height="${v*.4}" fill="#64dfc0"/>`:''}
 <text x="${x}" y="182" text-anchor="middle">${letters[j]}</text></g>`
 }).join('')}
 ${i===3?'<path d="M6 60H256" stroke="#ffda74" stroke-dasharray="5 3" stroke-width="2"/><text x="265" y="64">106</text>':''}</svg>`
}
const tools=[
 ['차트에 선 그리기','추세선과 지지선 작도','#observatory'],['시간봉 바꾸기','같은 가격을 다른 간격으로 보기','#laboratory'],
 ['캔들 도감','모양별 의미 살펴보기','#patterns'],['캔들 문제 풀기','패턴을 보고 답 고르기','#dojo'],
 ['전략 설계와 기록','규칙 만들기 · 연구 노트','#/strategies'],['투자 판단 연습','상황별 근거 선택','#challenge'],
 ['금융상품 계산','상품 구조와 위험 비교','#products'],['수치 실험','조건을 바꿔 결과 확인','#expanded-experiments'],
 ['단계별 과정','평가와 추천 경로','#expanded-courses'],['내 학습 기록','진도 · 백업 · 화면 설정','#/my-academy']
]
export function classroom(host,hash){
 const id=tasks.findIndex((_,i)=>hash==='#practice-'+i)
 host.hidden=false
 if(id<0){
  const menu=hash==='#tools'
  host.innerHTML=`<div class="goalhead"><h1>${menu?'어떤 도구가 필요한가요?':'어떤 차트를 읽어 볼까요?'}</h1>
  <p>${menu?'원하는 실습을 선택하세요.':'처음이라면 01 양봉 찾기부터 시작하세요. 차트를 보고 답을 고르면 이유를 알려 드립니다.'}</p></div>
  <div class="goals ${menu?'tools':''}">${menu?tools.map(([t,d,url])=>`<a href="${url}"><strong>${t} ↗</strong><span>${d}</span></a>`).join(''):
  tasks.map(([t,d],i)=>`<a href="#practice-${i}"><div>${drawing(i)}</div><small>0${i+1} · ${d}</small><strong>${t} →</strong></a>`).join('')}</div>`
  return
 }
 const [title,,question,hint,bars,correct,why]=tasks[id]
 host.innerHTML=`<div class="practice"><div class="figure"><small>합성 일봉 · 가격 단위 원${id===2?' / 아래 막대는 거래량':''}</small><div id="plot"></div></div>
 <div class="prompt"><small>${id+1} / 4　${title}</small><h1>${question}</h1><p>${hint}</p><div class="choices"></div>
 <div role="status">A · B · C 중 한 봉을 선택하세요.</div><div class="onward"></div></div></div>`
 const plot=host.querySelector('#plot')
 plot.innerHTML=drawing(id)
 const choices=host.querySelector('.choices')
 bars.forEach(([o,h,l,c,v],i)=>{
  const btn=document.createElement('button')
  btn.textContent=letters[i]
  btn.setAttribute('aria-label',letters[i]+' 시가 '+o+' 고가 '+h+' 저가 '+l+' 종가 '+c+' 거래량 '+v)
  choices.append(btn)
  btn.onclick=()=>{
   plot.innerHTML=drawing(id,i)
   for(const b of choices.children)b.setAttribute('aria-pressed',b===btn)
   const ok=i===correct
   host.querySelector('[role=status]').textContent=ok?'정답입니다. '+why:
    `${letters[i]} · 시가 ${o}, 고가 ${h}, 종가 ${c}, 거래량 ${v}주. ${[c+'은 '+o+'보다 낮습니다.','윗꼬리 길이는 '+(h-Math.max(o,c))+'입니다.','더 높은 거래량 막대를 찾으세요.',i===0?'마감 가격을 확인하세요.':'앞선 봉도 확인하세요.'][id]} 다시 선택하세요.`
   host.querySelector('.onward').innerHTML=ok?(id<3?`<a href="#practice-${id+1}">다음 · ${tasks[id+1][0]} →</a>`:'<a href="#dojo">캔들 문제로 실력 확인 →</a>'):''
  }
 })
 plot.onclick=e=>{
  const r=plot.querySelector('svg').getBoundingClientRect()
  const j=Math.round(((e.clientX-r.left)*300/r.width-48)/82)
  choices.children[j]?.click()
 }
}

// Card links use the canonical catalogue indexes. The reader consumes the same arrays.
const icons=[
 'M3 5Q8 3 12 7Q16 3 21 5V20Q16 18 12 21Q8 18 3 20ZM12 7V21',
 'M6 3V8M6 16V21M3 8H9V16H3ZM17 2V5M14 5H20V13H14ZM17 13V19',
 'M3 3V21H21M6 15L11 10L14 13L21 5M16 5H21V10',
 'M12 2L22 7L12 12L2 7ZM2 12L12 17L22 12M2 17L12 22L22 17',
 'M4 7A10 10 0 1 1 3 15M4 2V8H10M10 8L16 12L10 16Z',
 'M2 9L12 3L22 9ZM5 12V18M12 12V18M19 12V18M2 21H22',
 'M12 2L21 6V11Q21 18 12 22Q3 18 3 11V6ZM8 12L11 15L16 9',
 'M3 4H16V20H3ZM7 8H12M7 12H11M19 5H22M19 10H22M19 15H22'
]
export function overview(host,hash,catalog){
 const [strategies,lessons,terms]=catalog.map((group,t)=>group.map((x,i)=>[x.title,x.sub,'#read-'+t+'-'+i]))
 const select=re=>lessons.filter(([,category])=>re.test(category))
 const sections=[
  ['투자 기초와 과정','기초부터 단계별 평가까지',[tools[8],...select(/기초/),['전체 레슨','난이도별로 찾기','#curriculum']]],
  ['차트 읽는 법','캔들 · 패턴 · 가격 구조',[['캔들 입문 실습','네 가지 차트 문제 풀기','#candles'],tools[2],tools[3],...select(/캔들|패턴|구조/)]],
  ['차트 분석과 작도','추세선 · 시간봉 · 지표',[tools[0],tools[1],...select(/모멘텀|수급|기술지표|전문가/)]],
  ['투자 전략',strategies.length+'개 전략과 실패 사례',[tools[4],...strategies,...select(/투자전략/)]],
  ['실전 훈련','리플레이 · 가상 매매',[['시장 리플레이','미래를 가리고 직접 판단하기','#/replay'],tools[5],tools[3]]],
  ['기업과 금융상품','기업 가치 · ETF · 파생상품',[tools[6],...select(/상품|기업/)]],
  ['위험관리','손익 · 투자 비중 · 퀀트',[tools[7],...select(/리스크|위험/)]],
  ['금융 용어',terms.length+'개 개념과 복습',[['저장한 용어','뜻을 가리고 복습하기','#review'],...terms]]
 ]
 const group=sections.find((_,i)=>hash==='#topic-'+i)
 const pool=group?group[2]:[...lessons,...strategies,...terms,...new Map(sections.flatMap(s=>s[2]).filter(x=>!x[2].startsWith('#read')).map(x=>[x[2],x])).values()]
 host.hidden=false
 host.innerHTML=`<div class="overview">
 <div class="introline"><h1>${group?group[0]:'무엇을 공부할까요?'}</h1>
 <a href="${group?'#home':'#/my-academy'}">${group?'← 전체 분야':'내 학습 기록 ↗'}</a></div>
 <input type="search" aria-label="자료 검색" placeholder="${group?'이 분야에서 검색':'레슨 '+lessons.length+' · 전략 '+strategies.length+' · 용어 '+terms.length+' 검색'}">
 <div class="topics"></div><div class="turn"><button>← 이전</button><output aria-live="polite"></output><button>다음 →</button></div></div>`
 const grid=host.querySelector('.topics'),input=host.querySelector('input'),bar=host.querySelector('.turn')
 const [prev,next]=bar.querySelectorAll('button')
 let page=0
 function show(){
  const q=input.value.trim().toLowerCase(),landing=!group&&!q
  const items=landing?sections:pool.filter(([t,d])=>(t+' '+d).toLowerCase().includes(q))
  if(q)items.sort((a,b)=>Number(b[0].toLowerCase()===q)-Number(a[0].toLowerCase()===q))
  const size=landing?8:6,total=Math.ceil(items.length/size)
  bar.hidden=total<2
  prev.disabled=page===0;next.disabled=page+1>=total
  bar.querySelector('output').textContent=items.length+'개 · '+(page+1)+' / '+total
  grid.classList.toggle('results',!landing)
  grid.replaceChildren()
  if(!items.length)grid.textContent='검색 결과가 없습니다. 다른 단어를 입력하세요.'
  items.slice(page*size,(page+1)*size).forEach(([title,desc,url],i)=>{
   const card=document.createElement('a')
   card.href=landing?'#topic-'+i:url
   if(landing)card.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[i]}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>`
   const name=document.createElement('strong'),summary=document.createElement('span')
   name.textContent=title
   summary.textContent=(!landing&&!group&&url.startsWith('#read')?['전략','레슨','용어'][+url[6]]+' · ':'')+desc
   card.append(name,summary);grid.append(card)
  })
 }
 input.oninput=()=>{page=0;show()}
 prev.onclick=()=>{page--;show()};next.onclick=()=>{page++;show()}
 show()
}
