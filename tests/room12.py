from live_view import *
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 p,errors=page(b)
 for i in range(3):
  data=p.evaluate("""async i=>{
 const {maps}=await import('/src/maps/approved.js'),{rooms}=await import('/src/maps/pilot.js'),{scene,loaded}=await import('/src/ui/art.js')
 await loaded
 const m=maps[0],r=rooms[i],a=document.createElement('canvas'),c=a.getContext('2d')
 a.width=r.w*2;a.height=r.h
 for(let j=0;j<2;j++){
 location.hash=j?'after':'before';c.save();c.translate(j*r.w,0);c.beginPath();c.rect(0,0,r.w,r.h);c.clip();c.translate(-r.x-m.w/48,-r.y-m.h/48)
 scene(c,m,new Map(),{x:0,y:0,targets:[],closed:-1},m.w/.96,m.h/.96,true,0);c.restore()
 }
 return a.toDataURL()
 }""",i)
  (base/(['Lounge','Medical','Electrical'][i]+'.png')).write_bytes(base64.b64decode(data.split(',')[1]))
 assert not errors,errors
 print('PASS full room comparisons')
