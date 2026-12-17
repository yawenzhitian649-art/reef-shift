from live_view import *
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 p,errors=page(b,1024,768)
 p.set_default_timeout(12000)
 p.tap('#solo');p.tap('#submit')
 js=p.evaluate
 js("""async()=>{
 const {Room,version}=await import('/src/core/room.js'),{initPowers}=await import('/src/roles/powers.js')
 await (await import('/src/ui/art.js')).loaded
 window.paint=()=>{r.tick(time,.05);api.receive(r.view(0),0);api.frame(time)}
 window.play=(job)=>{
 window.r=new Room(8,'ミナト');window.time=6500
 'カイ 凪 リオ あおい 紅茶 ソラ ユズ'.split(' ').forEach((name,i)=>r.add(i+1,{name,v:version}))
 Object.assign(r.options,{discuss:10,recruit:true})
 r.command(0,{t:'start'},0)
 window.g=r.match;window.a=g.all()
 for(const q of a)q.job=q.id===7?'impostor':q.id===0?job:'crew'
 Object.assign(a[1],{x:a[0].x+65,y:a[0].y})
 initPowers(g);api.simulate(r,0,()=>time);paint()
 }
 }""")
 js("""async()=>{
 const {listRoles}=await import('/src/roles/registry.js')
 window.inspectButtons=()=>{
 let rows=[]
 for(const role of listRoles()){
 play(role.id)
 if(role.id==='angel')a[0].out=true
 if(['meeting','guess','swap'].includes(role.mode))g.enter(a[1],"緊急会議")
 for(const remaining of [0,180]){
 a[0].next=a[0].power.ready=time+remaining*1000
 paint()
 const controls=['tasks','power','meetingPower','pulse','recruitAction'].map(id=>document.getElementById(id)).filter(x=>x.offsetWidth&&(!r.view(0).meeting||x.id==='meetingPower'))
 const rects=[]
 for(const el of controls){
 const b=el.getBoundingClientRect(),s=getComputedStyle(el,'::before')
 let msg=[]
 if(!s.backgroundImage.includes("svg"))msg.push("missing")
 if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)msg.push("overflow")
 if(b.x<0||b.y<0||b.right>innerWidth+1||b.bottom>innerHeight+1)msg.push("bounds")
 if(el.id!=='tasks'&&remaining&&(!el.disabled||['power','meetingPower','pulse'].includes(el.id)&&!el.innerText.includes("180秒")))msg.push("timer")
 if(rects.some(t=>b.left<t.right&&b.right>t.left&&b.top<t.bottom&&b.bottom>t.top))msg.push("overlap")
 rects.push(b);rows.push([innerWidth,innerHeight,role.name,el.id,remaining,Math.round(b.width),Math.round(b.height),msg.join('|')||'PASS'])
 }
 }
 }
 return rows
 }
 }""")
 results=[]
 for w,h in [(960,540),(820,1180),(1024,768),(1180,820)]:
  p.set_viewport_size(dict(width=w,height=h))
  results.extend(js("inspectButtons()"))
  print(w,len(results),flush=True)
 with (base/'Buttons-016.csv').open('w',encoding='utf-8-sig') as f:
  writer=csv.writer(f);writer.writerow(['画面幅','高さ','役職','要素','待機秒','幅','高さ','検査']);writer.writerows(results)
 bad=[x for x in results if x[-1]!='PASS']
 print('failures',len(bad),bad[:6],errors,flush=True)
 for key,cmd in [('field',"play('morph')"),('cooldown',"a[0].power.ready=a[0].next=time+40000;paint()"),('vote',"play('niceGuess');g.enter(a[1],'緊急会議');paint()"),('promotion',"play('sidekick');a[1].job='jackal';a[1].out=true;g.check();paint()")]:
  js(cmd);p.screenshot(path=base/'screens'/('button-'+key+'.png'))
 assert not errors and not bad
