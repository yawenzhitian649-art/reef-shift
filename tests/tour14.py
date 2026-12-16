from live_view import *
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 p,errors=page(b,1152,720)
 p.tap('#solo');p.tap('#submit')
 p.evaluate("""async()=>{
 const {maps}=await import('/src/maps/approved.js');await (await import('/src/ui/art.js')).loaded
 const m=maps[0],q=r.members.get(0)
 Object.assign(q,{x:400,y:1250});api.actors.clear()
 const path=[[650,1250],[632,1060],[698,1210],[1000,1200],[1030,960],[1440,960],[1440,1180],[1600,1430],[2060,1430],[2440,1390],[2660,1110],[2660,896],[3120,896],[3160,1090],[3376,1160],[3376,1872],[3088,1872],[2864,2048],[2864,2208],[3280,2208],[3340,2400],[3310,2590],[3350,2210],[2864,2208],[2032,2208],[2032,2672],[1968,2832],[2048,3000],[1968,2832],[2032,2672],[2032,2208],[1040,2208],[770,2160],[740,2460],[590,2670]]
 let time=8000,seq=0
 window.step=()=>{
 if(!path.length)return null
 let [x,y]=path[0],dx=x-q.x,dy=y-q.y,d=Math.hypot(dx,dy),f=Math.max(d,11.5),ox=q.x,oy=q.y
 r.command(0,{t:'move',seq:++seq,x:dx/f,y:dy/f},time)
 r.tick(time+=50,.05)
 if(!m.free(q.x,q.y)||Math.hypot(ox-q.x,oy-q.y)<.001)throw Error([q.x,q.y,x,y].join())
 if(Math.hypot(x-q.x,y-q.y)<.01)path.shift()
 ui.state(r.view(0),0);api.frame(time)
 return [q.x,q.y,m.roomAt(q.x,q.y)]
 }
 }""")
 c=p.context.new_cdp_session(p)
 proc=encoder(base/'films'/'Walk-014.mp4',fps=10)
 last=None
 for i in range(1900):
  info=p.evaluate('step()')
  if not info:break
  if info[2]!=last:print(i,info,flush=True);last=info[2]
  if i%2==0:proc.stdin.write(capture(c))
 proc.stdin.close();assert proc.wait()==0 and i<1899 and not errors,errors
 print('PASS continuous movement',i)
