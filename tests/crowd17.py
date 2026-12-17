from live_view import *
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 for w,h in [(1180,820),(1024,768),(820,1180),(960,540)]:
  p,e=page(b,w,h)
  r=p.evaluate("""async()=>{
   const {nameplates}=await import('/src/ui/nameplates.js'),a=document.createElement('canvas'),c=a.getContext('2d')
   a.width=innerWidth;a.height=innerHeight;const z=Math.min(a.width,a.height)/900,x=a.width/2/z,y=a.height/2/z
   c.scale(z,z)
   for(let k=0;k<30;k++){
    const team=Array.from({length:15},(_,i)=>({id:i,name:k%2?'同名':'プレイヤー名前番号'+i,x:x+Math.sin(i+k)*k*3,y:y+Math.cos(i+k)*k*3}))
    const r=nameplates(c,team,team[0],26,110,[{x:0,y:0,w:315/z,h:270/z}])
    if(r.length!==15||r.some((a,i)=>a.x<0||a.y<0||(a.x+a.w)*z>innerWidth||(a.y+a.h)*z>innerHeight||r.slice(i+1).some(b=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h)))throw Error('collision '+k)
   }
   return '30 layouts PASS'
  }""")
  assert not e,e
  print(w,h,r)
  p.close()
