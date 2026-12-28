"""Browser smoke tests. Only the local HTML is used; each scenario runs in its own browser."""
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from playwright.sync_api import sync_playwright

URL = Path('public/index.html').resolve().as_uri()


def add_tasks(page, *names):
    for name in names:
        page.click('#add')
        assert page.is_disabled('#start')
        page.locator('#list input[placeholder]').last.fill(name)


def timer_cycle(page):
    page.goto(URL)
    assert page.evaluate('document.documentElement.scrollWidth') == 375
    page.click('#settings')
    page.locator('#fields input').first.fill('12')
    page.get_by_text('保存', exact=True).click()
    add_tasks(page, '英語', '読書', '写真')
    page.locator('input[type=range]').first.press('ArrowRight')
    assert sum(int(value[:-1]) for value in page.locator('output').all_text_contents()) == 100
    page.click('#start')
    for i in range(4):
        page.wait_for_selector('#clock')
        assert page.inner_text('#clock').startswith(('12:', '11:'))
        assert not page.is_visible('#controls')
        page.click('#clock')
        title = page.inner_text('#task')
        page.reload()
        assert page.inner_text('#task') == title
        page.click('#resume')
        # Advance the deadline without waiting for a full session.
        page.evaluate('data.session.until=0;tick()')
        assert page.inner_text('#task') == ('長休憩' if i == 3 else '休憩')
        page.click('#clock')
        page.click('#skip')
    page.wait_for_selector('#clock')
    assert page.evaluate('data.round') == 1


def task_storage(page):
    names = lambda: page.locator('#list input[placeholder]').evaluate_all('a => a.map(e => e.value)')
    page.goto(URL)
    assert names() == [] and page.is_disabled('#start')
    add_tasks(page, '英語', '読書')
    page.reload()
    assert names() == ['英語', '読書'] and page.is_enabled('#start')
    for _ in range(2):
        page.locator('#list button').first.click()
    page.reload()
    assert names() == [] and page.is_disabled('#start')
    add_tasks(page, '写真')
    assert page.locator('output').all_text_contents() == ['100%']
    # Untouched samples saved by the old version disappear; edited lists and settings stay.
    old = '''names => localStorage.setItem(key, JSON.stringify(
        {names, weights: [30, 25, 25, 20], times: [50, 5, 20, 4], round: 2}))'''
    page.evaluate(old, ['イラスト', '英語', 'プログラミング', '読書'])
    page.reload()
    assert names() == [] and page.evaluate('times[0]') == 50
    page.evaluate(old, ['イラスト', '英語', 'プログラミング', '料理'])
    page.reload()
    assert names() == ['イラスト', '英語', 'プログラミング', '料理']


def landing(page):
    page.goto(URL)
    result = page.evaluate('''() => {
        names.push('a', 'b', 'c', 'd'); weights.push(40, 34, 25, 1); render();
        const count = [0, 0, 0, 0], inside = [], n = 4000;
        for (let i = 0; i < n; i++) {
            const s = pickLaunch();
            while (!s.done) step(s);
            const w = winner(s), at = (360 - (s.angle % 360)) % 360 / 3.6;
            const from = weights.slice(0, w).reduce((a, b) => a + b, 0);
            if (at < from || at > from + weights[w]) throw Error('pointer is outside the winner');
            if (!w) inside.push((at - from) / weights[w]);
            count[w]++;
            theta = s.angle;
        }
        const chi = count.reduce((a, c, i) => a + (c - n * weights[i] / 100) ** 2 / (n * weights[i] / 100), 0);
        return {chi, low: Math.min(...inside), high: Math.max(...inside)};
    }''')
    assert result['chi'] < 27.9, result  # 3 degrees of freedom, p = 1e-5 or so
    assert result['low'] < 0.1 and result['high'] > 0.9, result  # not always centred


def real_spin(page):
    page.goto(URL)
    add_tasks(page, '英語', '読書')
    page.evaluate('() => { const f = playClack; window.clacks = 0; playClack = (...a) => { clacks++; f(...a); }; }')
    box = page.evaluate('getComputedStyle(disc).transform')
    page.click('#start')
    page.wait_for_timeout(1000)
    assert page.evaluate('getComputedStyle(disc).transform') != box
    assert page.evaluate("getComputedStyle($('#frame')).transform") == 'none'
    assert page.evaluate('audio.state') == 'running'
    page.wait_for_selector('#clock', timeout=30000)
    assert page.evaluate('clacks') > 50
    assert page.inner_text('#task') in ('英語', '読書')


def break_editing(page):
    page.goto(URL)
    add_tasks(page, '英語', '読書')
    page.evaluate('() => { const f = playAlarm; window.alarms = []; playAlarm = k => { alarms.push(k); f(k); }; }')
    page.click('#start')
    page.wait_for_selector('#clock')
    assert not page.is_visible('#list')
    page.evaluate('data.session.until=0;tick()')
    # Home is back, the small timer keeps running, and nothing overflows.
    assert page.evaluate('alarms') == [0, 1] and page.evaluate('audio.state') == 'running'
    assert page.is_visible('#list') and not page.is_visible('#start')
    assert page.locator('#stage').bounding_box()['height'] < 100
    before = page.inner_text('#clock')
    page.click('#add')
    page.locator('#list input[placeholder]').last.type('写真 整理')  # Space must not pause
    assert page.evaluate('names') == ['英語', '読書', '写真 整理']
    page.locator('input[type=range]').first.press('ArrowRight')
    assert page.evaluate('weights.reduce((a, b) => a + b)') == 100
    page.locator('#list button').nth(1).click()
    assert page.evaluate('names') == ['英語', '写真 整理']
    page.wait_for_function('t => $("#clock").innerText !== t', arg=before)
    assert not page.is_visible('#controls')
    page.click('#clock')
    assert page.is_visible('#skip')
    assert page.evaluate('document.documentElement.scrollWidth') == 375
    page.reload()
    assert page.inner_text('#task') == '休憩' and page.is_visible('#list')
    page.click('#resume')
    # An open dialog must not cover the next draw.
    page.click('#settings')
    page.evaluate('data.session.until=0;tick()')
    assert not page.is_visible('dialog')
    page.wait_for_function('data.session && !data.session.mode')
    assert page.evaluate('data.round') == 2 and not page.is_visible('#list')
    # With no drawable task the app waits at home instead of spinning.
    page.evaluate('data.session.until=0;tick()')
    page.locator('#list button').first.click()
    page.locator('#list button').first.click()
    page.evaluate('data.session.until=0;tick()')
    assert not page.is_visible('#stage') and page.is_disabled('#start')
    assert page.title() == 'Roulette Pomo' and page.evaluate('data.round') == 3
    add_tasks(page, '料理')
    page.click('#start')
    page.wait_for_selector('#clock')
    assert page.inner_text('#task') == '料理'
    page.wait_for_function('audio.state === "suspended"')


def background_tab(page):
    # Hidden tabs get no animation frames and throttled intervals, but the next session must still start.
    page.add_init_script('window.requestAnimationFrame = window.setInterval = () => 0')
    page.goto(URL)
    add_tasks(page, '英語')
    page.click('#start')
    page.wait_for_selector('#clock', timeout=30000)
    assert page.inner_text('#task') == '英語'


def run(scenario):
    motion = 'no-preference' if scenario in (real_spin, background_tab) else 'reduce'
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        page = browser.new_page(reduced_motion=motion, viewport={'width': 375, 'height': 812})
        page.route('https://**', lambda route: route.abort())
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        scenario(page)
        assert not errors, errors
        browser.close()
    print('ok', scenario.__name__)


if __name__ == '__main__':
    with ThreadPoolExecutor() as pool:
        list(pool.map(run, [timer_cycle, task_storage, break_editing, landing, real_spin, background_tab]))
