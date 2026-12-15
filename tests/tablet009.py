from live_view import *
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(has_touch=True,viewport=dict(width=1180,height=820))
 p.set_default_timeout(20000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def local(route):
  r=route.fetch()
  route.fulfill(response=r,body=r.text().replace('secure: true','host:"127.0.0.1",port:9000,path:"/",secure:false,config:{iceServers:[]}'))
 p.route('**/transport.js*',local)
 p.add_init_script("""const old=AudioContext.prototype.createGain;window.mix=[];AudioContext.prototype.createGain=function(){const n=old.call(this);if(mix.length<2)mix.push(n);return n}""")
 p.goto('http://127.0.0.1:8701/')
 def snap(name):p.screenshot(path=base/'screens'/(name+'.png'))
 snap('title')
 p.tap('#titleSound');p.wait_for_function("mix[0].context.state==='running'")
 p.locator('#music').fill('0');p.wait_for_timeout(250)
 assert p.evaluate('mix[0].gain.value<.01 && mix[1].gain.value>.6')
 p.locator('#music').fill('32');p.locator('#effects').fill('0');p.wait_for_timeout(300)
 assert p.evaluate('mix[0].gain.value>.31 && mix[1].gain.value<.01')
 p.locator('#effects').fill('64');snap('audio');p.tap('#mixer button')
 p.reload();assert p.input_value('#music')=='32' and p.input_value('#effects')=='64'
 p.tap('#create');p.tap('#submit')
 for w,h in [(1180,820),(1024,768),(820,1180),(960,540)]:
  p.set_viewport_size(dict(width=w,height=h))
  p.wait_for_timeout(320)
  p.tap('#suit');p.locator('#palette button:enabled').first.tap()
  p.wait_for_timeout(250);snap('suit'+str(w));p.tap('#close')
  p.tap('#flight');p.select_option('#choice','1');p.wait_for_timeout(220)
  p.tap('[data-page=book]');p.tap('#rule-echo-6');p.wait_for_timeout(250);snap('roles'+str(w))
  p.tap('[data-page=general]');snap('config'+str(w));p.tap('#general .audioOpen');p.tap('#mixer button');p.tap('#close')
  assert p.evaluate("""['#flight','#suit','#bayExit','#settings','#map','#start'].every(q=>{const b=document.querySelector(q).getBoundingClientRect();return b.x>=0&&b.y>=0&&b.right<=innerWidth&&b.bottom<=innerHeight})""")
  snap('bay'+str(w));print('PASS',w,h,flush=True)
 p.tap('#bayExit');assert p.is_visible('#solo')
 assert not errors,errors
 print('Web Audio individual gains, persistence, lobby touch OK')
