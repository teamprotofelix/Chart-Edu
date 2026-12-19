import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
    browser = w.chromium.launch()
    for width, height in [(320,568),(390,844),(1366,768)]:
        p = browser.new_page(viewport=dict(width=width,height=height),has_touch=True)
        p.set_default_timeout(4000)
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto(sys.argv[1])
        p.goto(sys.argv[1]+"#home")
        p.wait_for_selector(".topics a")
        assert p.locator(".topics a").count()==8
        assert not p.locator(".choices").count()
        for i in range(8):
            p.tap(f".topics a[href='#topic-{i}']")
            p.wait_for_selector(".results a")
            p.tap(".introline a")
            p.wait_for_selector(".topics:not(.results) a")
        p.fill(".overview input","배당금")
        p.locator(".results a").first.tap()
        assert p.inner_text("#dbsheet h2")=="배당금"
        p.tap(".dbtop a[href='#home']")
        p.tap(".topics a[href='#topic-1']")
        p.tap(".results a[href='#candles']")
        for i,answer in enumerate([1,0,2,1]):
            if i==0: p.tap("a[href='#practice-0']")
            p.locator(".choices button").nth((answer+1)%3).tap()
            assert not p.locator(".onward a").count()
            p.locator(".choices button").nth(answer).tap()
            if i<3: p.tap(".onward a")
        p.tap(".dbtop a[href='#desk']")
        if width<900: p.locator(".dbitem").first.tap()
        p.wait_for_selector('#deskbook canvas')
        assert p.eval_on_selector('#deskbook','n=>n.scrollWidth<=innerWidth && n.scrollHeight<=innerHeight')
        p.tap('#dbcompare')
        p.locator('.dbitem').first.tap()
        assert p.locator('#dbsheet article').count()==2
        p.tap('.dbprimary')
        p.tap('#dbcompare')
        for tab in ['용어','복습','레슨']:
            if p.is_visible('#dbopen'):
                p.tap('#dbopen')
            p.locator('#dbtabs button',has_text=tab).tap()
            if tab=='용어':
                p.fill('#deskbook input','배당금')
            p.locator('.dbitem').first.tap()
            if tab=='용어':
                p.locator('#dbsheet button',has_text='복습에 저장').tap()
            if tab=='복습':
                assert p.inner_text('#dbsheet h2')=='배당금'
                assert p.is_visible("#dbsheet button")
                p.tap('#dbsheet button')
        p.tap('.dbprimary')
        p.tap('.dbprimary')
        p.locator('#dbsheet button').first.tap()
        p.wait_for_selector('#dbsheet .dbnote')
        p.tap('#deskbook a:not(.wordmark)[href="#home"]')
        p.wait_for_selector(".topics")
        assert not p.is_visible("#glossary-grid")
        p.tap(".dbtop a[href='#tools']")
        p.tap(".tools a[href='#observatory']")
        p.wait_for_selector("#obs-canvas")
        p.tap("#deskback")
        p.wait_for_selector(".topics")
        assert not errors, errors
        p.close()
    browser.close()
