from live_view import *
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=1180,height=820))
 p.goto((base/'Orbit-010-Atlas.html').resolve().as_uri())
 assert p.locator('article').count()==31
 assert p.locator('article svg polygon').count()==31
 for link in p.locator('nav a').all():
  assert p.locator(link.get_attribute('href')).count()==1
 p.locator('#S01').evaluate('el=>el.scrollIntoView()')
 p.screenshot(path=base/'screens/atlas.png')
 print('PASS 30 rooms, 1 deck, 31 floor diagrams, all navigation targets')
