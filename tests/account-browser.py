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
    for width in (320, 840, 1440):
        page.set_viewport_size({'width': width, 'height': 860})
        page.goto(origin + '/', wait_until='networkidle')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        expect(page.locator('footer a[href="https://persama.my.id"]')).to_be_visible()
        expect(page.locator('#cara-kerja + ol img')).to_have_count(4)
        page.locator('summary').first.click()
        expect(page.locator('details[open] p').first).to_be_visible()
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
    held = []
    page.route('**/akun/tindakan/masuk', lambda route: held.append(route), times=1)
    submit.click()
    expect(page.locator('[data-pending]')).to_be_disabled(timeout=2500)
    expect(page.locator('[data-pending]')).to_have_attribute('data-pending', 'Memeriksa akun')
    expect(page.get_by_text('Masih menunggu respons server')).to_be_visible(timeout=3500)
    assert page.locator('[data-pending]').evaluate('el => el.getAnimations({subtree:true}).length > 0')
    assert len(held) == 1
    local_only(held.pop())
    expect(page.get_by_text('NIS atau kata sandi salah. Periksa kembali.')).to_be_visible()
    expect(submit).to_be_enabled()
    page.locator('#password').fill('012345')
    submit.click()
    logout = page.get_by_role('button', name='Keluar dari akun')
    expect(logout).to_be_visible(timeout=10000)
    for width in (390, 1200):
        page.set_viewport_size({'width': width, 'height': 900})
        phone = origin + '/akun/kelola/telepon'
        page.goto(phone, wait_until='networkidle')
        page.locator('#nomor').fill('081234567890')
        page.route('**/akun/tindakan/telepon', lambda route: held.append(route), times=1)
        page.get_by_role('button', name='Simpan nomor').click()
        expect(page.locator('form [data-pending]')).to_have_attribute('data-pending', 'Menyimpan nomor')
        expect(page.locator('#nomor')).to_be_visible()
        expect(page.get_by_text('Masih menunggu respons server')).to_be_visible()
        local_only(held.pop())
        expect(page).to_have_url(phone + '?pesan=teleponTersimpan')
        expect(page.get_by_role('heading', name='Nomor tersimpan')).to_be_visible()
        expect(page.get_by_text('Pengajuan terbaru')).to_have_count(0)
        art = page.locator('[data-art=Simpan]')
        expect(art).to_be_visible()
        expect(art).to_contain_text('•••• 7890')
        assert '081234567890' not in page.content()
        assert art.bounding_box()['width'] == 270
        page.get_by_role('link', name='Kelola nomor').click()
        expect(page).to_have_url(phone)
        expect(page.locator('#nomor')).to_have_value('')
        assert '081234567890' not in page.content()
        page.locator('[name=konfirmasi]').check()
        page.get_by_role('button', name='Hapus nomor', exact=True).click()
        expect(page).to_have_url(phone + '?pesan=teleponDihapus')
        expect(page.locator('[data-art=Hapus]')).to_be_visible()
        page.get_by_role('link', name='Kembali ke Akun').click()
        expect(logout).to_be_visible()
        expect(page.locator('[data-art]')).to_have_count(0)
    for width in (375, 768, 1440):
        page.set_viewport_size({'width': width, 'height': 860})
        for path in ('/', '/lomba', '/lomba/lomba-uji-kontrak', '/akun/daftar/lomba-uji-kontrak', '/kalender', '/aspirasi'):
            page.goto(origin + path, wait_until='networkidle')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (path, width)
            if path == '/':
                expect(page.locator('a[href="https://persama.my.id"]')).to_be_visible()
                assert page.locator('header:visible').first.bounding_box()['height'] < 100
                assert page.evaluate('Array.from(document.images).every(img => img.naturalWidth > 0)')
            if path == '/lomba':
                trophy = page.locator('svg[data-art="Piala"]').first
                expect(trophy).to_be_visible()
                assert trophy.evaluate('el => el.getAnimations({subtree:true}).length > 0')
                page.emulate_media(reduced_motion='reduce')
                assert trophy.evaluate('el => el.getAnimations({subtree:true}).length === 0')
                page.emulate_media(reduced_motion='no-preference')
            if path.startswith('/akun/daftar/'):
                expect(page.get_by_role('button', name='Kirim pengajuan', exact=True)).to_be_disabled()
            if path == '/aspirasi':
                expect(page.locator('input[value=tanpa-nama]')).to_be_checked()
                page.get_by_role('button', name='Kebijakan Privasi').click()
                expect(page.get_by_role('dialog')).to_be_visible()
                page.keyboard.press('Escape')
                expect(page.get_by_role('dialog')).to_be_hidden()
                expect(page.locator('input[value=dengan-nama]')).to_be_disabled()
                message = page.locator('#pesan-aspirasi')
                expect(message).to_have_attribute('aria-invalid', 'false')
                normal = message.evaluate('el => getComputedStyle(el).borderColor')
                page.locator('input[value=tanpa-nama]').check()
                page.get_by_role('button', name='Kirim aspirasi', exact=True).click()
                expect(message).to_have_attribute('aria-invalid', 'true')
                assert message.evaluate('el => getComputedStyle(el).borderColor') != normal
    page.goto(origin + '/akun', wait_until='networkidle')
    logout.click()
    expect(submit).to_be_enabled()
    page.wait_for_load_state('networkidle')
    browser.close()
