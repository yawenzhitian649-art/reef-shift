from live_view import *
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 p,errors=page(b,1180,820)
 p.tap('#solo');p.tap('#submit')
 p.evaluate("""async()=>{
 const {Room,version}=await import('/src/core/room.js'),{maps}=await import('/src/maps/approved.js')
 await (await import('/src/ui/art.js')).loaded
 let g,players,time=9000,x,y,n
 const m=maps[0],tag=document.createElement('div')
 tag.style='position:fixed;bottom:30px;left:28px;background:#081626dc;padding:12px;color:white;font:bold 20px sans-serif'
 document.body.append(tag)
 window.setup=([index,count])=>{
 n=count;x=index?2944:1208;y=index?896:960
 g=new Room(4,'ミナ');g.solo=true
 for(let i=1;i<n;i++)g.add(i,{name:['','アオ','キイ','ハル'][i],v:version})
 g.command(0,{t:'start'},0);players=[...g.members.values()]
 players.forEach((q,i)=>{q.sign=i%2?-1:1;q.x=x-q.sign*(142+100*Math.floor(i/2));q.y=y+q.sign*54; q.color=i})
 tag.textContent=(index?'通信室':'医務室')+'  ↔  ラウンジ     /    幅 192    ・    '+n+'人'
 api.actors.clear()
 }
 window.cross=seq=>{
 for(const q of players)g.command(q.id,{t:'move',seq,x:q.sign,y:0},time)
 g.tick(time+=50,.05)
 for(const q of players){
 if(!m.free(q.x,q.y)||Math.abs(q.x-(x+q.sign*(seq*11.5-142-Math.floor(q.id/2)*100)))>.1)throw Error('blocked '+[q.id,q.x,q.y,seq])
 if(!m.visible(players[0].x,players[0].y,q.x,q.y))throw Error('sight')
 }
 ui.state(g.view(0),0);api.frame(time)
 return api.actors.size}
 }""")
 c=p.context.new_cdp_session(p);proc=encoder(base/'films'/'Crossing-015.mp4',fps=15)
 for index in range(2):
  for count in [2,3,4]:
   p.evaluate('args=>setup(args)',[index,count])
   for seq in range(1,35):
    size=p.evaluate('i=>cross(i)',seq)
    assert size==count,(size,count)
    frame=capture(c)
    if seq==19:(base/'screens'/f'cross-{index}-{count}.jpg').write_bytes(frame)
    proc.stdin.write(frame*(7 if seq in [1,34] else 1))
   print('PASS',index,count,flush=True)
 proc.stdin.close();assert proc.wait()==0 and not errors,errors
