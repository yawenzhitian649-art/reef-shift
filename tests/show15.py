from live_view import *
root=Path.cwd()
out=base.resolve()
names=['Lounge','Workshop','Science','Medical','Admin','Electrical','Storage','Engine','Comms','Deck']
for folder in ['compare','play']:(out/folder).mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 for ver in ([15] if os.getenv('PLAY_ONLY') else [14,15]):
  os.chdir(root if ver==15 else root.parent/'prev15')
  for k in [0,1]:
   p,errors=page(b,1280,800)
   p.tap('#solo');p.select_option('#plan',str(k));p.tap('#submit')
   boxes=p.evaluate("""async id=>{
   window.m=(await import('/src/maps/approved.js')).maps[id];window.A=await import('/src/ui/art.js');await A.loaded
   const a=document.createElement('canvas');a.width=m.w;a.height=m.h
   window.deck=a.getContext('2d');deck.save();deck.translate(-m.w/48,-m.h/48);A.scene(deck,m,new Map(),{x:0,y:0,targets:[],closed:-1},m.w/.96,m.h/.96,true,0);deck.restore()
   return m.regions.slice(0,m.rooms.length)
   }""",k)
   name='Medium' if k else 'Small'
   file=out/f'{name}-0{ver}.png'
   if not os.getenv("PLAY_ONLY"):file.write_bytes(base64.b64decode(p.evaluate('deck.canvas.toDataURL().split(",")[1]')))
   if ver==15:
    for i,(x,y,a,h) in enumerate(boxes):
     label=name+'-'+(names[i] if k else ['Lounge','Clinic','Radio','Power','Freight','Turbine'][i])
     place=([(1060,1765),(3580,1790),(1560,733),(3180,733),(831,3040),(1580,3260),(2630,3192),(3390,3345),(4137,2650),(2180,1800)] if k else [(1840,1390),(748,1200),(3218,1240),(842,2500),(1890,2890),(3435,2400)])[i]
     p.evaluate("""([x,y])=>{const q=r.members.get(0);let i=0;while(!m.free(x,y,35)&&i++<25)y-=12;if(!m.free(x,y))throw Error("invalid placement");q.x=x;q.y=y;api.actors.clear();ui.state(r.view(0),0);api.frame(9000)}""",place)
     p.screenshot(path=out/'play'/(label+'.png'))
     if not os.getenv("PLAY_ONLY"):subprocess.run(['convert',str(out/f'{name}-014.png'),str(file),'-crop',f'{a-x+64}x{h-y+64}+{x-32}+{y-32}','+repage','+append',str(out/'compare'/(label+'.png'))],check=True)
   assert not errors,errors
   print(name,ver,flush=True);p.close()
