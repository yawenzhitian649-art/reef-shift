import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 for name in ['chromium','webkit']:
  b=pw.webkit.launch() if name=='webkit' else pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
  p=b.new_page(has_touch=True,viewport={'width':1180,'height':820})
  p.set_default_timeout(12000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  def local(route):
   r=route.fetch()
   route.fulfill(response=r,body=r.text().replace('secure: true','host:"127.0.0.1",port:9000,path:"/",secure:false,config:{iceServers:[{urls:"stun:127.0.0.1:3479"}]}'))
  p.route('**/transport.js*',local)
  p.goto('http://127.0.0.1:8701/')
  p.tap('#create');p.tap('#submit');p.tap('#settings')
  p.select_option('#speed','1.25')
  p.fill('#discuss','10');p.locator('#discuss').blur();p.wait_for_timeout(300)
  p.tap('#reveal');p.wait_for_timeout(300)
  p.screenshot(path='/tmp/'+name+'-settings.png')
  p.tap('[data-page=book]');p.tap('#rule-echo-6');p.wait_for_timeout(250)
  assert p.locator('#rule-echo-1').is_enabled()
  p.screenshot(path='/tmp/'+name+'-roles.png')
  p.tap('[data-page=general]');assert p.input_value('#discuss')=='10' and p.is_checked('#reveal')
  p.tap('#exit');p.tap('#solo');p.tap('#submit');p.wait_for_timeout(500)
  p.tap('#map');p.tap('#map');p.tap('#settings');p.tap('#exit')
  assert not errors,errors
  print(name,'tablet passed',flush=True)
  b.close()
