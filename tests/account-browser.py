"""Run with KATALIS_RUN_BROWSER_TEST=1 via portal-access.test.mjs and Python Playwright."""
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

portal = sys.argv[1]
assert urlsplit(portal).hostname == '127.0.0.1'
origin = 'https://katalis-persama.vercel.app'


def local_only(route):
    request = route.request
    if not request.url.startswith(origin + '/'):
        return route.abort()
    headers = request.all_headers()
    headers['x-vercel-forwarded-for'] = '127.0.0.1'
    response = route.fetch(url=portal + request.url[len(origin):], headers=headers, max_redirects=0)
    route.fulfill(response=response)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    page = browser.new_page(service_workers='block')
    page.route('**/*', local_only)
    page.goto(origin + '/akun', wait_until='networkidle')
    submit = page.get_by_role('button', name='MASUK', exact=True)
    page.locator('#nis').fill('012345')
    page.locator('#password').fill('wrong')
    page.context.set_offline(True)
    page.wait_for_function('!navigator.onLine')
    submit.click()
    expect(submit).to_be_enabled()
    expect(page.locator('#nis')).to_have_value('012345')
    page.context.set_offline(False)
    page.wait_for_function('navigator.onLine')
    submit.click()
    expect(page.get_by_text('NIS atau kata sandi salah. Periksa kembali.')).to_be_visible()
    expect(submit).to_be_enabled()
    page.locator('#password').fill('012345')
    submit.click()
    logout = page.get_by_role('button', name='Keluar dari akun')
    expect(logout).to_be_visible(timeout=10000)
    logout.click()
    expect(submit).to_be_enabled()
    browser.close()
