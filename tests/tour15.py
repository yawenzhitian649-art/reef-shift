from live_view import *
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 p,errors=page(b,1152,720)
 p.tap('#solo');p.select_option('#plan','1');p.tap('#submit')
 p.evaluate("""async path=>{
 const {maps}=await import('/src/maps/approved.js');await (await import('/src/ui/art.js')).loaded
 const m=maps[1],q=r.members.get(0)
 ;[q.x,q.y]=path.shift();api.actors.clear()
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
 }""",json.loads(subprocess.check_output(["node","tests/itinerary15.js"])))
 c=p.context.new_cdp_session(p)
 proc=encoder(base/'films'/'Walk-015.mp4',fps=12)
 last=None
 for i in range(4200):
  info=p.evaluate('step()')
  if not info:break
  if info[2]!=last:print(i,info,flush=True);last=info[2]
  if i%3==0:proc.stdin.write(capture(c))
 proc.stdin.close();assert proc.wait()==0 and i<4199 and not errors,errors
 print('PASS continuous movement',i)
