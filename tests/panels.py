from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(has_touch=True,viewport=dict(width=1024,height=768))
 p.set_default_timeout(15000)
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 p.goto(Path('../Orbit-011.html').resolve().as_uri())
 p.tap('#solo');p.select_option('#plan','2');p.tap('#submit')
 p.wait_for_timeout(550)
 Path('../review11/screens').mkdir(exist_ok=True)
 def tap(n):p.locator('#console .rack button').nth(n).tap()
 def pos(el):
  a=el.bounding_box();return a['x']+a['width']/2,a['y']+a['height']/2
 c=p.context.new_cdp_session(p)
 def touch(kind,*pts):c.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=x,y=y,id=1) for x,y in pts]))
 for i in range(13):
  p.tap('#ops');tap(i)
  if i in [5,7]:tap(0);p.wait_for_timeout(1150)
  if i==6:
   a=pos(p.locator('#console .rack button'));touch('Start',a);p.wait_for_timeout(1300)
  if i==0:tap(0);tap(3);tap(2)
  p.screenshot(path='../review11/screens/%02d.png'%(i+1 if i<8 else i+2))
  if i==0:
   for j in [7,4,1,6,5]:tap(j)
  if i==1:
   x,y=pos(p.locator('.rail button'));w=p.locator('.rail').bounding_box()['width']
   touch('Start',(x,y))
   for j in range(1,11):touch('Move',(x+(w-90)*j/10,y));p.wait_for_timeout(42)
   touch('End')
  if i in [2,9]:
   a=p.locator('#console input').bounding_box();p.touchscreen.tap(a['x']+32+(a['width']-64)*(.72 if i==2 else .86),a['y']+a['height']/2);tap(0)
  if i==3:
   for j in range(6):tap(j)
  if i==4:
   for j in [1,4,0,3,2]:tap(j)
  if i==5:tap(0)
  if i==6:p.wait_for_timeout(2550);touch('End')
  if i==7:
   p.get_by_text('◆',exact=True).wait_for(timeout=6500);p.screenshot(path='../review11/screens/17.png');p.get_by_text('◆',exact=True).tap()
  if i>=8:
   for j in [[0,1,2,3],[],[3,0,2,1],[1,2,0],[0,1,2]][i-8]:tap(j)
  p.wait_for_selector('#console',state='hidden',timeout=4500)
  print(i,'OK',errors,flush=True)
 assert not errors
 p.tap('#ops');tap(5);tap(0);p.tap('#console .shut');p.wait_for_timeout(3000)
 assert '8/8' in p.inner_text('#tasks'),p.inner_text('#tasks')
