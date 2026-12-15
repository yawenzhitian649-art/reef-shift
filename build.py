"""Bundle the release for offline practice. Run in project root with Node and esbuild."""
from pathlib import Path
import subprocess, os
html=Path('index.html').read_text(encoding='utf8')
css=Path('css/main.css').read_text(encoding='utf8')
peer=Path('vendor/peerjs.min.js').read_text(encoding='utf8')
bundle=subprocess.check_output([os.getenv('ESBUILD','esbuild'),'src/core/main.js','--bundle','--format=iife']).decode()
html=html.replace('<link rel="stylesheet" href="css/main.css?v=021" />','<style>'+css+'</style>')
html=html.replace('<script src="vendor/peerjs.min.js"></script>\n  <script type="module" src="src/core/main.js?v=021"></script>','<script>'+peer+'\n</script><script>'+bundle+'</script>')
import base64,json
images={str(p):'data:image/png;base64,'+base64.b64encode(p.read_bytes()).decode() for p in Path('docs/design/reference').glob('*.png')}
import mimetypes
for p in Path('assets/maps').rglob('*'):
 if p.suffix.lower() in {'.png','.webp','.jpg','.jpeg'}:
  images[p.as_posix()]='data:'+mimetypes.guess_type(p.name)[0]+';base64,'+base64.b64encode(p.read_bytes()).decode()
html=html.replace('<canvas>' , '<script>window.art='+json.dumps(images)+'</script><canvas>')
Path('../Orbit-006.html').write_text(html,encoding='utf8')
