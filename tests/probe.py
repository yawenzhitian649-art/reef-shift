import os
from playwright.sync_api import sync_playwright
cloud=os.getenv('CLOUD')
with sync_playwright() as pw:
 def page(webkit=False):
  proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'127.0.0.1'} if cloud and os.getenv('HTTPS_PROXY') else None
  b=pw.webkit.launch() if webkit else pw.chromium.launch(executable_path=os.getenv('CHROME'),proxy=proxy,args=['--no-sandbox','--allow-loopback-in-peer-connection'])
  p=b.new_page(has_touch=True,viewport={'width':1024,'height':768})
  p.on('pageerror',lambda e:print(str(e)[:140]))
  if not cloud:
   def local(route):
    r=route.fetch()
    route.fulfill(response=r,body=r.text().replace('secure: true','host:"127.0.0.1",port:9000,path:"/",secure:false,config:{iceServers:[{urls:"stun:127.0.0.1:3479"}]}'))
   p.route('**/transport.js*',local)
  p.goto(os.getenv('URL','http://127.0.0.1:8701/'))
  p.tap('#diagnose')
  return p
 h=page();g=page(bool(os.getenv("WEBKIT_GUEST")));h.tap('#pHost')
 h.wait_for_function('document.querySelector("#pStatus").textContent.includes("相手の参加待ち")',timeout=53000)
 g.fill('#pCode',h.inner_text('#pStatus').split()[1]);g.tap('#pJoin')
 try:
  g.wait_for_function('/往復成功|接続失敗|タイムアウト|見つかりません|応答なし/.test(document.querySelector("#pStatus").textContent)',timeout=69000)
  g.wait_for_timeout(2300)
  assert '往復成功' in h.inner_text('#pStatus')
 finally:
  print(g.inner_text('#pStatus'),g.inner_text('#probe pre'))
  g.screenshot(path='/tmp/'+('public' if cloud else "wk" if os.getenv("WEBKIT_GUEST") else "local")+'5.png')
