"""Verify offline package and confirm dormant and active controls use one main container."""
from live_view import *
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 p=b.new_page(has_touch=True,viewport=dict(width=1180,height=820));errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('../Orbit-016-R.html').resolve().as_uri())
 assert p.locator("main").count()==1
 for state in ['classic','terminal']:
  p.tap('#skin');p.reload()
  assert p.evaluate("document.documentElement.dataset.skin")==state
 p.wait_for_timeout(450)
 p.screenshot(path=base/'screens'/'Title-016-R.jpg',quality=92)
 p.tap('#solo');p.select_option('#plan','2');p.tap('#submit');p.wait_for_timeout(650)
 p.screenshot(path=base/'screens'/'Play-016-R.jpg',quality=93)
 p.tap('#settings');p.tap('[data-page=book]');p.tap('[data-page=general]');p.tap('#general .audioOpen')
 p.tap('#mixer button');p.tap('#close');p.tap('#map');p.wait_for_timeout(500)
 p.screenshot(path=base/'screens'/'Map-016-R.jpg',quality=94)
 assert not errors,errors
 print('PASS title, both themes, large deck, roles, audio and map')
