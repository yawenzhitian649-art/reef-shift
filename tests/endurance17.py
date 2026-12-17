"""Single, uninterrupted final renderer endurance run. One fsynced JSON line per sample."""
from live_view import *
import hashlib,time,resource,math
def digest():
 h=hashlib.sha256()
 for path in sorted([Path('../Orbit-017.html'),Path('build.py'),Path('index.html')]+[p for d in ['assets','src','css','vendor','docs/design/reference'] for p in Path(d).rglob('*') if p.is_file()]):
  h.update(path.read_bytes())
 return h.hexdigest()
def rss():
 total=0
 for proc in Path('/proc').glob('[0-9]*/status'):
  try:
   s=proc.read_text()
   if 'chromium' in s.splitlines()[0]:total+=int(s.split('VmRSS:')[1].split()[0])
  except (OSError,IndexError):pass
 return total
with (base/'tests'/'endurance.jsonl').open('w') as log,sync_playwright() as pw:
 def record(**args):
  print(json.dumps(args),file=log,flush=True);os.fsync(log.fileno())
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-background-timer-throttling'])
 sha=digest()
 record(hash=sha,browser=b.version,head=subprocess.check_output(['git','rev-parse','HEAD']).decode().strip())
 p,errors=page(b,1180,820);p.tap('#solo');p.select_option('#plan','2');p.tap('#submit')
 session=p.context.new_cdp_session(p)
 p.evaluate("""async()=>{
 const {maps}=await import('/src/maps/approved.js'),A=await import('/src/ui/art.js'),{stats}=await import('/src/ui/tiles15.js'),{colors}=await import('/src/core/room.js')
 await A.loaded;const c=document.querySelector('canvas').getContext('2d');c.canvas.width=1180;c.canvas.height=820
 const team=new Map(colors.map((tint,i)=>[i,{name:'P'+i,tint,face:1,color:i,target:{},moving:true,steps:0,closed:-1,targets:[],visited:new Set()}]))
 if(team.size!==15)throw Error('team')
 let start=null,last=null,frames=0,span=[],changes=0,previous=-1,peak=0
 function run(now){
 if(start===null)start=now;
 const t=(now-start)/1000,id=Math.floor(t/10)%3,m=maps[id],pos=m.locations[Math.floor(t/4)%m.locations.length]
 for(const [i,q] of team){q.x=pos[0]+180*Math.sin(t+i*2.4);q.y=pos[1]+135*Math.cos(t+i*2.4);q.steps=t*220}
 api.journal.update({playing:true,mapId:id},team.get(0),true,false,{id:"crew",name:"クルー"},"")
 c.save();A.scene(c,m,team,team.get(0),1180,820,false,now);c.restore()
 const st=stats();if(st.count>20||st.map!==id)throw Error('cache')
 peak=Math.max(peak,st.bytes)
 if(previous!==id){if(previous>=0)changes++;previous=id}
 if(last!==null)span.push(+(now-last).toFixed(2));last=now;frames++;requestAnimationFrame(run)}
 requestAnimationFrame(run)
 window.measure=()=>{let r={seconds:(last-start)/1000,frames,changes,peak,st:stats(),span};span=[];return r}
 }""")
 start=time.monotonic()
 for i in range(1,63):
  time.sleep(max(0,start+i*10-time.monotonic()))
  sample=p.evaluate('measure()')
  record(**sample,heap=session.send('Runtime.getHeapUsage'),rssKiB=rss(),errors=errors)
  assert not errors and sample['span'],errors
 assert sample['seconds']>=610 and sample['changes']>=60 and digest()==sha
 record(hash=sha,status='PASS')
