"""Run with HTTP server on 8701 and PeerServer on 9000. CLOUD=1 uses production signaling."""
from playwright.sync_api import sync_playwright
import os
url=os.getenv('URL','http://127.0.0.1:8701/')
cloud=os.getenv('CLOUD')
size=int(os.getenv('SIZE','4'))
errors=[]
def page(browser):
 p=browser.new_page(has_touch=True,viewport={'width':1024,'height':768})
 p.set_default_timeout(23000)
 p.on('pageerror',lambda e:errors.append(str(e)))
 if not cloud:
  def local(route):
   r=route.fetch()
   route.fulfill(response=r,body=r.text().replace('secure: true','host:"127.0.0.1",port:9000,path:"/",secure:false,config:{iceServers:[{urls:"stun:127.0.0.1:3479"}]}'))
  p.route('**/transport.js*',local)
 def watch(route):
  r=route.fetch()
  route.fulfill(response=r,body=r.text()+'\nwindow.inspectRoom=()=>state')
 p.route('**/core/main.js*',watch)
 p.goto(url)
 return p
def wait(p,condition):
 try:p.wait_for_function(condition)
 except Exception:
  print(p.inner_text('body'),errors,flush=True)
  raise
def join(b,key,i):
 p=page(b)
 p.click('#join');p.fill('#nick','星'+str(i));p.fill('#code',key);p.click('#submit')
 return p
def touch(p):
 s=p.context.new_cdp_session(p)
 a=dict(x=176,y=648,id=1)
 j=dict(x=926,y=672,id=2)
 for kind,points in [('touchStart',[a]),('touchStart',[a,j]),('touchEnd',[a]),('touchEnd',[])]:
  s.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=points))
  p.wait_for_timeout(180)
 wait(p,"document.querySelector('progress').value===2")
with sync_playwright() as pw:
 def browser():return pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--allow-loopback-in-peer-connection','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
 b=browser();b2=browser()
 h=page(b);h.screenshot(path='/tmp/title.png')
 h.click('#create');h.select_option('form select:first-of-type',str(size));h.click('#submit')
 wait(h,'!!inspectRoom()')
 key=h.inner_text('#room').split()[0]
 print('host ready',flush=True)
 h.screenshot(path='/tmp/lobby.png')
 g=join(b2,key,1)
 wait(g,'inspectRoom()?.list.length===2')
 touch(g)
 h.keyboard.down('w')
 wait(g,'inspectRoom().list[0].y<460')
 h.keyboard.up('w')
 wait(h,'inspectRoom().list[1].steps>0')
 g.click('#settings');g.locator('#palette button').nth(3).click();g.click('#close')
 wait(h,'inspectRoom().list[1].color===3')
 g.click('#settings');g.click('#exit');wait(h,'inspectRoom().list.length===1')
 print('2 browsers: touch, moves, color, exit passed',flush=True)
 g.close()
 guests=[]
 for i in range(1,size):
  p=join(b2,key,i);guests.append(p)
  wait(p,f'inspectRoom()?.list.length==={i+1}')
  print('joined',i+1,flush=True)
 for p in guests:wait(p,f'inspectRoom().list.length==={size}')
 extra=join(b2,key,99);wait(extra,'document.querySelector("p").textContent.includes("満員")')
 extra.close()
 h.click('#settings');h.select_option('#choice','2');h.click('#close');wait(guests[0],'inspectRoom().mapId===2');h.click('#start')
 for p in guests:wait(p,'inspectRoom().playing && inspectRoom().mapId===2')
 assert sorted(p.evaluate('inspectRoom().job') for p in [h]+guests)==['crew']*(size-1)+['impostor']
 for p in guests:p.keyboard.down('d')
 wait(h,'inspectRoom().list.slice(1).every(p=>p.steps>0)')
 for p in guests:p.keyboard.up('d')
 print('full, start, all moving passed',flush=True)
 guests[-1].close();wait(h,f'inspectRoom().list.length==={size-1}')
 h.close()
 wait(guests[0], 'document.querySelector("p").textContent.includes("切れました")')
 if not cloud:
  bad=join(b2,'ZZZZZZ',99);wait(bad,'document.querySelector("p").textContent.includes("見つかりません")')
 print('disconnect passed',errors,flush=True)
 assert not errors
