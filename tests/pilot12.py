from live_view import *
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 p,errors=page(b,1440,900)
 p.tap('#solo');p.tap('#submit')
 js=p.evaluate
 js("""async()=>{
 const {maps}=await import('/src/maps/approved.js'),{rooms}=await import('/src/maps/pilot.js'),{renderPart}=await import('/src/ui/pilot.js'),{listRoles}=await import('/src/roles/registry.js'),{icon}=await import('/src/ui/icons.js')
 await (await import('/src/ui/art.js')).loaded
 window.icons=listRoles().map(d=>[d.id,d.name,d.team,icon(d)])
 window.parts={}
 for(let a of rooms)for(let k of ['floor','wall',...a.items.map(t=>t.id).filter(id=>/^[LFT]/.test(id))])parts[a.code+'-'+k]=renderPart(a,maps[0],k)[0].toDataURL()
 let q=r.members.get(0),time=5000,seq=0
 window.paint=([x,y,before])=>{
 location.hash=before?'before':'after';if(!maps[0].free(x,y))throw Error('bad point');Object.assign(q,{x,y,steps:0,dir:[0,0]});api.actors.clear()
 ui.state(r.view(0),0);api.frame(time+=1000)}
 window.walk=()=>{r.command(0,{t:'move',seq:++seq,x:1,y:0},time);r.tick(time+=50,.05);ui.state(r.view(0),0);api.frame(time);return q.x}
 }""")
 for name,data in js('parts').items():
  (base/'parts').mkdir(exist_ok=True);(base/'parts'/(name+'.png')).write_bytes(base64.b64decode(data.split(',')[1]))
 proc=encoder(base/'films'/'Pilot.mp4',fps=20)
 c=p.context.new_cdp_session(p)
 for room,x,y in [('S01',2048,1420),('S02',640,1290),('S04',696,2560)]:
  for before in (True,False):
   js('paint',[x,y,before]);p.screenshot(path=base/'screens'/(room+('-before' if before else '-after')+'.png'))
  js('paint',[x-300,y,False])
  for i in range(55):
   end=js('walk()');proc.stdin.write(capture(c))
  assert end>x+200,(room,end)
  print(room,end,'PASS',flush=True)
 proc.stdin.close();assert proc.wait()==0
 icons=js('icons')
 assert len(set(i[-1] for i in icons))==41 and not errors,errors
 (base/'icons').mkdir(exist_ok=True)
 from urllib.parse import unquote
 for id,name,team,data in icons:(base/'icons'/(id+'.svg')).write_text(unquote(data.split(',',1)[1]))
 p.set_content("""<style>body{background:#0e1829;color:white;font:21px sans-serif;padding:36px}section{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}article{background:#203149;border:1px solid #445978;border-radius:12px;text-align:center;padding:12px}img{display:block;margin:auto auto 6px;width:74px}h2{font-size:25px}small{display:block;color:#9bb5d1;font-size:15px}</style><h1>ORBIT SHIFT　/　能力アイコン　012</h1>"""+''.join(f'<h2 style="color:{color}">{label}</h2><section>'+''.join(f'<article><img src="{src}">{name}<small>{id}</small></article>' for id,name,t,src in icons if team==t)+'</section>' for team,label,color in [('crew','クルー','#66ebd8'),('impostor','インポスター','#ff8074'),('third','第三陣営','#ffd36b')]))
 p.screenshot(path=base/'Icons-012.png',full_page=True)
 print('PASS icons',len(icons))
