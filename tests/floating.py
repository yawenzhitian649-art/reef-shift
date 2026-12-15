"""Run after build.py. Touch events go through Chromium's input pipeline."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(has_touch=True,viewport=dict(width=1600,height=900))
 p.set_default_timeout(4000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:130]))
 c=p.context.new_cdp_session(p)
 def touch(kind,*points):
  c.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=x,y=y,id=i+1) for i,(x,y) in enumerate(points)]))
  p.wait_for_timeout(40)
 def enter(role):
  p.goto(Path('../Orbit-006.html').resolve().as_uri())
  p.click('#solo');p.select_option('#practice',role);p.click('#submit');p.wait_for_timeout(450)
  assert not errors,errors
 def center(x,y):
  a=p.locator('#stick').bounding_box()
  assert a and abs(a['x']+102-x)<1 and abs(a['y']+102-y)<1 and a['width']==204,a
 for w in (1600,1200):
  p.set_viewport_size(dict(width=w,height=900))
  enter('crew')
  assert p.is_hidden('#stick') and p.is_hidden('#pulse')
  if w==1600:p.screenshot(path='../Idle-006.png')
  touch('Start',(85,105));assert p.is_hidden('#stick');touch('End')
  touch('Start',(4,896));center(4,896);touch('Cancel');assert p.is_hidden('#stick')
  touch('Start',(210,670));center(210,670)
  touch('Move',(370,670));center(317,670)
  if w==1600:p.screenshot(path='../Move-006.png')
  touch('Start',(370,670),(150,360));center(317,670)
  touch('Cancel');assert p.is_hidden('#stick')
  touch('Start',(195,570));touch('Move',(280,570))
  touch('Start',(280,570),(w-115,790))
  assert p.is_visible('#console') and p.is_hidden('#stick');p.tap('#console .shut')
  touch('End');assert p.is_hidden('#stick')
  p.wait_for_timeout(300)
  def floor():return p.screenshot(clip=dict(x=w//2-160,y=510,width=160,height=110))
  still=floor();p.wait_for_timeout(300);assert still==floor()
  p.keyboard.down('w');p.wait_for_timeout(400);p.keyboard.up('w')
  assert p.is_hidden('#stick')
  assert still!=floor()
  enter('echo')
  assert p.is_enabled('#pulse')
  touch('Start',(190,600));touch('Move',(240,600))
  touch('Start',(240,600),(w-297,788))
  assert p.is_disabled('#pulse') and p.is_visible('#stick'),errors
  touch('End');assert p.is_hidden('#stick')
  p.wait_for_selector('#pulse:enabled',timeout=4000)
  assert not errors,errors
  print('touch OK',w)
