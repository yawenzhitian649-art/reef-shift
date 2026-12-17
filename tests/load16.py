from live_view import *
with sync_playwright() as pw, (base/'tests'/'load.csv').open('w') as f:
 out=csv.writer(f);out.writerow(['version','map','loadEventMs','submitToControls2FramesMs'])
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 for i in range(3):
  for k in (0,1,2):
   for v in (["15","16","16-R"] if i%2==0 else ["16-R","16","15"]):
    p=b.new_page(viewport=dict(width=1180,height=820),has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(Path(f'../Orbit-0{v}.html').resolve().as_uri())
    p.wait_for_selector('#solo')
    load=p.evaluate("performance.getEntriesByType('navigation')[0].loadEventEnd")
    p.tap('#solo');p.select_option('#plan',str(k))
    t=p.evaluate('performance.now()');p.tap('#submit');p.wait_for_selector('#use')
    delay=p.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(performance.now()))))')-t
    assert not errors,errors
    out.writerow([v,k,round(load,1),round(delay,1)]);f.flush()
    p.close()
 print('PASS')
