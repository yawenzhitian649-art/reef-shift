"""Render a listening reel using the bundled game's synthesizer and real viewport captures."""
from live_view import *
from tempfile import TemporaryDirectory
import wave
with TemporaryDirectory() as tmp,sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox'])
 p,errors=page(b,1024,768)
 p.tap('#solo');p.tap('#submit')
 vent=p.evaluate("""async()=>{
 const {Room,version}=await import('/src/core/room.js')
 await (await import('/src/ui/art.js')).loaded
 const m=new Room(4,'ミナト');for(let i=1;i<4;i++)m.add(i,{name:'P'+i,v:version})
 m.command(0,{t:'start'},0)
 for(let q of m.members.values())q.job=q.id?'crew':'impostor'
 let a=m.members.get(0);[a.x,a.y]=m.match.map.vents[0]
 m.tick(5000,.05);api.receive(m.view(0),0);api.frame(5000)
 m.command(0,{t:'use'},5100);m.tick(5200,.05);api.receive(m.view(0),0);api.frame(5200)
 return a.vent
 }""")
 assert vent>=0
 p.screenshot(path=base/'screens/vent.png')
 p.evaluate("""async()=>{
 const {beat,effect}=await import('/src/ui/audio.js')
 const c=new OfflineAudioContext(1,44100*49,44100)
 function gain(v){const a=c.createGain();a.gain.value=v;a.connect(c.destination);return a}
 const bg=gain(.32),fx=gain(.64)
 for(let i=0;i<16;i++){beat(bg,'title',i*.435,i);beat(bg,'lobby',7+i*.31,i)}
 for(let i=0;i<7;i++)effect(fx,'step',13.1+.28*i)
 const list=[[6.8,'tap'],[12.6,'tap'],[15.05,'task'],[15.6,'task'],[16.1,'done'],[17.05,'fault'],[19.15,'repair'],[20.1,'vent'],[20.8,'vent'],[22,'launch'],[23.47,'role'],[26.13,'report'],[29.07,'tap'],[30.4,'tap'],[31.35,'vote'],[32,'tally'],[35.13,'eject'],[37.67,'win'],[39.67,'loss'],[41.67,'emergency'],[43.4,'tally']]
 for(const [at,k] of list)effect(fx,k,at)
 const out=await c.startRendering()
 window.pcm=Int16Array.from(out.getChannelData(0),x=>Math.round(32767*Math.max(-1,Math.min(1,x))))
 }""")
 assert not errors,errors
 wav=Path(tmp)/'mix.wav'
 with wave.open(str(wav),'wb') as f:
  f.setparams((1,2,44100,0,'NONE','NONE'))
  for i in range(49):
   data=base64.b64decode(p.evaluate("i=>btoa(String.fromCharCode(...new Uint8Array(pcm.buffer,i*88200,88200)))",i))
   f.writeframes(data)
 print('Synthesized',wav.stat().st_size,flush=True)
 b.close()
 inputs=[];chains=[]
 for i,(src,t) in enumerate([('title',7),('lobby-15',6),('Routes-1',2),('01',2),('14',3),('vent',2),('Scenes',None)]):
  inputs+=['-i',str(base/'films'/(src+'.mp4'))] if src in ('Routes-1','Scenes') else ['-loop','1','-framerate','15','-i',str(base/'screens'/(src+'.png'))]
  chains.append(f'[{i}:v]'+(f'trim=duration={t},' if t else '')+f'setpts=PTS-STARTPTS,scale=1024:768:force_original_aspect_ratio=decrease,pad=1024:768:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=15,format=yuv420p[v{i}]')
 chains.append(''.join(f'[v{i}]' for i in range(7))+'concat=n=7:v=1:a=0[v]')
 subprocess.run(['ffmpeg','-y','-loglevel','error','-filter_complex_threads','2',*inputs,'-i',str(wav),'-filter_complex',';'.join(chains),'-map','[v]','-map','7:a','-c:v','libx264','-preset','veryfast','-threads','2','-crf','18','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',str(base/'films'/'Orbit-013-Audio.mp4')],check=True)
 print('PASS')
