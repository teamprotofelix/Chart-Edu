from playwright.sync_api import sync_playwright, expect
import sys
url=sys.argv[1].rstrip('/')+'/'
with sync_playwright() as pw:
    browser=getattr(pw,sys.argv[2] if len(sys.argv)>2 else 'chromium').launch()
    context=browser.new_context(viewport={'width':1360,'height':920})
    page=context.new_page()
    page.set_default_timeout(45000)
    errors=[]
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url+'#/replay')
    root=page.locator('#replay')
    def click(label):
        root.get_by_role('button',name=label,exact=True).first.click()
    def choose(label,value):
        root.get_by_role('combobox',name=label,exact=True).select_option(value)
    def start(mode,index=0):
        choose('훈련 모드',mode)
        root.locator('.cards article').nth(index).get_by_role('button').click()
    start('블라인드')
    expect(root.locator('aside')).to_be_visible()
    assert root.locator('#ra-d-local-load').evaluate('n=>!n.onclick && n.disabled')
    from pathlib import Path
    engine=sys.argv[2] if len(sys.argv)>2 else 'chromium'
    def snapshot(name):
        if len(sys.argv)>3:
            path=Path(sys.argv[3])
            path.mkdir(exist_ok=True,parents=True)
            page.screenshot(path=path/(engine+'-'+name+'.jpg'),quality=78)
    def latest():
        return page.evaluate("""()=>Object.keys(localStorage).filter(k=>k.startsWith('chart-atlas.replay.1.')).map(k=>JSON.parse(localStorage[k]).data).sort((a,b)=>b.updated-a.updated)[0]""")
    def answer():
        choose('과제 응답','예')
        click('판단 요약')
        click('판단 확정')
    def home():
        click('훈련소')
        expect(root.locator('.cards article')).to_have_count(102)
    def backup_file():
        return {'name':'restore.json','mimeType':'application/json','buffer':b'{}'}
    page.on("dialog",lambda d:d.accept())
    page.evaluate('navigator.serviceWorker.ready')
    page.wait_for_function('!!navigator.serviceWorker.controller')
    canvas=root.locator('.panes canvas').first
    canvas.focus()
    canvas.press('ArrowLeft')
    expect(root.locator('.cursor')).to_contain_text('거래량')
    home()
    for i in [20,21,22]:
        start('작도',i)
        click('수평선 추가')
        stamp=latest()['drawingStamp']
        answer()
        click('다음 판단 또는 끝까지')
        click('수평선 추가')
        second=latest()
        assert stamp!=second['drawingStamp'] and len(second['drawings'])==2
        assert len(second['log'][0]['drawings'])==1
        home()
        start('블라인드',i)
        expect(root.locator('aside')).to_be_visible()
        root.locator('#ra-d-local-load').evaluate('n=>n.click()')
        assert latest()['drawings']==[] and latest()['retry']
        assert root.locator('#ra-d-import').evaluate('n=>!n.onchange && n.disabled')
        home()
    start('전략',1)
    click('조건 평가 보기 · 학습 전환')
    home()
    start('블라인드',1)
    expect(root.locator('aside')).to_be_visible()
    assert latest()['retry']
    home()
    choose('전략 선택','헤드앤숄더')
    start('전략',2)
    expect(root.locator('aside')).to_contain_text('가상 공매도')
    assert '가상 매수' not in root.get_by_label('결정',exact=True).inner_text()
    snapshot('short')
    # A second tab must not obtain an editing lease for the same UID.
    other=context.new_page()
    other.goto(url+'#/replay')
    other.locator('#replay').get_by_text('이어서 하기',exact=False).click()
    expect(other.locator('#replay .alert')).to_contain_text('다른 탭')
    other.close()
    answer()
    click('다음 판단 또는 끝까지')
    answer()
    click('끝까지 공개 · 복기')
    expect(root.locator('h2')).to_contain_text('Review Studio')
    snapshot('review')
    page.emulate_media(media='print')
    expect(root.locator('section')).to_be_visible()
    expect(root.locator('.mast')).to_be_hidden()
    if engine=='chromium':
        assert len(page.pdf(format='A4'))>5000
    page.emulate_media(media='screen')
    # Simulate a valid import completing after navigation.
    page.evaluate("""()=>{
      window.originalText=File.prototype.text
      const key=Object.keys(localStorage).find(k=>k.startsWith('chart-atlas.replay.1.')&&JSON.parse(localStorage[k]).data.done)
      const {check,data}=JSON.parse(localStorage[key])
      window.backup=JSON.stringify({check,session:data})
      File.prototype.text=()=>new Promise(ok=>{window.releaseRead=()=>ok(backup)})
    }""")
    click('기록 · 성취도')
    root.get_by_label('세션 복원',exact=True).set_input_files(backup_file())
    page.wait_for_function('!!window.releaseRead')
    home()
    start('블라인드',5)
    expect(root.locator('aside')).to_be_visible()
    uid=latest()['uid']
    page.evaluate('releaseRead()')
    page.wait_for_timeout(100)
    expect(root.locator('aside')).to_be_visible()
    assert latest()['uid']==uid
    page.evaluate("""()=>{
       File.prototype.text=originalText
       window.setOriginal=Storage.prototype.setItem
       Storage.prototype.setItem=function(k,v){if(k.startsWith('chart-atlas.replay.')) throw new DOMException('quota');setOriginal.call(this,k,v)}
    }""")
    answer()
    expect(root.locator('.alert')).to_contain_text('저장 실패')
    assert not latest()['log']
    page.evaluate('()=>{Storage.prototype.setItem=setOriginal}')
    click('다시 저장')
    assert len(latest()['log'])==1
    home()
    start('자유 실습')
    answer()
    click('다음 봉')
    root.get_by_text('차트 작도 · 첫',exact=False).click()
    click('수평선 추가')
    root.get_by_text('시점 이동 · 저장',exact=True).click()
    click('이전 봉 · 이후 작도 및 거래 초기화')
    assert not latest()['drawings'] and not latest()['trades']
    expect(root.locator('#ra-d-undo')).to_be_disabled()
    expect(root.locator('#ra-d-redo')).to_be_disabled()
    assert not errors,errors
    print('PASS',engine,url,'drawing, exposure, keyboard, short, locking, print, race, quota, rewind')
    browser.close()
