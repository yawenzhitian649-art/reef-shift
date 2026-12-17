"""Local-only browser instrumentation. Captures the actual viewport; no position logs are used as input."""
from pathlib import Path
import os,subprocess,base64,csv,json
from playwright.sync_api import sync_playwright
base=Path('../review17')
for folder in ['tests','films','screens']:(base/folder).mkdir(parents=True,exist_ok=True)
def page(b,w=960,h=540,solo=True):
 p=b.new_page(has_touch=True,viewport=dict(width=w,height=h))
 p.set_default_timeout(25000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(e.stack))
 def serve(route):
  path=route.request.url.split('?')[0].split('http://orbit.test/')[-1] or 'index.html'
  file=Path(path).resolve()
  if not file.is_relative_to(Path.cwd()) or not file.is_file():return route.abort()
  if path=='src/core/session.js':
   s=file.read_text().replace('room.mapId =','window.r=room;window.ui=ui;room.mapId =').replace('interval = setInterval','if(window.manual)return;interval = setInterval')
   return route.fulfill(body=s,content_type='application/javascript')
  if path=='src/core/main.js':
   s=file.read_text().replace('requestAnimationFrame(frame);','if(!window.manual)requestAnimationFrame(frame);')
   s+='\nwindow.api={frame,receive,actors,meetingUI,journal:typeof journal==="undefined"?null:journal,simulate:(r,id,clock)=>{solo=false;host=id===0;game={command:m=>r.command(id,m,clock())}}};'
   return route.fulfill(body=s,content_type='application/javascript')
  route.fulfill(path=file)
 p.route('http://orbit.test/**',serve)
 p.add_init_script('window.manual=true')
 p.goto('http://orbit.test/')
 p.wait_for_function('window.api!==undefined')
 return p,errors
def encoder(path,w=960,h=540,fps=12):
 return subprocess.Popen(['ffmpeg','-y','-loglevel','error','-framerate',str(fps),'-f','image2pipe','-vcodec','mjpeg','-i','-','-vcodec','libx264','-threads','2','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(path)],stdin=subprocess.PIPE)
def capture(c):
 return base64.b64decode(c.send('Page.captureScreenshot',{'format':'jpeg','quality':90,'optimizeForSpeed':True})['data'])
def travel(b,i):
 p,errors=page(b)
 p.tap('#solo');p.select_option('#plan',str(i));p.tap('#submit')
 p.evaluate("""async()=>{const {maps}=await import('/src/maps/approved.js'),{routes}=await import('/src/maps/routes.js')
 await (await import('/src/ui/art.js')).loaded
 const m=maps[r.mapId],q=r.members.get(0)
 window.routes=routes[m.id].map(([label,width,...s])=>({label,path:Array.from({length:s.length/2},(_,j)=>m.point(...s.slice(j*2,j*2+2)))}))
 m.links.forEach((path,k)=>window.routes.push({path,label:k===3?'移動床':'はしご '+(k+1),ride:true}))
 const tag=document.createElement('div')
 tag.style='position:fixed;bottom:7px;left:8px;color:white;background:#131b31e6;border-radius:8px;padding:6px 10px;font:600 15px system-ui;pointer-events:none'
 document.body.append(tag)
 let seq=0,time=5000,path,ride
 function paint(){
 ui.state(r.view(0),0);api.frame(time)
 }
 window.startPath=(n,reverse)=>{
 const t=window.routes[n];path=t.path.slice();if(reverse)path.reverse()
 ;[q.x,q.y]=path.shift();q.at=0;q.ride=null;q.dir=[0,0];ride=t.ride
 tag.textContent=(n+1)+' / '+window.routes.length+'　'+t.label+(reverse?'　復路':'　往路')
 time+=500;paint()
 if(ride){r.command(0,{t:'use'},time);if(!q.ride)throw Error('boarding failed')}
 }
 window.stepPath=()=>{
 for(let k=0;k<5&&path.length;k++){
 const [x,y]=path[0],dx=x-q.x,dy=y-q.y,d=Math.hypot(dx,dy),a=Math.max(11.5,d)
 const old=[q.x,q.y]
 if(!ride)r.command(0,{t:'move',seq:++seq,x:dx/a,y:dy/a},time)
 r.tick(time+=50,.05)
 if(!q.ride&&!m.free(q.x,q.y))throw Error('wall')
 if(Math.hypot(q.x-x,q.y-y)<.02)path.shift()
 else if(Math.hypot(q.x-old[0],q.y-old[1])<.01)throw Error('blocked '+tag.textContent)
 }
 paint()
 return path.length
 }
}""")
 c=p.context.new_cdp_session(p)
 labels=p.evaluate('routes.map(t=>t.label)')
 proc=encoder(base/f'films/Routes-{i+1}.mp4')
 frames=0
 with (base/f'tests/live-{i+1}.csv').open('w',encoding='utf-8-sig') as f:
  out=csv.writer(f);out.writerow(['区間','名称','方向','動画開始秒','動画終了秒','判定'])
  for j,label in enumerate(labels):
   for rev in [False,True]:
    begin=frames
    p.evaluate('v=>startPath(...v)',[j,rev])
    img=capture(c);proc.stdin.write(img*3);frames+=3
    for k in range(170):
     remaining=p.evaluate('stepPath()')
     img=capture(c);proc.stdin.write(img);frames+=1
     if not remaining:break
    assert not remaining,(j,label)
    proc.stdin.write(img*3);frames+=3
    assert not errors,errors
    out.writerow([j+1,label,'復路' if rev else '往路',round(begin/12,2),round(frames/12,2),'PASS'])
    f.flush()
   print(i+1,j+1,label,frames,flush=True)
 proc.stdin.close();assert proc.wait()==0
 p.close()
if __name__=='__main__':
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox'])
  for i in map(int,os.getenv('MAPS','012')):travel(b,i)
