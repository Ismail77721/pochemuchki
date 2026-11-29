"""Local browser regression test. Requires Python Playwright and Chromium."""
import functools, json, os, shutil, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root.parent)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/{root.name}/'
errors=[]
with sync_playwright() as engine:
    browser=engine.chromium.launch(executable_path=os.getenv('CHROME_BINARY') or shutil.which('chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':375,'height':812})
    page.set_default_timeout(5000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r: errors.append(f'{r.status} {r.url}') if r.status>=400 else None)
    def click(act):page.locator(f'[data-act="{act}"]').first.click()
    page.goto(url);click('go/settings');page.uncheck('#sound');page.locator('#volume').fill('37')
    click('go/topics');assert page.locator('.categoryTile').count()==11;click('go/list/water')
    click('go/article/WATER-04');click('star/WATER-04');click('sources');page.locator('#dismiss').click()
    expect(page.locator('dialog')).not_to_be_visible();click('go/favorites');page.reload()
    expect(page.locator('.question')).to_have_count(1);click('star/WATER-04');click('go/settings')
    expect(page.locator('#volume')).to_have_value('37');expect(page.locator('#sound')).not_to_be_checked()
    for size in [(320,568),(375,812),(430,932),(768,1024)]:
        page.set_viewport_size(dict(zip(('width','height'),size)))
        for action in ['go/home','go/topics','go/list/light','go/article/LIGHT-40','sources','go/quiz/LIGHT-40','go/settings']:
            click(action)
            assert page.evaluate("['main','body','nav'].every(k=>{let e=document.querySelector(k);return e.scrollWidth<=e.clientWidth+1})"),(size,action)
            if action=='sources':page.locator('#dismiss').click();expect(page.locator('dialog')).not_to_be_visible()
    runner=browser.new_page()
    runner.goto(url)
    runner.evaluate("document.body.innerHTML='<iframe id=frame></iframe>'")
    results=runner.evaluate("""async()=>{const frame=document.querySelector('iframe'),wait=ms=>new Promise(r=>setTimeout(r,ms));frame.src='./index.html';await new Promise(r=>frame.onload=r);const run=async()=>{
    let doc=frame.contentDocument,win=frame.contentWindow;const click=a=>doc.querySelector('[data-act="'+a+'"]').click(), cat=await(await fetch('content/catalog.json')).json();
    let total=0,models=0,step=0,sims=0,empty=0;
    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    for(const c of cat){
    const items=await(await fetch('content/'+c.file)).json();
    for(const a of items){await new Promise(r=>setTimeout(r,25));const f=document.createElement('iframe');f.width=375;f.height=812;f.src='./index.html#/article/'+a.id;document.querySelector('iframe').replaceWith(f);await new Promise(r=>f.onload=r);doc=f.contentDocument;win=f.contentWindow;while(!doc.querySelector('.cover'))await wait(10);check(doc.querySelector('h1').textContent===a.title,a.id);
    await doc.querySelector('.cover').decode();
    for(const m of doc.querySelectorAll('.model')){const before=m.querySelector('canvas').toDataURL();m.querySelector('input').value=.7;m.querySelector('input').dispatchEvent(new Event('input'));models++;}
    check(!doc.querySelector('.sequence,.stepNext'),a.id);
    if(a.id==='MAT-11'){doc.querySelector('.flip').click();check(doc.querySelector('.result').textContent.includes('отталкиваются'),a.id)}
    const input=doc.querySelector('.diagram input');if(input){input.value=input.max;input.dispatchEvent(new Event('input'));check(doc.querySelector('.result').textContent,a.id);sims++}
    click('sources');check(doc.querySelector('dialog').open,a.id);if(!doc.querySelector('dialog li'))empty++;
    doc.querySelector('#dismiss').click();await new Promise(resolve=>{win.addEventListener('popstate',resolve,{once:true})});
    click('go/quiz/'+a.id);click('answer/'+((a.quiz.correct+1)%3));check(doc.querySelector('.choice.missed')&&doc.querySelector('.choice.correct'),a.id);
    click('repeat');click('answer/'+a.quiz.correct);check(doc.querySelector('.feedback b').textContent==='Верно!',a.id);click('go/list/'+c.id);total++;
    }}return {articles:total,models,step,sims,empty}};return await run()}""")
    audio=page.evaluate("""async(names)=>{const ac=new AudioContext();let ds=[];for(const n of names){const r=await fetch('assets/'+n+'.mp3');ds.push((await ac.decodeAudioData(await r.arrayBuffer())).duration)}await ac.close();return ds}""",['Категория','Вода','Дождь','Ветер','Гром','Кипение'])
    host=browser.new_page()
    host.add_init_script("window.calls=[];window.TelegramWebviewProxy={postEvent(t,d){calls.push(t)}}")
    host.goto(url+'#tgWebAppPlatform=android&tgWebAppVersion=8.0')
    host.locator('[data-act="go/settings"]').first.click();host.locator('[data-act="display"]').click()
    host.evaluate("Telegram.WebView.receiveEvent('back_button_pressed',{})")
    host.locator('[data-act="exit"]').click()
    calls=host.evaluate('calls')
    assert all(e in calls for e in ['web_app_ready','web_app_expand','web_app_request_fullscreen','web_app_close']),calls
    browser.close()
server.shutdown()
assert results['articles']==357 and not errors,(results,errors)
print('PASS',results,'audio seconds',audio,'Telegram bridge OK')
