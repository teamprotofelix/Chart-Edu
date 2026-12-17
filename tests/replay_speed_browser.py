import sys
from playwright.sync_api import sync_playwright,expect
from time import perf_counter
with sync_playwright() as pw:
 b=pw.chromium.launch()
 p=b.new_page(viewport={'width':1440,'height':1000})
 p.on('pageerror',lambda e:print(e))
 p.goto((sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8080/').rstrip('/')+'/#/replay')
 r=p.locator('#replay')
 def click(n):r.get_by_role('button',name=n,exact=True).first.click()
 for n in [1000,10000,50000,100000]:
  r.get_by_text('내 CSV',exact=False).click()
  p.evaluate("""async n=>{
   const {observatory:O}=await import('./js/observatory/core.mjs')
   const rows=O.synthetic(0,123,Math.min(Math.ceil(n/390),256)).slice(0,n)
   while(rows.length<n)rows.push({...rows.at(-1),t:Date.UTC(2025,0,6)+(rows.length-99840)*60000})
   const csv='timestamp,open,high,low,close,volume\\n'+rows.map(b=>[new Date(b.t).toISOString().replace('.000Z','Z'),...['o','h','l','c'].map(k=>b[k].toFixed(4)),b.v].join(',')).join('\\n')
   const dt=new DataTransfer(),el=document.querySelector('#replay input[type=file]')
   dt.items.add(new File([csv],'test.csv'));el.files=dt.files;el.dispatchEvent(new Event('change'))
  }""",n)
  r.get_by_label('공개 봉',exact=True).fill(str(n-40))
  r.get_by_label('추가 판단 봉').fill(str(n-2))
  t=perf_counter()
  click('파일로 시작')
  expect(r.locator('aside')).to_be_visible(timeout=45000)
  setup=perf_counter()-t
  r.get_by_label('배치',exact=True).select_option('4분할')
  for i,tf in enumerate(['1','5','15','60']):
   r.get_by_label('시간봉 '+str(i+1),exact=True).select_option(tf)
  click('판단 요약');click('판단 확정')
  r.get_by_label('속도',exact=True).select_option('10')
  click('▶ 재생')
  t=perf_counter()
  p.wait_for_timeout(2100)
  t1=perf_counter()
  click('Ⅱ 정지')
  t2=perf_counter()
  value=int(r.locator('progress').get_attribute('value'))
  p.wait_for_timeout(250)
  assert value==int(r.locator('progress').get_attribute('value'))
  assert n-40<value<n-2
  print(n,round(setup,2),round((value-n+40)/(t2-t),2),round(1000*(t2-t1),2),flush=True)
  click('훈련소')
 b.close()
