from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path('../review15/screens')
root.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(has_touch=True,viewport=dict(width=1024,height=768))
 p.set_default_timeout(15000)
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 def tap(i):p.locator('#console .rack button').nth(i).tap()
 def close():p.tap('.shut')
 def enter(i):p.tap('#ops');tap(i)
 for i in range(3):
  p.goto(Path('../Orbit-015.html').resolve().as_uri())
  p.tap('#solo');p.select_option('#plan',str(i));p.tap('#submit');p.wait_for_timeout(500)
  p.tap('#ops');p.get_by_text('妨害マップ',exact=True).tap()
  p.screenshot(path=root/f'chart{i+1}.png')
  for target in p.locator('.chart button').all():
   target.tap();assert 'picked' in target.get_attribute('class')
  close()
  print('chart',i,'OK',flush=True)
 enter(0);tap(0);tap(3);close();enter(0);assert p.locator('.pins button:disabled').count()==2;close()
 enter(2);p.locator('#console input').press('End');close();enter(2);assert p.input_value('#console input')=='100';close()
 enter(3);tap(2);close();enter(3);assert p.locator('.rack button').nth(2).is_hidden();close()
 enter(4);tap(1);tap(4);close();enter(4);assert p.locator('.rack button:disabled').count()==2;close()
 enter(5);tap(0);p.wait_for_timeout(3000);close();enter(5);assert 'アップロード' in p.inner_text('.rack')
 tap(0);p.wait_for_timeout(900);close();enter(5);assert p.locator('.rack progress').evaluate('el=>el.value')>10
 p.screenshot(path=root/'resume.png');tap(0);p.wait_for_selector('#console',state='hidden')
 enter(6);a=p.locator('#console .rack button').bounding_box();p.mouse.move(a['x']+25,a['y']+24);p.mouse.down();p.wait_for_timeout(850);p.mouse.up();close();enter(6);assert p.locator('.rack progress').evaluate('el=>el.value')>10;close()
 enter(7);tap(0);p.wait_for_timeout(1300);close();enter(7);assert p.locator('.rack progress').evaluate('el=>el.value')>10;close()
 assert not errors,errors
 print('resume: 7 stateful tasks passed',flush=True)
