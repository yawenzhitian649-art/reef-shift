from live_view import *
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox'])
 p,errors=page(b,1024,768)
 p.tap('#solo');p.tap('#submit')
 js=p.evaluate
 js("""async()=>{
 const {Room,version}=await import('/src/core/room.js'),{nearby}=await import('/src/maps/approved.js')
 await (await import('/src/ui/art.js')).loaded
 window.startRound=()=>{
 window.test=new Room(15,'ミナト')
 'カイ 凪 リオ あおい 紅茶 ソラ ユズ シオン ラムネ コハク ホシ ハル アキ ナギサ'.split(' ').forEach((name,i)=>test.add(i+1,{name,v:version}))
 test.presentations=true
 Object.assign(test.options,{discuss:10,vote:60,anonymous:true,delay:0})
 test.command(0,{t:'start'},0)
 for(const q of test.members.values())q.job=q.id===13?'impostor':'crew'
 }
 startRound()
 window.callMeeting=()=>{
 const m=test.match.map
 for(let i=0;i<360;i++){
 let [x,y]=m.meeting;x+=210*Math.cos(i);y+=210*Math.sin(i)
 if(m.free(x,y)&&nearby(m,{x,y}).label==='緊急会議'){
 Object.assign(test.members.get(0),{x,y});test.command(0,{t:'use'},6000);break
 }}
 }
 window.paint=([time,id,offset])=>{
 test.tick(time,.05);let s=test.view(id)
 api.receive(s,id);api.frame(time)
 document.getAnimations().forEach(a=>{a.pause();a.currentTime=offset})
 return s.stage||(s.result?(s.result.winners.includes(id)?'win':'loss'):s.phase)
 }
 }""")
 c=p.context.new_cdp_session(p)
 proc=encoder(base/'films'/'Scenes.mp4',fps=15)
 n=0
 def clip(name,t,d,id=0,kind=None):
  global n
  print(round(n/15,2),name,flush=True)
  for i in range(round(d*.015)):
   offset=i*1000/15
   k=js('paint',[t+offset,id,offset])
   assert k==(kind or name),(name,k)
   if i==round(d*.0075):p.screenshot(path=base/'screens'/(name+'.png'))
   proc.stdin.write(capture(c));n+=1
 clip('launch',0,1450);clip('role',1450,2650)
 js('''()=>{const a=test.members.get(13),b=test.members.get(1);a.x=b.x;a.y=b.y;test.command(13,{t:'ability'},10000);test.command(13,{t:'report'},10050)}''')
 clip('report',10050,1700)
 js("test.remove(14);test.command(0,{t:'chat',turn:1,text:'どこで見かけましたか？'},12000);test.command(13,{t:'chat',turn:1,text:'ラウンジです。'},12100)")
 clip('discussion',12200,1200,kind='meeting')
 assert p.locator('.crewCard:enabled').count()==0
 p.tap('#chatTab');clip('chat',13500,1300,kind='meeting');p.tap('#voteTab')
 js("test.command(2,{t:'vote',turn:1,id:13},22000);paint([22001,0,0])")
 assert all(p.locator('.crewCard.'+k).count()==1 for k in ['lost','gone','voted'])
 p.tap('[data-id="13"].crewCard');p.tap('#undo');p.tap('[data-id="13"].crewCard')
 assert p.locator('#confirmVote').is_enabled()
 clip('vote',22100,1600,kind='meeting')
 js("for(const a of test.match.alive())test.command(a.id,{t:'vote',turn:1,id:13},24000)")
 assert js("!test.view(0).summary.ballots")
 clip('tally',24000,3150);clip('eject',27150,2500)
 clip('win',29650,2000);clip('loss',32000,2000,13)
 js("startRound();test.options.anonymous=false;for(const q of test.match.roster)q.name='宇宙船テスト乗員'+q.id;callMeeting()")
 clip('emergency',6000,1700)
 js("for(const a of test.match.alive())test.command(a.id,{t:'vote',turn:1,id:13},19000)")
 assert js("test.view(0).summary.ballots.length===15")
 clip('public',19000,3150,kind='tally')
 assert js("document.querySelector('.wideVote .tickets').textContent.split('、').length===15 && [...document.querySelectorAll('.tickets')].every(e=>e.scrollWidth<=e.clientWidth+1 && e.scrollHeight<=e.clientHeight+1)")
 proc.stdin.close();assert proc.wait()==0
 assert not errors,errors
 print('PASS',n)
