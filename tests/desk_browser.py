import time
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
    browser = w.chromium.launch()
    for suffix in ['','#home','#desk','#read-0-0','#observatory']:
     p=browser.new_page(service_workers='block')
     p.add_init_script("""window.framesSeen=[];function sample(){
      const visible=q=>document.querySelector(q)?.checkVisibility({visibilityProperty:true})
      if(visible('#main')||visible('.welcome')||visible('#dbsheet'))framesSeen.push([visible('#main'),visible('.welcome'),visible('#dbsheet')])
      requestAnimationFrame(sample)
     } requestAnimationFrame(sample)""")
     def slow(r):
      time.sleep(.7)
      r.continue_()
     p.route('**/desk.mjs',slow)
     p.goto(sys.argv[1]+suffix)
     p.wait_for_timeout(250)
     expected = 0 if suffix == '#observatory' else 2 if suffix == '#read-0-0' else 1
     frames = p.evaluate('framesSeen')
     assert frames and all(frame[expected] and sum(bool(v) for v in frame)==1 for frame in frames), suffix
     p.close()
    # Check the response before any module runs, including stale bookmarks.
    for suffix in ("", "#home", "#desk"):
        cold = browser.new_page(java_script_enabled=False)
        cold.goto(sys.argv[1]+suffix)
        assert cold.locator('#home .topics a:visible').count()==8
        assert not cold.is_visible("#main")
        cold.close()
    for width, height in [(320,568),(390,844),(1366,768)]:
        p = browser.new_page(viewport=dict(width=width,height=height),has_touch=True)
        p.set_default_timeout(4000)
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto(sys.argv[1])
        for suffix in ("#desk","#home"):
            p.goto(sys.argv[1]+suffix)
            p.reload()
            p.wait_for_selector(".topics a")
            assert p.locator('#home .topics a:visible').count()==8
            assert not p.is_visible('#dbsheet')
            assert p.eval_on_selector('#classroom','n=>n.scrollHeight<=n.clientHeight+1')
        p.evaluate('navigator.serviceWorker.ready')
        p.wait_for_function('!!navigator.serviceWorker.controller')
        p.context.set_offline(True)
        p.goto(sys.argv[1]+"#desk")
        p.reload()
        p.wait_for_selector(".topics a")
        assert not p.is_visible('#dbsheet')
        p.context.set_offline(False)
        p.wait_for_selector(".topics a")
        assert p.locator(".topics a").count()==8
        assert not p.locator(".choices").count()
        for i in range(8):
            p.tap(f".topics a[href='#topic-{i}']")
            p.wait_for_selector("#drawer .results a")
            p.tap("#drawer .introline a")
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
        p.tap(".dbtop a[href='#home']")
        p.tap(".topics a[href='#topic-3']")
        p.tap(".results a[href='#read-0-0']")
        p.wait_for_selector('#deskbook canvas')
        assert p.eval_on_selector('#deskbook','n=>n.scrollWidth<=innerWidth && n.scrollHeight<=innerHeight')
        p.tap('.magnify [aria-label="차트 확대"]')
        assert p.inner_text(".magnify output")=="200%"
        p.get_by_text('크게 보기',exact=True).click()
        p.wait_for_selector(".focuschart canvas")
        p.get_by_text('← 학습으로',exact=True).click()
        p.tap('#dbcompare')
        p.locator('.dbitem').first.tap()
        assert p.locator('#dbsheet article').count()==2
        p.tap('#shelf')
        p.locator('#dbtabs button',has_text='레슨').tap()
        p.locator('.dbitem').first.tap()
        p.tap('.dbprimary')
        p.locator('#tabs button',has_text='이동평균선 교차').tap()
        p.wait_for_selector('#dbsheet.double')
        assert p.locator('.magnify output').first.inner_text()=='200%'
        p.tap('.dbprimary')
        p.tap('#dbcompare')
        for tab in ['용어','복습','레슨']:
            if p.is_visible('#dbopen'):
                p.tap('#dbopen')
            p.locator('#dbtabs button',has_text=tab).tap()
            if tab=='용어':
                p.fill('#deskbook aside input','배당금')
            p.locator('.dbitem').first.tap()
            if tab=='용어':
                p.locator('#dbsheet button',has_text='복습에 저장').tap()
            if tab=='복습':
                assert p.inner_text('#dbsheet h2')=='배당금'
                assert p.is_visible("#dbsheet button")
                p.tap('#dbsheet button')
        p.tap('.dbprimary')
        p.get_by_text('연습 문제로 이동',exact=True).click()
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
