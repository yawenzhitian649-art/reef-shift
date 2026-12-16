from live_view import *
out=base.resolve()
root=Path.cwd()
def save(p,name,code):
 blob=p.evaluate(code)
 (out/name).write_bytes(base64.b64decode(blob.split(',')[1]))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 for ver in [13,14]:
  os.chdir(root if ver==14 else root.parent/'prev14')
  p,errors=page(b,1280,800)
  p.tap('#solo');p.tap('#submit')
  p.evaluate("""async()=>{
   window.m=(await import('/src/maps/approved.js')).maps[0];window.A=await import('/src/ui/art.js');await A.loaded
   window.colors=(await import('/src/core/room.js')).colors
   window.cv=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
   window.deck=cv(m.w,m.h);deck.save();deck.translate(-m.w/48,-m.h/48);A.scene(deck,m,new Map(),{x:0,y:0,targets:[],closed:-1},m.w/.96,m.h/.96,true,0);deck.restore()
   window.avatars=()=>{let g=cv(1500,600);g.fillStyle='#273950';g.fillRect(0,0,1500,600)
    for(let i=0;i<15;i++){g.save();g.scale(1.65,1.65);A.actor(g,{color:i,x:(150+i%5*300)/1.65,y:(167+Math.floor(i/5)*200)/1.65,face:1},colors[i]);g.restore()}return g.canvas.toDataURL()}
   window.crop=i=>{let [x,y,a,b]=m.regions[i],g=cv(a-x,b-y);g.drawImage(deck.canvas,-x,-y);return g.canvas.toDataURL()}
   }""")
  for i in range(6):save(p,'screens/%d-%d.png'%(ver,i),'crop(%d)'%i)
  save(p,'screens/crew%d.png'%ver,'avatars()')
  if ver==14:
   save(p,'Deck-014.png','deck.canvas.toDataURL()')
   save(p,'Scale-014.png',"""async()=>{
    const {art}=await import('/src/ui/deck14.js')
    const g=cv(1880,940);g.scale(1.5,1.5);g.fillStyle='#102032';g.fillRect(0,0,1300,650);g.fillStyle='#ebf8ff';g.font='bold 29px sans-serif';g.fillText('ORBIT SHIFT   /   014     同一縮尺・ワールド単位',45,52)
    for(let y=110;y<=490;y+=45){g.fillStyle='#253f54';g.fillRect(40,y,1170,1)}
    const rows=[['suit',108,90,90,'身長 90'],['dining',380,380,276,'座席幅 約80'],['bed',685,114,192,'ベッド 114 × 192'],['vent',840,100,56,'ベント 100'],['panel',1060,280,173,'配電盤 280']]
    for(const [k,x,w,h,title] of rows){if(k==='suit')A.actor(g,{x,y:470,color:0,face:1},colors[0]);else g.drawImage(art[k],x-w/2,470-h,w,h)
    g.textAlign='center';g.fillStyle='#e6f6ff';g.font='bold 17px sans-serif';g.fillText(title,x,515)}
    g.fillStyle='#6befcd';g.fillRect(40,470,1170,2);g.fillRect(62,573,90,3);g.fillRect(62,567,2,15);g.fillRect(152,567,2,15);g.fillText('90 units',107,605)
    return g.canvas.toDataURL()}""")
   for i,(x,y) in enumerate([(2010,1405),(628,1205),(3376,1200),(719,2350),(2048,3020),(3320,2430)]):
    p.evaluate("""([x,y])=>{if(!m.free(x,y))throw Error('blocked');const q=r.members.get(0);Object.assign(q,{x,y});api.actors.clear();ui.state(r.view(0),0);api.frame(9000)}""",[x,y])
    p.screenshot(path=out/'screens'/('Play-%d.png'%i))
  assert not errors,errors
  p.close()
 for i,k in enumerate(['Lounge','Medical','Comms','Electrical','Storage','Engine']):
  subprocess.run(['convert',str(out/f'screens/13-{i}.png'),str(out/f'screens/14-{i}.png'),'+append',str(out/(k+'.png'))],check=True)
 subprocess.run(['convert',str(out/'screens/crew13.png'),str(out/'screens/crew14.png'),'-append',str(out/'Crew-014.png')],check=True)
 print('PASS')
