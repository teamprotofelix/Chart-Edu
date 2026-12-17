"""Real UI round trip and imported review isolation in a clean browser profile."""
import sys
from playwright.sync_api import sync_playwright, expect

url, engine = sys.argv[1:]
errors = []


def fresh():
    page = browser.new_page(viewport={"width": 1440, "height": 980})
    page.on("dialog", lambda dialog: dialog.accept())
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    page.locator("a.arena-open").click()
    return page, page.locator("#replay")


def click(name):
    root.get_by_role("button", name=name, exact=True).first.click()


def choose(label, value):
    root.get_by_role("combobox", name=label, exact=True).select_option(value)


def start(index, retry):
    choose("훈련 모드", "블라인드")
    root.locator(".cards article").nth(index).get_by_role("button").click()
    expect(root.locator("aside")).to_be_visible()
    assert page.evaluate("""id=>Object.keys(localStorage)
        .filter(k=>k.startsWith('chart-atlas.replay.1.'))
        .map(k=>JSON.parse(localStorage[k]).data)
        .filter(s=>s.id===id && !s.imported)
        .sort((a,b)=>b.created-a.created)[0].retry""", index) is retry


def decide(action):
    choose("과제 응답", "예")
    choose("구조 가설", "상승")
    choose("전략 진입 조건", "충족")
    choose("결정", action)
    if action == "가상 매수":
        stop = root.get_by_label("손절", exact=True)
        if not stop.is_visible():
            root.get_by_text("위험 계획 · 가상 체결 설정", exact=True).click()
        stop.fill("1")
        root.get_by_label("목표", exact=True).fill("1000")
    click("판단 요약")
    click("판단 확정")


def resume():
    page.reload()
    root.get_by_text("이어서 하기", exact=False).first.click()
    expect(root.locator("aside")).to_be_visible()


with sync_playwright() as pw:
    browser = getattr(pw, engine).launch()
    page, root = fresh()
    start(20, False)
    decide("가상 매수")
    click("다음 판단 또는 끝까지")
    decide("유지")
    click("다음 시가 청산 예약")
    resume()
    expect(root.locator(".studio")).to_contain_text("청산 예약")
    click("다음 봉")
    root.get_by_text("시점 이동 · 저장", exact=True).click()
    click("진행 저장")
    resume()
    expect(root.locator(".studio")).to_contain_text("청산 1건")
    click("전체 공개 및 복기")
    expect(root.locator("section")).to_contain_text("순손익")
    page.reload()
    click("기록 · 성취도")
    expect(root.locator(".cards")).to_contain_text("최초 시험")
    expect(root.locator(".cards")).to_contain_text("점 / 1회")
    click("복기 열기")
    root.get_by_text("거래 시간순 기록", exact=True).click()
    expect(root.get_by_text("보유 유지", exact=False).first).to_be_visible()
    expect(root.get_by_text("수동 청산 예약", exact=False)).to_be_visible()
    click("기록 · 성취도")
    with page.expect_download() as downloaded:
        click("세션 JSON")
    payload = downloaded.value.path().read_bytes()
    page.close()

    page, root = fresh()
    click("기록 · 성취도")
    root.get_by_text("세션 JSON 복원", exact=False).click()
    root.get_by_label("세션 복원", exact=True).set_input_files(
        {"name": "session.json", "mimeType": "application/json", "buffer": payload})
    expect(root).to_contain_text("가져온 실습 사본")
    click("훈련소")
    start(20, False)
    click("기록 · 성취도")
    click("복기 열기")
    expect(root.locator("section")).to_contain_text("순손익")
    page.reload()
    click("기록 · 성취도")
    expect(root.locator(".cards article")).to_have_count(0)
    expect(root).to_contain_text("학습 배지 · 80점 이상 · 아직 없음")
    for index in (20, 21, 22, 23):
        click("훈련소")
        start(index, index != 23)
    assert not errors, errors
    browser.close()
    print("PASS", engine, "hold, reserve, restore, review, export, unopened vs viewed copies")
