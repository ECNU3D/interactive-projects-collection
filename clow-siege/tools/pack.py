from pathlib import Path
import re, json, base64
root=Path(__file__).resolve().parents[1]
def read(p):
 return (root/p).read_text(encoding="utf-8-sig")
def url(p):
 mime={'.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.jpg':'image/jpeg'}[Path(p).suffix.lower()]
 return 'data:'+mime+';base64,'+base64.b64encode((root/p).read_bytes()).decode('ascii')
html=read('index.html')
css=re.sub(r'url\(["\']?([^\)"\']+)["\']?\)',lambda m:'url('+url(m[1])+')',read('style.css'))
cat=read('assets/catalog.js')
cat=re.sub('assets/thumbs/[a-zA-Z0-9.]+',lambda m:url(m[0]),cat)
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
html=html.replace('<script src="assets/catalog.js"></script>','<script>'+cat+'</script>')
html=html.replace('<script src="assets/fan-mesh.js"></script>','<script>'+read('assets/fan-mesh.js')+'</script>')
html=html.replace('<script src="app.js"></script>','<script>'+read('app.js')+'</script>')
html=html.replace('</body>','<!-- '+read('assets/serif-license.txt').replace('--','—')+' -->\n</body>')
out=root/'dist'/'星之封印·星灵觉醒.html'
out.parent.mkdir(exist_ok=True)
out.write_text(html,encoding='utf8')
print(out, out.stat().st_size)
