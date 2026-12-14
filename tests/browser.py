import os
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
    p=b.new_page(has_touch=True,viewport={'width':1024,'height':768})
    p.set_default_timeout(3500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    for url in ['http://127.0.0.1:8701',Path('../ReefShift.html').resolve().as_uri()]:
        p.goto(url)
        p.click('#create')
        p.click('form button:first-of-type')
        p.keyboard.down('d')
        p.wait_for_function("document.querySelector('progress').value===1")
        p.keyboard.up('d')
        p.keyboard.press('Space')
        p.wait_for_function("document.querySelector('progress').value===2")
        p.click('#exit')
        p.click('#join')
        p.fill('#code','abc')
        assert not p.locator('form').evaluate('f=>f.checkValidity()')
        p.fill('#code','abc123')
        p.click('form button:first-of-type')
        assert 'ABC123' in p.inner_text('b')
        s=p.context.new_cdp_session(p)
        a=dict(x=190,y=630,id=1)
        j=dict(x=900,y=640,id=2)
        for kind,points in [('touchStart',[a]),('touchStart',[a,j]),('touchEnd',[a]),('touchEnd',[])]:
            s.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=points))
            p.wait_for_timeout(110)
        print(url,p.inner_text('#tasks'),errors)
        assert p.locator('progress').evaluate('e=>e.value')==2 and not errors
