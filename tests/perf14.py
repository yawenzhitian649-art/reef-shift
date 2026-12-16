from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 for i in range(3):
  p=b.new_page(viewport=dict(width=1180,height=820),has_touch=True)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(Path('../Orbit-014.html').resolve().as_uri())
  p.wait_for_selector('#solo')
  start=p.evaluate("performance.getEntriesByType('navigation')[0].loadEventEnd")
  p.tap('#solo')
  t=p.evaluate('performance.now()')
  p.tap('#submit')
  p.wait_for_selector('#use')
  delay=p.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(performance.now()))))')-t
  p.keyboard.down('d')
  stats=p.evaluate("""async()=>{let frames=[];for(let i=0;i<=90;i++)frames.push(await new Promise(requestAnimationFrame))
   const ms=frames.slice(1).map((t,i)=>t-frames[i]).sort((x,y)=>x-y)
   return [90000/(frames[90]-frames[0]),ms[44],ms[85]]}""")
  p.keyboard.up('d')
  print('load ms %.1f submit to controls+2 frames ms %.1f rAF fps %.2f median ms %.1f p95 ms %.1f'%(start,delay,*stats),flush=True)
  assert not errors,errors
  p.close()
