import sys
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
        root.get_by_role("button",name="즐겨찾기",exact=True).click()
        root.get_by_role("button",name="학습 완료",exact=True).click()
        root.get_by_role("button",name="조건 평가 실험",exact=True).click()
        assert root.get_by_text("Strategy Builder",exact=False).count()>0
        root.get_by_role("button",name="전략 저장",exact=True).click()
        root.get_by_role("button",name="전략 비교",exact=True).click()
        assert root.get_by_role("heading",name="전략 비교 (1/4)").count()==1
        root.get_by_role("button",name="연구 노트",exact=True).click()
        root.get_by_role("textbox",name="전략 연구 메모").fill("학습 검증")
        root.get_by_role("button",name="노트 저장").click()
        page.reload()
        root.get_by_role("button",name="연구 노트",exact=True).click()
        assert root.get_by_text("1 / 50 전략 학습 완료").count()==1
        assert not errors,errors
        page.close()
    browser.close()
print("Strategy library browser checks completed (emulated viewport, not physical device)")
