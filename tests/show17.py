from live_view import *
root=Path.cwd()
out=base.resolve()
names=['Lounge','Workshop','Science','Medical','Admin','Electrical','Storage','Engine','Comms','Deck']
for folder in ['compare','play']:(out/folder).mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 for ver in ([15] if os.getenv('PLAY_ONLY') else [16,17]):
  os.chdir(root if ver==17 else root.parent/'prev17')
  for k in [0,1,2]:
   p,errors=page(b,1280,800)
   p.tap('#solo');p.select_option('#plan',str(k));p.tap('#submit')
   boxes=p.evaluate("""async id=>{
   window.m=(await import('/src/maps/approved.js')).maps[id];window.A=await import('/src/ui/art.js');await A.loaded
   const a=document.createElement('canvas');a.width=m.w;a.height=m.h
   window.deck=a.getContext('2d');deck.save();deck.translate(-m.w/48,-m.h/48);A.scene(deck,m,new Map(),{x:0,y:0,targets:[],closed:-1},m.w/.96,m.h/.96,true,0);deck.restore()
   return m.regions.slice(0,m.rooms.length)
   }""",k)
   name=['Small','Medium','Flagship'][k]
   file=out/'art'/f'{name}-0{ver}.png'
   if not os.getenv("PLAY_ONLY"):file.write_bytes(base64.b64decode(p.evaluate('deck.canvas.toDataURL().split(",")[1]')))
   print(name,ver,len(boxes),flush=True)
   if ver==17:
    for i,(x,y,a,h) in enumerate(boxes):
     subprocess.run(['convert',str(out/'art'/f'{name}-016.png'),str(file),'-crop',f'{a-x+64}x{h-y+64}+{x-32}+{y-32}','+repage','+append','-quality','95',str(out/'compare'/f'{name}-{i+1:02}.jpg')],check=True)
   assert not errors,errors
   p.close()
