"""Control read and IDB completion order without relying on file sizes."""
from playwright.sync_api import sync_playwright,expect
import sys
import datetime
import json

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page()
    page.goto(sys.argv[1].rstrip('/')+'/#/replay')
    root=page.locator('#replay')
    def click(name):
        root.get_by_role('button',name=name,exact=True).first.click()
    def file(value):
        rows=[dict(timestamp=(datetime.datetime(2026,1,5,9)+datetime.timedelta(minutes=i)).isoformat(),
                   open=10,high=20,low=5,close=value,volume=50) for i in range(100)]
        return {'name':'sample.json','mimeType':'application/json','buffer':json.dumps(rows).encode()}
    def upload(price):
        root.get_by_label('사용자 데이터').set_input_files(file(price))
        click('파일로 시작')
    def open_files():
        root.get_by_text('내 CSV',exact=False).click()
    page.evaluate("""()=>{
      window.countFiles=()=>new Promise(resolve=>{
       const req=indexedDB.open('atlas-replay',1)
       req.onsuccess=()=>{
         const db=req.result,read=db.transaction('files').objectStore('files').count()
         read.onsuccess=()=>{resolve(read.result);db.close()}
       }
      })
      const original=File.prototype.text
      File.prototype.text=async function(){
        const source=await original.call(this)
        if(window.firstRead)return source
        return new Promise(ok=>{window.firstRead=()=>ok(source)})
      }
    }""")
    open_files()
    upload(11)
    page.wait_for_function('!!window.firstRead')
    upload(12)
    expect(root.locator('h3').first).to_contain_text('12.00')
    page.evaluate('firstRead()')
    page.wait_for_timeout(100)
    assert page.evaluate('countFiles()')==1
    expect(root.locator('h3').first).to_contain_text('12.00')
    click('훈련소')
    open_files()
    page.evaluate("""()=>{
      window.orig=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){
        if(k.startsWith('chart-atlas.replay.'))throw Error('quota')
        orig.call(this,k,v)
      }
    }""")
    upload(13)
    expect(root.locator('.alert')).to_contain_text('quota')
    assert page.evaluate('countFiles()')==1
    page.evaluate("""()=>{
      Storage.prototype.setItem=orig
      const add=IDBObjectStore.prototype.add
      IDBObjectStore.prototype.add=function(...args){
        if(this.name==='files')document.querySelector('#replay').close()
        return add.apply(this,args)
      }
    }""")
    upload(14)
    expect(root).not_to_be_visible()
    page.wait_for_function('async()=> (await countFiles())===1')
    assert page.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('chart-atlas.replay.')).length")==1
    browser.close()
    print('PASS newest file wins, quota rollback, modal close during IDB write')
