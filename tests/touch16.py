from live_view import *
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 p=b.new_page(has_touch=True,viewport=dict(width=1180,height=820))
 errors=[]
 p.on('pageerror',lambda e:errors.append(e.stack))
 c=p.context.new_cdp_session(p)
 for w,h in [(1180,820),(1024,768),(820,1180),(960,540)]:
  p.set_viewport_size(dict(width=w,height=h))
  p.goto(Path('../Orbit-016-R.html').resolve().as_uri())
  p.tap('#solo');p.select_option('#plan','2');p.tap('#submit')
  p.wait_for_selector('#use');p.wait_for_timeout(650)
  assert p.is_hidden('#stick')
  def floor():
   return p.screenshot(clip={'x':int(w*.36),'y':int(h*.31),'width':120,'height':108})
  start=floor()
  for kind,x in [('touchStart',145),('touchMove',229)]:
   c.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=x,y=h-148,id=1)]))
   p.wait_for_timeout(250)
  assert p.is_visible('#stick')
  c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
  p.wait_for_timeout(350)
  assert p.is_hidden('#stick') and floor()!=start
  assert p.evaluate("""['#settings','#map','#report','#use'].every(q=>{let b=document.querySelector(q).getBoundingClientRect();return b.x>=0&&b.y>=0&&b.right<=innerWidth&&b.bottom<=innerHeight})""")
  p.screenshot(path=base/'screens'/f'Flagship-{w}.png')
  p.tap('#map');p.wait_for_timeout(450)
  p.screenshot(path=base/'screens'/f'Map-{w}.png')
  p.tap('#map');assert not errors,errors
  print('PASS large touch, move, release, UI, map',w,h,flush=True)
