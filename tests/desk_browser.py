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
                p.tap('.dbprimary')
                p.tap('#dbsheet button')
        p.tap('.dbprimary')
        p.tap('.dbprimary')
        p.locator('#dbsheet button').first.tap()
        p.wait_for_selector('#dbsheet .dbnote')
        p.tap('#deskbook a[href="#home"]')
        p.tap('#deskback')
        p.wait_for_selector('#dbsheet')
        assert not errors, errors
        p.close()
    browser.close()
