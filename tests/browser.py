"""Optional full-browser release gate. Install playwright and Chromium first.
Start python3 -m http.server 8080 in repository root.
Run python3 tests/browser.py http://127.0.0.1:8080/
This file is a test plan in executable form; its results are not asserted in the release report.
"""
import sys
import json
from playwright.sync_api import sync_playwright, expect

base = (sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:8080/").rstrip("/") + "/"
rooms = ["academy","observatory","strategies","strategy-lab","replay","trading","risk","my-academy"]
with sync_playwright() as p:
    browser = p.chromium.launch()
    context = browser.new_context(viewport={"width":1440,"height":900})
    page = context.new_page()
    errors=[]
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(base+"#home")
    expect(page.locator("#academy-rooms > .foundation-grid > .foundation-card")).to_have_count(8)
    expect(page.locator("#lessons-grid button[data-lesson]")).to_have_count(180)
    assert page.evaluate("window.ATLAS_ACADEMY.bank.length")==75
    expect(page.locator(".expanded-course")).to_have_count(6)
    expect(page.locator(".expanded-path")).to_have_count(10)
    expect(page.locator(".expanded-experiment")).to_have_count(6)
    page.goto(base+"#expanded-courses")
    page.locator("#expanded-search-input").fill("PER")
    expect(page.locator("#expanded-search-results")).to_contain_text("PER")
    page.locator("#expanded-search-input").fill("")
    page.goto(base+"#expanded-experiments")
    first_lab = page.locator(".expanded-experiment").first
    first_lab.locator("input").nth(1).fill("10")
    first_lab.locator("input").nth(2).fill("2")
    first_lab.locator("input").nth(3).fill("0")
    expect(first_lab.locator(".expanded-output")).to_contain_text("1,210,000")
    first_lab.locator("input").nth(1).fill("-60")
    expect(first_lab.locator(".expanded-output")).to_contain_text("160,000")
    expect(first_lab.locator(".expanded-output")).to_contain_text("모형 적용 범위 초과")
    expect(first_lab.locator(".expanded-output")).to_contain_text("단리 산술 결과가 음수")
    first_lab.locator("button").click()
    page.goto(base+"#glossary")
    page.locator("#glossary-category").select_option("1")
    page.locator("#glossary-favorites-only").check()
    page.goto(base+"#expanded-courses")
    page.locator("#expanded-search-input").fill("PER")
    page.locator("#expanded-search-results").get_by_role("link", name="PER · Price Earnings Ratio", exact=True).click()
    expect(page.locator("#glossary-category")).to_have_value("0")
    expect(page.locator("#glossary-favorites-only")).not_to_be_checked()
    expect(page.locator("#glossary-grid [data-term-favorite=\"PER\"]")).to_be_visible()
    page.goto(base+"#expanded-courses")
    page.locator("#expanded-search-input").fill("")
    assert page.evaluate("window.ATLAS_DATA.glossary.length")==200
    page.locator(".expanded-course button").first.click()
    expect(page.locator(".expanded-assessment").first.locator(".quiz-option")).to_have_count(4)
    page.locator(".expanded-assessment").first.locator(".quiz-option").first.click()
    expect(page.locator(".expanded-assessment").first.locator("button").last).to_be_enabled()
    for room in rooms:
        page.goto(base+"#/"+room)
        expect(page.locator('.foundation-card a[data-room="'+room+'"]')).to_have_attribute("aria-current","location")
    for lesson in range(1,181):
        page.goto(base+"#/lesson/"+str(lesson))
        expect(page.locator("#lesson-dialog")).to_be_visible()
        assert page.evaluate("document.querySelector('#dialog-series').textContent").find("LESSON "+str(lesson).zfill(2))>=0
        page.locator("#dialog-close").click()
    page.goto(base+"#/lesson/134")
    expect(page.locator("#lesson-article [data-series=\"SMA2\"]")).to_have_count(2)
    expect(page.locator("#lesson-article [data-series=\"SMA4\"]")).to_have_count(2)
    assert page.locator("#lesson-article .expanded-cross-marker").count()>=3
    page.locator("#dialog-close").click()
    page.goto(base+"#/lesson/147")
    expect(page.locator("#lesson-article [data-series=\"하단 −2σ\"]")).to_have_count(2)
    page.locator("#dialog-close").click()
    for lid in (120,121,122,124):
        page.goto(base+"#/lesson/"+str(lid))
        assert page.locator("#lesson-article [data-candle]").count()>=4
        page.locator("#dialog-close").click()
    page.goto(base+"#/lesson/81")
    expect(page.locator("#lesson-dialog")).to_be_visible()
    expect(page.locator("#lesson-article .expanded-case-grid")).to_be_visible()
    page.locator("[data-lesson-favorite]").click()
    expect(page.locator("[data-lesson-favorite]")).to_have_attribute("aria-pressed","true")
    page.locator("#dialog-close").click()
    page.goto(base+"#/lesson/999")
    expect(page.locator("#foundation-route-status")).to_contain_text("존재하지 않는 레슨")
    page.goto(base+"#/academy")
    page.goto(base+"#/lesson/1")
    expect(page.locator("#lesson-dialog")).to_be_visible()
    page.go_back()
    expect(page.locator("#lesson-dialog")).not_to_be_visible()
    page.goto(base+"#curriculum")
    expect(page.locator("#lessons-grid button[data-lesson]")).to_have_count(180)
    page.goto(base+"#laboratory")
    for tf in (3,5,9):
        page.locator('#tf-group button[data-tf="'+str(tf)+'"]').click()
        expect(page.locator("#chart-subtitle")).to_contain_text(str(tf)+"분봉")
    page.goto(base+"#dojo")
    page.locator("#dojo-start").click()
    expect(page.locator("#dojo-options button")).to_have_count(4)
    page.locator("#dojo-options button").first.click()
    expect(page.locator("#dojo-feedback")).to_be_visible()
    page.goto(base+"#/my-academy")
    backup={"app":"chart-atlas","schemaVersion":1,"completed":[1,2],"dojo":{"total":1,"missed":["C001"]},"theme":"dark","recent":None}
    page.once("dialog",lambda d:d.accept())
    page.locator("#foundation-restore").set_input_files({"name":"backup.json","mimeType":"application/json","buffer":json.dumps(backup).encode()})
    expect(page.locator("#foundation-progress")).to_contain_text("2 / 180")
    with page.expect_download() as download:
        page.locator("#foundation-backup").click()
    saved=json.loads(download.value.path().read_text())
    assert saved["completed"]==[1,2]
    assert 81 in saved["expanded"]["lessonFavorites"]
    for theme in ("light","dark","system"):
        page.locator("#foundation-theme").select_option(theme)
        page.reload()
        expect(page.locator("html")).to_have_attribute("data-preference",theme)
        for width in (320,390,768,1024,1280,1440,1920):
            page.set_viewport_size({"width":width,"height":900})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), (theme,width)
    page.evaluate("navigator.serviceWorker.ready")
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    context.set_offline(True)
    page.goto(base+"#/academy")
    page.reload(wait_until="load")
    expect(page.locator("#lessons-grid button[data-lesson]")).to_have_count(180)
    expect(page.locator("#academy-rooms > .foundation-grid > .foundation-card")).to_have_count(8)
    page.goto(base+"#/lesson/2")
    expect(page.locator("#lesson-dialog")).to_be_visible()
    assert not errors, errors
    context.close()
    browser.close()
print("PASS: integrated Chromium browser gate")
