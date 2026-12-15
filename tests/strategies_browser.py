import sys, json
from playwright.sync_api import sync_playwright
url=sys.argv[1]
with sync_playwright() as p:
    browser=p.chromium.launch()
    for width in (320,390,768,1024,1280,1440,1920):
        page=browser.new_page(viewport={"width":width,"height":900})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(url+"#/strategies")
        root=page.locator("#strategy-library")
        root.wait_for()
        assert root.locator(".strategy-grid .strategy-card").count()==50
        root.get_by_role("searchbox").fill("RSI 평균회귀")
        assert root.locator(".strategy-grid .strategy-card").count()==1
        root.get_by_role("button",name="비교 추가",exact=True).click()
        root.get_by_role("button",name="학습 열기",exact=True).click()
        root.get_by_role('button',name='이후 5개 봉 공개',exact=True).first.click()
        assert root.get_by_text('체결 손익 아님',exact=False).count()==1
        root.get_by_role('button',name='기준 시점으로',exact=True).first.click()
        assert root.get_by_text('체결 손익 아님',exact=False).count()==0
        root.get_by_role("button",name="즐겨찾기",exact=True).click()
        root.get_by_role("button",name="학습 완료",exact=True).click()
        root.get_by_role("button",name="조건 평가 실험",exact=True).click()
        assert root.get_by_text("Strategy Builder",exact=False).count()>0
        root.get_by_role("button",name="전략 저장",exact=True).click()
        if width in (390,1024):
            root.get_by_role('combobox',name='편집 단계').select_option('risk')
            root.get_by_role('button',name='조건 적용',exact=True).click()
            root.get_by_role('button',name='Undo',exact=True).click()
            root.get_by_role('button',name='Redo',exact=True).click()
            root.get_by_role('textbox',name='전략 이름').fill('전략 버전 2')
            root.get_by_role('button',name='전략 저장',exact=True).click()
            saved=page.evaluate("JSON.parse(localStorage.getItem('chart-atlas.strategy-library.v1'))")
            assert len(saved['records'])==1 and len(saved['records'][0]['versions'])==2
            root.get_by_role('combobox',name='저장 전략').select_option(saved['records'][0]['id']+'|1')
            root.get_by_role('button',name='저장 전략 복원',exact=True).click()
            assert root.get_by_role('textbox',name='전략 이름').input_value()=='RSI 평균회귀'
            root.get_by_role('combobox',name='저장 전략').select_option(saved['records'][0]['id']+'|1')
            root.get_by_role('button',name='저장 전략 복제',exact=True).click()
            root.get_by_role('button',name='전략 저장',exact=True).click()
            assert page.evaluate("JSON.parse(localStorage.getItem('chart-atlas.strategy-library.v1')).records.length")==2
            invalid={'schemaVersion':1,'name':'bad','entry':{'op':'eval'}}
            root.get_by_label('전략 JSON 가져오기').set_input_files({'name':'invalid.json','mimeType':'application/json','buffer':json.dumps(invalid).encode()})
            root.locator('.strategy-hero [role=status]').filter(has_text='지원하지 않는 연산자').wait_for()
        root.get_by_role("button",name="전략 비교",exact=True).click()
        assert root.get_by_role("heading",name="전략 비교 (1/4)").count()==1
        root.get_by_role("button",name="연구 노트",exact=True).click()
        root.get_by_role("textbox",name="전략 연구 메모").fill("학습 검증")
        root.get_by_role("button",name="노트 저장").click()
        page.reload()
        root.get_by_role("button",name="연구 노트",exact=True).click()
        assert root.get_by_text("1 / 50 전략 학습 완료").count()==1
        if width==390:
            root.get_by_role('button',name='전략 지도',exact=True).click()
            root.get_by_role('searchbox').fill('보호적 풋')
            root.get_by_role('button',name='학습 열기',exact=True).click()
            assert root.get_by_text('만기 순손익 (프리미엄 3)',exact=True).count()==1
            page.wait_for_function('navigator.serviceWorker.controller !== null',timeout=30000)
            page.context.set_offline(True)
            page.reload()
            root.wait_for()
            assert root.locator('.strategy-grid .strategy-card').count()==50
            page.context.set_offline(False)
        assert not errors,errors
        page.close()
    browser.close()
print("Strategy library browser checks completed (emulated viewport, not physical device)")
