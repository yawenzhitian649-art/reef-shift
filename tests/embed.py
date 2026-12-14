"""Test a sandboxed frame, not an authenticated Google Sites page."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'))
 p=b.new_page(has_touch=True)
 p.set_default_timeout(10000)
 url=os.getenv('URL','http://127.0.0.1:8701/')
 p.set_content(f'<iframe src="{url}" sandbox="allow-scripts allow-same-origin" width="960" height="540"></iframe>')
 f=p.frame_locator('iframe')
 f.locator('#solo').tap()
 f.locator('#submit').tap()
 f.locator('#map').tap()
 assert f.locator('#map').inner_text()=='戻る'
 f.locator('#map').tap()
 f.locator('#settings').tap()
 assert f.locator('#speed').is_disabled()
 f.locator('#close').tap();f.locator('#settings').tap()
 f.locator('#exit').tap()
 assert f.locator('#create').is_visible()
 print('iframe passed')
