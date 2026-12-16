from live_view import *
root=Path.cwd()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 data=[]
 for version in (13,14):
  os.chdir(root if version==14 else root.parent/'prev14')
  p,errors=page(b)
  data.append(p.evaluate("""async()=>{
   const A=await import('/src/ui/art.js'),{colors}=await import('/src/core/room.js')
   await A.loaded
   const c=document.createElement('canvas');c.width=160;c.height=140
   const g=c.getContext('2d',{willReadFrequently:true}),rows=[]
   g.fill=g.fillRect=()=>{} // omit both shadow passes to isolate the actual sprite
   for(let face of [-1,1])for(let steps of [0,24,48,72]){
    const hashes=new Set()
    for(const [color,value] of colors.entries()){
     g.clearRect(0,0,160,140)
     A.actor(g,{color,face,steps,moving:true,x:80,y:116},value)
     const d=g.getImageData(0,0,160,140).data
     let hash=0,mask=0,top=140,bottom=0
     for(let i=0;i<d.length;i+=4)if(d[i+3]>200){
      const y=Math.floor(i/640)
      top=Math.min(top,y);bottom=Math.max(bottom,y)
      hash=(Math.imul(hash,31)+d[i]+256*d[i+1]+65536*d[i+2])|0
      mask=(Math.imul(mask,31)+i)|0
     }
     hashes.add(hash);rows.push([top,bottom,mask])
    }
    if(hashes.size!==15)throw Error('duplicate color')
   }
   return rows
  }"""))
  assert not errors,errors
  p.close()
 assert len(data[1])==120 and all(a==b for a,b in zip(*data)),[(a,b) for a,b in zip(*data) if a!=b][:3]
 print('PASS sprite silhouette and bounds vs 013 (shadows excluded), distinct RGB images, 15 colors x 4 phases x 2 directions')
