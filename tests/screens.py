from playwright.sync_api import sync_playwright
from pathlib import Path
Path('../review10/screens').mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1600,'height':900},has_touch=True);p.set_default_timeout(15000)
 p.on('pageerror',lambda e: print(str(e)[:150]))
 for j in range(3):
  p.goto(Path('../Orbit-010.html').resolve().as_uri())
  p.click('#solo');assert p.input_value('#nick')=='プレイヤー1';p.select_option('#plan',str(j));p.click('#submit');p.wait_for_timeout(450)
  for w,h in [(1600,900),(1200,900)]:
   p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(150)
   print(j,w,p.evaluate('''()=>['stick','settings','map','report','use','pulse'].map(s=>{let {x,y,width:a,height:b}=document.getElementById(s).getBoundingClientRect();return [x+a/2,y+b/2,a,b]})'''))
   p.screenshot(path=f'../review10/screens/{j+1}-play-{w}.png')
   p.tap('#map');p.wait_for_timeout(120);p.screenshot(path=f'../review10/screens/{j+1}-map-{w}.png');p.tap('#map')
  p.set_viewport_size({'width':1600,'height':900})
 p.reload();p.click('#solo');p.fill('#nick','確認用');p.click('#submit');p.reload();p.click('#solo');assert p.input_value('#nick')=='確認用'
