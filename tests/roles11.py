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
 c=p.context.new_cdp_session(p)
 proc=encoder(base/'films'/'Roles.mp4',fps=8)
 def snap(name):
  assert not errors,errors
  p.screenshot(path=base/'screens'/(name+'.png'))
  proc.stdin.write(capture(c)*14);print('PASS',name,flush=True)
 js("play('tracker')")
 snap('tracker');p.tap('#power');snap('target')
 p.tap('#powerOK');js('paint()');assert js('a[0].power.track===1');snap('tracking')
 js("play('morph')");p.tap('#power');p.tap('#powerOK');js('paint()')
 assert js('!!a[0].power.sample');snap('sample')
 p.tap('#power');p.tap('#powerOK');js('paint()');assert js('r.view(0).list[0].name===a[1].name');snap('morph')
 js("play('jackal')");snap('jackal');p.tap('#recruitAction');js('paint()');assert js("g.recruited===1");snap('recruit')
 js("play('niceGuess');g.enter(a[0],'緊急会議');paint()");snap('guessMeeting')
 p.tap('#meetingPower');p.select_option('#power-guess','crew');snap('guess')
 p.tap('#powerOK');js('paint()');assert js('a[1].out');snap('judgement')
 js("play('collector');g.rule(a[0])[7]=1;[a[0].x,a[0].y]=g.items[0];paint()")
 snap('collector');p.tap('#power');p.tap('#powerOK');js('paint()');assert js('g.result.winner==="third"');p.wait_for_timeout(1400);snap('independent')
 proc.stdin.close();assert proc.wait()==0
