from live_view import *
root=Path.cwd()
with sync_playwright() as pw,(base/'tests'/'start.csv').open('w') as f:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 writer=csv.writer(f);writer.writerow(['version','trial','map','preload','tilesReady','sceneMs','flushMs','totalMs'])
 for i in range(3):
  for v in ([16,17] if i!=1 else [17,16]):
   os.chdir(root if v==17 else root.parent/'prev17')
   p,e=page(b,1180,820)
   for k in range(3):
    for warm in ([False,True] if v==17 else [False]):
     row=p.evaluate("""async ([id,warm])=>{
      const {maps}=await import('/src/maps/approved.js'),A=await import('/src/ui/art.js'),T=await import('/src/ui/tiles15.js'),{colors}=await import('/src/core/room.js')
      await A.loaded;T.release()
      const m=maps[id],a=document.createElement('canvas');a.width=1180;a.height=820
      const c=a.getContext('2d'),team=new Map(colors.map((tint,i)=>[i,{x:m.spawn[0]+5*i,y:m.spawn[1],name:'P'+i,tint,face:1,color:i,target:{},moving:true,steps:0,closed:-1,targets:[]}]))
      if(warm)A.warmDeck(m)
      await new Promise(r=>setTimeout(r,500))
      const count=T.stats().count,t=performance.now()
      A.scene(c,m,team,team.get(0),1180,820,false,0)
      const s=performance.now();c.getImageData(0,0,1180,820);const end=performance.now()
      return [count,...[s-t,end-s,end-t].map(v=>+v.toFixed(2))]
     }""",[k,warm])
     writer.writerow([v,i,k,warm,*row]);f.flush()
   assert not e,e
   p.close()
 print('PASS')
