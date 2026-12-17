from live_view import *
root=Path.cwd()
dst=base.resolve()/'tests'
with sync_playwright() as pw, (dst/'cold.csv').open('w') as f:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 writer=csv.writer(f);writer.writerow(['build','trial','map','firstShadeMs','firstFourPosesMs'])
 for i in range(3):
  for v in (['015','016','016-R'] if i%2==0 else ['016-R','016','015']):
   os.chdir(root if v=='016-R' else root.parent/('prev16' if v=='015' else 'baseline16'))
   p,err=page(b,1180,820)
   rows=p.evaluate("""async()=>{
   const {maps}=await import('/src/maps/approved.js'),A=await import('/src/ui/art.js'),{shade}=await import('/src/ui/sight.js'),{colors}=await import('/src/core/room.js')
   await A.loaded
   const a=document.createElement('canvas');a.width=1500;a.height=112
   const c=a.getContext('2d',{willReadFrequently:true}),start=performance.now()
   for(let i=0;i<4;i++){
    colors.forEach((color,k)=>A.actor(c,{x:50+k*100,y:96,face:1,moving:true,steps:i*24},color))
    const pixels=c.getImageData(0,0,1500,112).data
    for(let k=0;k<15;k++)if(pixels[(60*1500+50+k*100)*4+3]<140)throw Error('missing actor')
   }
   const poses=performance.now()-start
   return maps.map(m=>{const t=performance.now();shade(c,m,{x:m.spawn[0],y:m.spawn[1],closed:-1});return [m.id,+(performance.now()-t).toFixed(2),+poses.toFixed(2)]})
   }""")
   assert not err
   for row in rows:writer.writerow([v,i,*row])
   f.flush();p.close()
 print('PASS')
