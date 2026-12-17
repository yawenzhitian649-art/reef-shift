"""Same camera, timing and generated actor motion for a paired renderer comparison."""
from live_view import *
root=Path.cwd()
dst=(base/'tests').resolve()
with sync_playwright() as pw, (dst/'render.csv').open('w') as f:
 writer=csv.writer(f)
 writer.writerow(['version','map','players','frames','fps','p95ms','p99ms','staticCanvasBytes','tileBytes','overviewWithTilesBytes','over33ms','maxMs'])
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 for k in [0,1,2]:
  for ver in ([15,16] if k!=1 else [16,15]):
   os.chdir(root if ver==16 else root.parent/'prev16')
   p,errors=page(b,1180,820)
   p.tap('#solo');p.select_option('#plan',str(k));p.tap('#submit')
   p.evaluate("""async ([id,v])=>{
   const {maps}=await import('/src/maps/approved.js'),A=await import('/src/ui/art.js'),{colors}=await import('/src/core/room.js')
   const stats=v>=15?(await import('/src/ui/tiles15.js')).stats:()=>({bytes:0})
   await A.loaded
   const m=maps[id],screen=document.querySelector('canvas')
   screen.width=1180;screen.height=820
   const c=screen.getContext('2d'),size=t=>t?4*t.width*t.height:0
   const statics=maps.reduce((n,a)=>n+size(a.layer)+size(a.original)+size(a.platform?.canvas)+(a.furniture||[]).reduce((s,[q])=>s+size(q),0),0)
   window.bench=async n=>{
    if(v>=15)(await import("/src/ui/tiles15.js")).release()
    const team=new Map(colors.slice(0,n).map((tint,i)=>[i,{name:'P'+i,tint,face:1,color:i,target:{},moving:true,steps:0,closed:-1,targets:[]}]))
    const times=[],pos=m.spawn
    const render=(f,overview)=>{
     for(let [i,q] of team){
      q.x=pos[0]+175*Math.sin(f*.024+i*2.4);q.y=pos[1]+105*Math.cos(f*.028+i*2.4);q.steps=f*4}
     c.save();A.scene(c,m,team,team.get(0),1180,820,overview,f*16.667);c.restore()
    }
    let bytes=0
    for(let f=-80;f<=240;f++){
      let t=await new Promise(requestAnimationFrame)
      render(f,false);if(f>=0)times.push(t);bytes=Math.max(bytes,stats().bytes)
    }
    const sorted=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
    const pct=f=>+(sorted[Math.ceil(sorted.length*f)-1].toFixed(2))
    render(240,true)
    if((v===16||id<2)&&stats().bytes<=bytes)throw Error("preview cache missing")
    return [240,+(240000/(times.at(-1)-times[0])).toFixed(2),pct(.95),pct(.99),statics,bytes+(v===14&&id===0?4*m.w*m.h:0),stats().bytes,sorted.filter(x=>x>33.5).length,pct(1)]
   }
   }""",[k,ver])
   for actors in (1,15):
    row=[ver,k,actors,*p.evaluate('n=>bench(n)',actors)]
    writer.writerow(row);f.flush();print(row,flush=True)
   assert not errors,errors
   p.close()
