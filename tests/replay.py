import subprocess,base64,json,os
from playwright.sync_api import sync_playwright
from pathlib import Path
root=Path('../review13')
subprocess.run(['esbuild','tests/replay.js','--bundle','--outfile=/tmp/replay.js'],check=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page()
 p.goto(Path('../Orbit-013.html').resolve().as_uri())
 p.add_script_tag(path='/tmp/replay.js')
 for i in range(3):
  data=json.loads((root/f'tests/track{i}.json').read_text())
  out=p.evaluate('v=>prepareReplay(v)',dict(id=i,data=data))
  (root/f'maps/Map-{i+1}.png').write_bytes(base64.b64decode(out))
  if not os.getenv('MOVIE'):continue
  proc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','15','-i','-','-pix_fmt','yuv420p','-vcodec','libx264','-threads','3','-preset','veryfast','-crf','20','-movflags','+faststart',str(root/f'movies/Walk-{i+1}.mp4')],stdin=subprocess.PIPE)
  for j,clip in enumerate(data):
   n=max(20,min(48,len(clip['f'])//3))
   for back in [False,True]:
    for offset in range(0,n,10):
     for img in p.evaluate('v=>frames7(v)',dict(index=j,back=back,offset=offset,total=n,count=min(10,n-offset))):proc.stdin.write(base64.b64decode(img))
  proc.stdin.close();assert proc.wait()==0
  print(i,'encoded',flush=True)
