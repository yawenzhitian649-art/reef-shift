from live_view import *
import time
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 p=b.new_page(has_touch=True,viewport=dict(width=1180,height=820))
 p.set_default_timeout(10000);errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('../Orbit-017.html').resolve().as_uri())
 def snap(tag):
  p.wait_for_timeout(240);p.screenshot(path=base/'screens'/(tag+'.jpg'),quality=95)
 def play():
  p.tap('#solo');p.select_option('#plan','2');p.tap('#submit');p.wait_for_selector('#use');p.wait_for_timeout(500)
 p.tap('#skin');p.reload();play();snap('Legacy-017')
 p.reload();p.tap('#skin');p.reload();play()
 p.wait_for_timeout(2300);snap('Terminal-017')
 c=p.context.new_cdp_session(p)
 proc=encoder(base/'films'/'Journal-017.mp4',fps=10)
 def take(n):
  for _ in range(n):
   proc.stdin.write(capture(c));p.wait_for_timeout(52)
 take(8);p.tap('#flipTasks');assert p.is_hidden('#jobList');snap('Folded-017');take(7)
 p.tap('#flipTasks');take(5);p.tap('#job0');take(9);assert '電気室' in p.inner_text('#dest17');snap('Target-017')
 p.tap('#map');take(4);p.tap('#ops');take(6)
 def first():p.locator('#console .rack button').first.tap()
 first();take(7)
 def wire(i):
  p.locator('#console .pins button').nth(i).tap();take(4)
 wire(0);wire(3);p.tap('.shut');take(8)
 assert p.locator('#job0').get_attribute('data-state')=='busy'
 assert '1/4' in p.inner_text('#job0')
 snap('Mid-017');p.tap('#ops');first()
 for i in [2,7,4,1,6,5]:wire(i)
 p.wait_for_selector('#console',state='hidden');take(10);snap('Complete-017')
 assert p.locator('#job0').get_attribute('data-state')=='done'
 p.tap('#flipTasks')
 for kind,x in [('touchStart',140),('touchMove',235)]:
  c.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=x,y=652,id=1)]));take(6)
 snap('Stick-017');c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]));take(5)
 proc.stdin.close();assert proc.wait()==0
 p.tap('#flipTasks')
 for w,h in [(1180,820),(1024,768),(820,1180),(960,540)]:
  p.set_viewport_size(dict(width=w,height=h))
  p.tap('#flipTasks');p.tap('#flipTasks')
  p.tap('#job7');p.wait_for_selector('#dest17')
  assert '研究室' in p.inner_text('#dest17')
  p.tap('#map');p.wait_for_timeout(120)
  assert p.evaluate("""()=>{let a=document.querySelector('article').getBoundingClientRect();return a.bottom<innerHeight&&a.right<innerWidth*.5}""")
  print('PASS journal touch',w,h,flush=True)
 assert not errors,errors
 p.close()
 p,e=page(b,1180,820)
 p.tap('#solo');p.tap('#submit')
 p.evaluate("""async()=>{
 const {Room,version}=await import('/src/core/room.js')
 await (await import('/src/ui/art.js')).loaded
 window.g=new Room(4,'プレイヤー1')
 for(let i=1;i<4;i++)g.add(i,{name:'乗員'+i,v:version})
 g.mapId=2;g.command(0,{t:'start'},0);g.tick(9000,.05)
 const crew=g.match.all().find(q=>q.job==='crew')
 crew.order=[0,1,4,7];crew.tasks.add(4)
 window.me17=crew.id;api.actors.clear();api.simulate(g,me17,()=>9500)
 window.refresh=()=>{api.receive(g.view(me17),me17);api.frame(9500)}
 window.fault17=id=>{g.match.fault=id<0?null:{id,stamp:9000,end:39000};g.match.helpers=new Set();refresh()}
 refresh()
 }""")
 p.tap('#job0');p.evaluate('refresh()');assert p.is_visible('#dest17')
 p.evaluate('fault17(1)')
 assert p.is_hidden('#dest17') and p.evaluate('g.view(me17).tasks.length===0&&g.view(me17).order.length===0&&g.view(me17).progress[0]===0')
 p.tap('#map');p.evaluate('refresh()')
 assert not p.locator('#jobList button').count()
 snap('Noise-017')
 p.evaluate('fault17(2)');assert '酸素異常' in p.inner_text('#urgent');snap('Urgent-017')
 p.evaluate('fault17(-1)');assert p.is_hidden('#urgent') and p.locator('#job4').is_disabled()
 snap('Restored-017')
 print('PASS redaction, emergency, recovery',e,flush=True)
 assert not e
