"""Smoke and interaction tests. Run with Python + Playwright (Chromium installed)."""
import os, threading, json, functools
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root.parent)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/{root.name}/'
items=json.loads((root/'content/water.json').read_text())
errors=[]
with sync_playwright() as engine:
    browser=engine.chromium.launch(executable_path=os.getenv('CHROME_BINARY') or None,args=['--no-sandbox','--disable-gpu'])
    page=browser.new_page(viewport={'width':375,'height':812},is_mobile=True,has_touch=True)
    page.set_default_timeout(4500)
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.on('response',lambda r: errors.append(f'{r.status} {r.url}') if r.status>=400 else None)
    page.on('requestfailed',lambda r: errors.append(f'{r.failure} {r.url}'))
    def click(action):page.locator('[data-act="'+action+'"]').first.click()
    def no_overflow():
        assert page.evaluate("document.querySelector('main').scrollWidth <= document.querySelector('main').clientWidth+1")
    page.goto(url);click('go/topics');click('go/list/water')
    assert page.locator('.row').count()==26
    click('star/WATER-26');click('go/favorites');expect(page.locator('.question')).to_have_count(1)
    page.reload();expect(page.locator('.question')).to_have_count(1)
    click('star/WATER-26');expect(page.locator('.question')).to_have_count(0)
    click('go/settings');page.check('#sound');page.locator('#volume').fill('37');page.reload();expect(page.locator('#sound')).to_be_checked();expect(page.locator('#volume')).to_have_value('37')
    click('go/topics');click('go/list/water')
    count=0
    for a in items:
        click('go/article/'+a['id']);expect(page.locator('h1')).to_have_text(a['title'])
        assert page.locator('.cover').evaluate('im=>im.complete && im.naturalWidth>0')
        no_overflow();click('sources');expect(page.locator('dialog')).to_be_visible()
        links=page.locator('dialog li a').all();assert links and all(l.get_attribute('href').startswith('https://') for l in links)
        page.locator('#dismiss').click();expect(page.locator('dialog')).not_to_be_visible()
        for m in page.locator('.model').all():
            c=m.locator('canvas');before=c.evaluate('el=>el.toDataURL()')
            m.locator('button').last.click();page.wait_for_timeout(100)
            assert float(m.locator('input').input_value())>0
            m.locator('input').fill('0.67');assert before!=c.evaluate('el=>el.toDataURL()'),a['id'];count+=1
        click('go/quiz/'+a['id']);no_overflow();correct=a['quiz']['correct']
        click('answer/'+str((correct+1)%3));expect(page.locator('.choice.correct')).to_have_count(1)
        click('repeat');click('answer/'+str(correct));expect(page.locator('.feedback b')).to_have_text('Верно!')
        click('repeat');click('returnArticle');expect(page.locator('h1')).to_have_text(a['title'])
        click('go/list/water')
    for width,height in [(320,568),(360,740),(390,844),(414,896),(768,1024)]:
        page.set_viewport_size({'width':width,'height':height})
        for path in ['home','topics','list/water','article/WATER-02','quiz/WATER-25','settings','favorites']:
            page.goto(url+'#/'+path);page.wait_for_function('p=>location.hash==="#/"+p',arg=path);expect(page.locator('h1')).to_have_text({'home':'Почемучки','topics':'Все темы','list/water':'Вода и её свойства','article/WATER-02':items[1]['title'],'quiz/WATER-25':'Проверка знаний','settings':'Настройки','favorites':'Избранное'}[path]);no_overflow()
            assert page.evaluate("document.querySelector('nav').getBoundingClientRect().bottom <= innerHeight+1")
    page.goto(url+'#/home');click('exit');expect(page.locator('h1')).to_have_text('До встречи!');click('go/home')
    # Use a mocked native bridge with the actual SDK to exercise host integration.
    host=browser.new_page(viewport={'width':390,'height':844})
    host.add_init_script("""window.events=[];window.TelegramWebviewProxy={postEvent(type,data){window.events.push(type)}}""")
    host.goto(url+'#tgWebAppPlatform=android&tgWebAppVersion=8.0')
    host.locator('.hero button').click();host.locator('.cat').click();host.locator('.question').nth(3).click()
    host.locator('.info').click();expect(host.locator('dialog')).to_be_visible()
    host.evaluate("Telegram.WebView.receiveEvent('back_button_pressed',{})");expect(host.locator('dialog')).not_to_be_visible()
    host.evaluate("Telegram.WebView.receiveEvent('back_button_pressed',{})");expect(host.locator('.row')).to_have_count(26)
    host.locator('nav [data-act="go/home"]').click();host.locator('[data-act="exit"]').click()
    events=host.evaluate('window.events')
    for event in ['web_app_ready','web_app_expand','web_app_setup_back_button','web_app_close']:assert event in events,event
    browser.close()
server.shutdown()
assert not errors,errors
print(f'PASS: {len(items)} articles, {count} interactive diagrams, quizzes, sources, persistence, navigation, 5 viewport sizes. No page or request errors.')
