"""Run with HTTP server on 8701 and PeerServer on 9000. CLOUD=1 uses production signaling."""
from playwright.sync_api import sync_playwright
import os
url=os.getenv('URL','http://127.0.0.1:8701/')
cloud=os.getenv('CLOUD')
size=int(os.getenv('SIZE','4'))
errors=[]
def page(browser):
 p=browser.new_page(has_touch=True,viewport={'width':1024,'height':768})
 p.set_default_timeout(50000)
 p.on('pageerror',lambda e:errors.append(str(e)))
 if not cloud:
  def local(route):
   r=route.fetch()
   route.fulfill(response=r,body=r.text().replace('const links = new Map();','const links = new Map();window.cut=()=>drop(0);').replace('secure: true','host:"127.0.0.1",port:9000,path:"/",secure:false,config:{iceServers:[{urls:"stun:127.0.0.1:3479"}]}'))
  p.route('**/transport.js*',local)
 def watch(route):
  r=route.fetch()
  route.fulfill(response=r,body=r.text()+'\nwindow.inspectRoom=()=>state;window.seat=()=>me')
 p.route('**/core/main.js*',watch)
 p.goto(url)
 return p
def wait(p,condition):
 try:p.wait_for_function(condition)
 except Exception:
  print(p.inner_text('body'),errors,flush=True)
  raise
def recover(p,tag):
 import time
 from live_view import capture,encoder,base
 old=p.evaluate("()=>[seat(),inspectRoom().job,inspectRoom().tasks,inspectRoom().turn,inspectRoom().uses,inspectRoom().list.length]")
 c=p.context.new_cdp_session(p)
 proc=encoder(base/'films'/('return-'+tag+'.mp4'),fps=8)
 proc.stdin.write(capture(c)*5)
 p.evaluate('cut()')
 assert p.locator('#recovery').is_visible()
 p.screenshot(path=base/'screens'/('wait-'+tag+'.png'))
 for _ in range(100):
  proc.stdin.write(capture(c))
  if not p.locator('#recovery').is_visible():break
  time.sleep(.1)
 wait(p,'!document.querySelector("#recovery").open && !!inspectRoom()')
 assert old==p.evaluate("()=>[seat(),inspectRoom().job,inspectRoom().tasks,inspectRoom().turn,inspectRoom().uses,inspectRoom().list.length]")
 p.screenshot(path=base/'screens'/('back-'+tag+'.png'))
 proc.stdin.write(capture(c)*10);proc.stdin.close();assert proc.wait()==0
 print(tag,'recovered',old,flush=True)
def join(b,key,i):
 p=page(b)
 p.click('#join');p.fill('#nick','星'+str(i));p.fill('#code',key);p.click('#submit')
 return p
def touch(p):
 s=p.context.new_cdp_session(p)
 a=dict(x=176,y=648,id=1)
 j=dict(x=926,y=672,id=2)
 for kind,points in [('touchStart',[a]),('touchMove',[dict(a,x=260)]),('touchStart',[dict(a,x=260),j]),('touchEnd',[a]),('touchEnd',[])]:
  s.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=points))
  p.wait_for_timeout(180)
 wait(p,"document.querySelector('progress').value>=1")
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
 g.click('#settings');g.click('[data-page="crewTab"]');g.locator('#palette button').nth(3).click();g.click('#close')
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
 h.screenshot(path=f"../review17/screens/lobby-{size}.png")
 if os.getenv("SPECIAL"):
  h.tap('#flight');h.tap('[data-page=book]')
  assert h.locator('#book [id^="entry-"]').count()==41
  for entry in ['group-impostor','group-third','entry-scientist']:
   h.select_option('#roleJump',entry)
   h.wait_for_timeout(450)
   h.screenshot(path='../review17/screens/'+entry+'.png')
  h.tap('#rule-scientist-6')
  for j,num in [(0,100),(1,3)]:
   loc=h.locator('#rule-scientist-'+str(j));loc.fill(str(num));loc.blur()
   wait(h,f'inspectRoom().rules[7][{j}]==={num}')
  h.screenshot(path='../review17/screens/scientist-settings.png')
  h.tap('#close');h.tap('#start')
  for p in [h]+guests:
   wait(p,'inspectRoom().phase==="field" && !inspectRoom().stage')
   assert p.evaluate('inspectRoom().list.every(v=>!("job" in v)&&!("power" in v))')
  assert sum(p.evaluate('inspectRoom().job==="scientist"') for p in [h]+guests)==3
  p=next(x for x in guests if x.evaluate('inspectRoom().job==="scientist"'))
  p.tap('#power');p.tap('#powerOK')
  wait(p,'inspectRoom().power.uses===1 && inspectRoom().power.ready>0')
  recover(p,'scientist')
  assert p.evaluate('inspectRoom().power.uses===1 && inspectRoom().power.ready>0')
  assert not errors,errors
  print('PASS 41 entries, user-configured scientist, peer ability, cooldown recovery, private fields')
  raise SystemExit
 deck=int(os.getenv('DECK','2'))
 h.click('#settings');h.select_option('#choice',str(deck));wait(h,f'inspectRoom().mapId==={deck}');h.wait_for_timeout(300);h.fill('#helpers','2');h.locator('#helpers').blur();wait(h,'inspectRoom().options.helpers===2');h.click('#close');wait(guests[0],f'inspectRoom().mapId==={deck}');h.click('#start')
 for p in guests:wait(p,f'inspectRoom().playing && inspectRoom().mapId==={deck}')
 assert sorted(p.evaluate('inspectRoom().job') for p in [h]+guests)==['crew']*(size-1)+['impostor']
 if size==4:
  players=[h]+guests
  for p in players:wait(p,'inspectRoom().phase==="field" && !inspectRoom().stage')
  bad=next(p for p in players if p.evaluate('inspectRoom().job==="impostor"'))
  bad.tap("#ops");bad.tap('[data-door="2"]');bad.screenshot(path="../review17/screens/09.png");bad.get_by_text('発動',exact=True).tap()
  for player in players:wait(player,"inspectRoom().fault?.door===2 && inspectRoom().fault.needed===2")
  crew=next(p for p in players if p!=bad);crew.tap("#use");crew.screenshot(path="../review17/screens/14.png")
  for x in ["左","中央","右"]:crew.get_by_text(x,exact=True).tap()
  for player in players:wait(player,"inspectRoom().fault?.count===1")
  second=next(p for p in players if p!=bad and p!=crew)
  second.tap('#map');second.wait_for_timeout(170);second.screenshot(path="../review17/screens/15.png");second.tap("#map")
  second.tap("#use")
  for x in ["左","中央","右"]:second.get_by_text(x,exact=True).tap()
  for player in players:wait(player,"!inspectRoom().fault && inspectRoom().cd>0")
  print("door repair synced",flush=True)
  target=bad.evaluate('inspectRoom().list.find(q=>q.name===document.querySelector("#nick").value).id')
  wait(bad,'inspectRoom().wait===0')
  bad.screenshot(path='../review17/screens/RTC-Field.png')
  bad.click('#pulse')
  wait(bad,'inspectRoom().report')
  bad.click('#report')
  for p in players:wait(p,'inspectRoom().phase==="meeting" && !inspectRoom().stage')
  voters=[p for p in players if not p.evaluate('inspectRoom().out')]
  assert len(voters)==3
  for p in voters:p.tap("#chatTab")
  voters[0].fill('#message input','ラウンジで通報。誰か見ていましたか？')
  voters[0].click('#message button')
  wait(voters[1],'inspectRoom().meeting.chat.length===1')
  voters[1].fill('#message input','テーブルのそばにいました。')
  voters[1].click('#message button')
  wait(voters[0],'inspectRoom().meeting.chat.length===2')
  voters[0].wait_for_function('document.querySelector("#history").children.length===2');voters[0].wait_for_timeout(300)
  voters[0].screenshot(path='../review17/screens/RTC-Meeting.png')
  first=next(p for p in voters if p!=h)
  for p in [first]+[q for q in voters if q!=first]:
   p.tap("#voteTab");p.click(f'#ballots button[data-id="{target}"]');p.tap("#confirmVote")
   if p==first:
    wait(p,'inspectRoom().meeting.voted.includes(seat())')
    recover(p,'vote')
    assert p.evaluate('inspectRoom().meeting.voted.includes(seat()) && inspectRoom().meeting.chat.length===2')
  for p in players:wait(p,'inspectRoom().result?.winner==="crew" && !inspectRoom().stage')
  h.screenshot(path='../review17/screens/RTC-Result.png');h.click('#return')
  for p in players:wait(p,'!inspectRoom().playing')
  print('4 players: ability, report, chat, votes, result, reset passed',flush=True)
  h.click('#settings');h.select_option('#choice','0');wait(h,'inspectRoom().mapId===0');h.wait_for_timeout(300);h.fill('#common','2');h.locator('#common').blur()
  wait(h,'inspectRoom().options.common===2')
  h.click('#close');h.click('#start')
  for p in players:wait(p,'inspectRoom().phase==="field" && !inspectRoom().stage')
  crew=next(p for p in guests if p.evaluate('inspectRoom().job==="crew"'))
  crew.screenshot(path='../review17/screens/16.png');crew.tap('#use');rail=crew.locator('.rail').bounding_box()
  x=rail['x']+50;y=rail['y']+40
  crew.mouse.move(x,y);crew.mouse.down();crew.wait_for_timeout(440)
  crew.mouse.move(x+rail['width']-95,y);crew.mouse.up()
  for player in players:wait(player,'inspectRoom().progress[0]===1')
  print('guest card synced',flush=True);recover(crew,'task');assert crew.evaluate('inspectRoom().tasks.includes(1)')
 for p in [h]+guests:wait(p,'inspectRoom().phase==="field" && !inspectRoom().stage')
 if size==15:
  from live_view import capture,encoder,base
  import time
  recover(guests[0],'full' if deck==2 else 'medium')
  group=[h]+guests
  cd=h.context.new_cdp_session(h)
  proc=encoder(base/'films'/'RTC15-017.mp4',fps=6)
  h.screenshot(path=base/'screens'/'RTC15-017.jpg')
  for i,client in enumerate(group):
   client.evaluate("""i=>{let n=i,old=null;
    window.motion=setInterval(()=>{if(old)window.dispatchEvent(new KeyboardEvent('keyup',{key:old,code:'Key'+old.toUpperCase()}));
    old='dsaw'[n++%4];window.dispatchEvent(new KeyboardEvent('keydown',{key:old,code:'Key'+old.toUpperCase()}))},450)}""",i)
  start=time.monotonic();last=-1;frames=0
  while time.monotonic()-start<70:
   elapsed=time.monotonic()-start
   if int(elapsed/5)>last:
    last=int(elapsed/5)
    row=h.evaluate("inspectRoom().list.map(q=>[q.id,q.steps,q.offline])")
    print(round(elapsed,2),len(row),sum(q[1]>0 for q in row),sum(q[1] for q in row),flush=True)
    assert len(row)==15 and not any(q[2] for q in row)
   if frames<96:
    proc.stdin.write(capture(cd));frames+=1;time.sleep(.10)
   else:time.sleep(.5)
  proc.stdin.close();assert proc.wait()==0
  for client in group:
   client.evaluate("clearInterval(window.motion)")
   assert client.evaluate("inspectRoom().list.length===15 && inspectRoom().playing")
  assert all(q[1]>0 for q in row)
  print('RTC continuous PASS seconds',round(time.monotonic()-start,2),frames,flush=True)
 for p in [h]+guests:p.keyboard.down('d')
 wait(h,'inspectRoom().list.every(p=>p.steps>0)')
 for p in [h]+guests:p.keyboard.up('d')
 print('full, start, all moving passed',deck,flush=True)
 if deck==1:h.screenshot(path='../review17/screens/medium-15.png')
 guests[-1].close();wait(h,f'inspectRoom().list.length==={size-1}')
 h.close()
 wait(guests[0], 'document.querySelector("p").textContent.includes("切れました")')
 if not cloud:
  bad=join(b2,'ZZZZZZ',99);wait(bad,'document.querySelector("p").textContent.includes("見つかりません")')
 print('disconnect passed',errors,flush=True)
 assert not errors
