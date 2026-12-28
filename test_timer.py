"""Browser smoke test. Only the local HTML is used."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    page = browser.new_page(reduced_motion='reduce', viewport={'width': 375, 'height': 812})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(Path('public/index.html').resolve().as_uri())
    assert page.evaluate('document.documentElement.scrollWidth') == 375
    page.click('#settings')
    page.locator('#fields input').first.fill('12')
    page.get_by_text('保存', exact=True).click()
    page.click('#add')
    assert page.is_disabled('#start')
    page.locator('#list input[placeholder]').last.fill('写真')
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
    assert not errors, errors
    browser.close()
