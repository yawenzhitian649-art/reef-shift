from live_view import *
import time
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-background-timer-throttling'])
 p,errors=page(b,1180,820)
 p.tap('#solo');p.select_option('#plan','1');p.tap('#submit')
 session=p.context.new_cdp_session(p)
 p.evaluate("""async()=>{
 const {maps}=await import('/src/maps/approved.js'),A=await import('/src/ui/art.js'),{stats}=await import('/src/ui/tiles15.js'),{colors}=await import('/src/core/room.js')
 await A.loaded;const c=document.querySelector('canvas').getContext('2d')
 const team=new Map(colors.map((tint,i)=>[i,{name:'P'+i,tint,face:1,color:i,target:{},moving:true,steps:0,closed:-1,targets:[]}]))
 let frames=0,start=performance.now(),last=start,index=1,span=[]
 function run(now){
 const t=Math.max(0,now-start)/1000,m=maps[index],pos=m.locations[Math.floor(t/4)%m.locations.length]
 for(let [i,q] of team){q.x=pos[0]+180*Math.sin(t+i*2.4);q.y=pos[1]+135*Math.cos(t+i*2.4);q.steps=t*220}
 c.save();A.scene(c,m,team,team.get(0),1180,820,false,now);c.restore()
 frames++;span.push(now-last);last=now;requestAnimationFrame(run)}
 requestAnimationFrame(run)
 window.measure=(next)=>{const a=span.sort((a,b)=>a-b),n=a.length;span=[];index=next;return [frames,n,Math.round(a[Math.floor(.99*n)]||0),stats()]}
 }""")
 start=time.monotonic()
 for i in range(62):
  t=start+i*10-time.monotonic()
  if t>0:time.sleep(t)
  if i%3==0:session.send('HeapProfiler.collectGarbage')
  print(round(time.monotonic()-start,2),p.evaluate('i=>measure(i)',i%3),session.send('Runtime.getHeapUsage'),flush=True)
  assert not errors,errors[:2]
 print('PASS')
