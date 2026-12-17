from live_view import *
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 p,errors=page(b,1180,820)
 p.tap('#solo');p.tap('#submit')
 print(p.evaluate("""async()=>{
 const {maps}=await import('/src/maps/approved.js'),{stats,release,tiles}=await import('/src/ui/tiles15.js')
 const {interior}=await import('/src/ui/deck14.js')
 await (await import('/src/ui/art.js')).loaded
 function ctx(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})}
 const g=ctx(1280,900),results=[]
 for(const m of maps){
 const all=ctx(m.w,m.h);interior(all,m,0,0,m.w,m.h,true)
 let diff=0,total=0,bad=0,peak=0
 for(const [x,y] of m.locations){
 const u=Math.round(Math.max(0,Math.min(m.w-1280,x-640))),v=Math.round(Math.max(0,Math.min(m.h-900,y-450)))
 g.save();g.translate(-u,-v);interior(g,m,u+640,v+450,1280,900,false);g.restore()
 let a=g.getImageData(0,0,1280,900).data,b=all.getImageData(u,v,1280,900).data
 for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
 total++;diff+=d;if(d>25)bad++}
 peak=Math.max(peak,stats().bytes)
 }
 all.canvas.width=0;results.push({map:m.id,peak,meanDelta:diff/total,outliers:bad,total})
 if(diff/total>1||bad/total>.003)throw Error(JSON.stringify(results))
 }
 release();if(stats().bytes)throw Error('unreleased')
 return results
 }"""))
 assert not errors,errors
