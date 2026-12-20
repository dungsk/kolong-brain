"""375px smoke (plan.md 8-11): office -> a case solved by clicks -> alibi table -> baseball -> digit span -> auction -> quiz -> stats -> ?dev=1 panel.
Fails on any console error, page error or sideways overflow. Set BRAIN_SHOTS=<dir> to save the 5 evidence screenshots."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def translate_path(self, path):
        # the pages read the friends' pictures and the counter from the sibling apps, so serve them side by side like the real site
        name, _, rest = path.lstrip("/").partition("/")
        self.directory = str(APPS / {"kolong": "kolong-game"}.get(name, name))
        return super().translate_path("/" + rest)


APPS = Path(__file__).resolve().parents[2]
SHOTS = os.environ.get("BRAIN_SHOTS")
NO_DEV = "!document.querySelector('#devPanel, #devNotes, .devnotes, #devnotesCss') && localStorage.getItem('kolong-devnotes') === null"


def shot(page, name):
    if SHOTS:
        page.screenshot(path=str(Path(SHOTS) / name), full_page=True, animations="disabled")


def no_overflow(page, where):
    assert page.evaluate("document.documentElement.scrollWidth <= 375"), "overflow: " + where


# presses what the game's own solver would press, on the real buttons
SOLVE = """async ([id, file, seed]) => {
  const C = await import('./js/core.js'), m = await import(`./js/mind/${file}.js`);
  const g = id === 'case' ? m.daily : Object.values(m).filter(Array.isArray).flat().find(x => x?.id === id);
  let s = g.make(0, C.mulberry32(id === 'case' ? C.seedFrom(C.dayIndex(C.kstDate(Date.now())) * 37 + 11) : seed));
  for (let i = 0; i < 99 && !g.end(s); i++) {
    const k = g.solve(s), b = document.querySelector(`.paper [data-k="${CSS.escape(String(k))}"]`);
    if (!b || b.disabled) throw new Error(`${id}: no button for ${k}`);
    b.click(); s = g.press(s, k);
  }
}"""


def play_mind(page, game, file):
    page.goto(page.url.split("#")[0] + "#" + game)
    expect(page.locator(".paper h2")).to_be_visible()
    no_overflow(page, game)
    page.evaluate(SOLVE, [game, file, 4242])
    expect(page.locator(".verdict.win")).to_be_visible()
    no_overflow(page, game + " end")


def slow_picture(page):
    """The photo's clock must wait for the photo, or a slow phone shows an empty room."""
    held = []
    page.route("**/items/*.svg", lambda route: held.append(route))
    page.goto(page.url.split("#")[0] + "&slow=1#scene", wait_until="domcontentloaded")
    expect(page.locator(".paper .room")).to_be_visible()
    burning = "document.querySelector('.fuse i').style.animationName === 'burn'"
    page.wait_for_timeout(600)
    assert held and not page.evaluate(burning), "the clock ran before the picture came"
    page.unroute("**/items/*.svg")
    for route in held:
        route.continue_()
    page.wait_for_function(burning)


def play_baseball(page):
    page.goto(page.url.split("#")[0] + "#home")
    page.locator('[data-game="baseball"]').click()
    page.get_by_role("button", name="아무거나").click()
    page.get_by_role("button", name="이걸로 시작").click()
    guesses = ["123", "456", "789", "147", "258", "369", "159", "357", "248", "268", "349", "567"]
    for g in guesses:
        if page.locator(".pl-result").count():
            break
        for d in g:
            page.locator(".kp-key", has_text=d).first.click()
        page.get_by_role("button", name="부르기").click()
    expect(page.locator(".pl-result")).to_be_visible()
    assert page.locator(".pl-fork").count() >= 1
    no_overflow(page, "baseball")
    shot(page, "baseball-375.png")


def play_digits(page):
    page.goto(page.url.split("#")[0] + "#home")
    page.locator('[data-game="digits"]').click()
    for _ in range(2):
        expect(page.locator(".mem-show")).to_be_visible()
        if SHOTS and not os.path.exists(Path(SHOTS) / "memory-375.png"):
            shot(page, "memory-375.png")
        expect(page.locator(".kp")).to_be_visible(timeout=10000)
        n = page.locator(".kp-slot").count()
        for _ in range(n):
            page.locator(".kp-key", has_text="0").first.click()
        page.get_by_role("button", name="확인").click()
    expect(page.locator(".pl-result")).to_be_visible()
    no_overflow(page, "digits")


def play_auction(page):
    page.goto(page.url.split("#")[0] + "#home")
    page.locator('[data-game="auction"]').click()
    for r in range(9):
        page.locator(".au-card:enabled").first.click()
        if r == 4:
            shot(page, "auction-375.png")
    expect(page.locator(".pl-result")).to_be_visible()
    assert page.locator(".au-hist li").count() == 9
    no_overflow(page, "auction")


def play_quiz(page):
    page.goto(page.url.split("#")[0] + "#home")
    page.locator('[data-game="quiz"]').click()
    cards = page.locator(".qz")
    expect(cards).to_have_count(3)
    for i in range(3):
        cards.nth(i).locator(".qz-choice").first.click()
        expect(cards.nth(i).locator(".qz-sol")).to_be_visible()
    no_overflow(page, "quiz")
    cards.first.scroll_into_view_if_needed()
    shot(page, "quiz-375.png")
    saved = page.evaluate("Object.values(JSON.parse(localStorage.getItem('kolong-brain')).quiz)[0]")
    assert len(saved["answers"]) == 3, saved


def play_cards(page, base):
    """The card room: a whole match of Indian poker by buttons, with the coach's advice on the first choice."""
    page.goto(base + "cards.html")
    expect(page.locator(".pick")).to_have_count(6)
    no_overflow(page, "cards")
    page.locator(".pick").first.click()
    page.locator("#hint").click()
    expect(page.locator("#acts .top")).to_have_count(1)
    page.clock.install()
    for _ in range(90):
        if page.locator("#over").is_visible():
            break
        if page.locator("#acts button:enabled").count():
            page.locator("#acts button:enabled").last.click()
        else:
            page.clock.run_for(800)
    expect(page.locator("#mean")).to_contain_text("훈수 점수")
    no_overflow(page, "indian poker")


def check_page(base):
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        context = browser.new_context(viewport={"width": 375, "height": 812}, service_workers="block")
        page = context.new_page()
        page.route("https://**/*", lambda route: route.fulfill(status=200, body=""))
        page.on("pageerror", lambda e: errors.append(e.stack or str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.set_default_timeout(8000)
        page.goto(base + "?seed=4242#home", wait_until="domcontentloaded")
        expect(page.locator(".file")).to_have_count(16)
        expect(page.locator("#today h2")).to_be_visible()
        assert page.evaluate(NO_DEV), "dev UI without ?dev=1"
        no_overflow(page, "home")
        for game, file in (("case", "case"), ("scene", "memory"), ("who", "reason"), ("bent", "argue")):
            play_mind(page, game, file)
        slow_picture(page)
        play_baseball(page)
        play_digits(page)
        play_auction(page)
        play_quiz(page)
        page.goto(base + "?seed=4242#stats")
        expect(page.locator(".book")).to_have_count(3)
        no_overflow(page, "stats")
        recs = page.evaluate("JSON.parse(localStorage.getItem('kolong-brain')).records.length")
        assert recs == 3, recs
        assert page.evaluate(NO_DEV), "dev UI without ?dev=1"
        # dev panel on the auction screen, mid-game
        page.goto(base + "?dev=1&seed=4242#play/auction/easy", wait_until="domcontentloaded")
        expect(page.locator("#devPanel")).to_be_visible()
        page.locator(".au-card:enabled").first.click()
        page.locator(".au-card:enabled").first.click()
        info = page.locator("#devPanel").evaluate("n => ({ title: n.querySelector('summary').textContent, cells: n.querySelectorAll('td').length, empty: [...n.querySelectorAll('td')].filter(c => !c.textContent.trim()).length })")
        assert info["cells"] > 15 and info["empty"] == 0, ascii(info)
        expect(page.locator("#devNotes .devnotes")).to_be_visible()
        if os.path.exists(Path(__file__).resolve().parents[1] / "dev-private" / "strategy.json"):
            expect(page.locator(".dv-st")).to_be_visible()
        no_overflow(page, "dev")
        if SHOTS:
            page.locator("#devPanel").scroll_into_view_if_needed()
            page.screenshot(path=str(Path(SHOTS) / "dev-375.png"), full_page=True, animations="disabled")
        play_cards(page, base)
        assert not errors, ascii(errors)
        browser.close()
    print("375px: office, case, scene, alibi, bent, baseball, digits, auction, quiz 3, stats, dev panel, cards; no errors, no overflow")


if __name__ == "__main__":
    handler = partial(QuietHandler, directory=APPS)
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            check_page(f"http://127.0.0.1:{server.server_port}/kolong-brain/")
        finally:
            server.shutdown()
