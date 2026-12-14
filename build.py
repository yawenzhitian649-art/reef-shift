from pathlib import Path
import re
html=Path('index.html').read_text().replace('<link rel="stylesheet" href="css/main.css">','<style>'+Path('css/main.css').read_text()+'</style>')
parts=[]
for module in ['roles/echo','roles/registry','maps/bay','player/move','input/control','network/local','tasks/checks','ui/render','core/main']:
    code=Path('src/'+module+'.js').read_text()
    parts.append(re.sub('^import .*$', '',code,flags=re.M).replace('export default','const echo=').replace('export ',''))
Path('../ReefShift.html').write_text(html.replace(' src="src/core/main.js">','>\n'+'\n'.join(parts)),encoding='utf8')
