"""Build a portable offline copy. This inlines the same individually compressed GLBs."""
from pathlib import Path
from base64 import b64encode
from html import escape
import re,sys,json
ROOT=Path(__file__).resolve().parents[1]
def read(path):
    return (ROOT/path).read_text(encoding='utf-8-sig')
def uri(file):
    file=ROOT/file
    mime={'.svg':'image/svg+xml','.woff2':'font/woff2','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png'}[file.suffix]
    return 'data:'+mime+';base64,'+b64encode(file.read_bytes()).decode('ascii')
def embed(name):
    return read(name).replace('</script','<\\/script')
def build(dest):
    doc=read('index.html')
    # Render the header before the embedded model bank is parsed.
    doc=re.sub(r'  <script src="[^"]+" defer></script>\n','',doc)
    doc=re.sub(r'  <link rel="preload".*?\n','',doc)
    style=read('style.css').replace('assets/serif.woff2',uri('assets/serif.woff2')).replace('assets/twilight.png',uri('assets/twilight.png'))
    doc=doc.replace('<link rel="stylesheet" href="style.css">','<style>'+style+'</style>')
    doc=doc.replace('assets/crest.svg',uri('assets/crest.svg')).replace('assets/thumbs/C01.webp',uri('assets/thumbs/C01.webp'))
    catalog=embed('assets/catalog.js')
    catalog=re.sub(r'assets/thumbs/[\w]+\.(webp|jpg)',lambda m:uri(m.group()),catalog)
    catalog+="""
for (const it of window.CLOW_CARDS) {
  const [head,b64]=it.thumb.split(',')
  const raw=atob(b64)
  const array=new Uint8Array(raw.length)
  for(let j=0;j<raw.length;j++)array[j]=raw.charCodeAt(j)
  it.thumb=URL.createObjectURL(new Blob([array],{type:head.slice(5,-7)}))
}
"""
    pack=read('assets/models/pack.js').replace('  const base = new URL(".", document.currentScript.src);','')
    pack=pack[:pack.index('  function load(id)')]+'''
  function load(id) {return inflate(document.getElementById('bank-'+id).textContent)}
'''+pack[pack.index('  async function build'):]
    fragments=[]
    for file in sorted((ROOT/'assets/models').glob('*.js')):
        if file.stem=='pack': continue
        data=read(file).strip()
        result=re.fullmatch(r'document\.currentScript\._clow\("([A-Za-z0-9+/=]+)"\);?',data)
        assert result is not None,file
        fragments.append('<script type="application/octet-stream" id="bank-'+file.stem+'">'+result.group(1)+'</script>')
    assert len(fragments)==54
    for name in ['assets/three-license.txt','assets/serif-license.txt']:
        fragments.append('<template data-credits="'+name+'"><pre>'+escape(read(name))+'</pre></template>')
    fragments.extend('<script>\n'+js+'\n</script>' for js in [catalog,pack,embed('app.js')])
    dest=Path(dest)
    dest.parent.mkdir(exist_ok=True,parents=True)
    with dest.open('wb') as stream:
        stream.write(doc.split('</body>')[0].encode('utf-8'))
        for data in fragments:stream.write((data+'\n').encode('utf-8'))
        stream.write(b'</body></html>')
    print(dest,dest.stat().st_size)
if __name__=='__main__':
    build(sys.argv[1] if len(sys.argv)>1 else ROOT/'dist/库洛牌3D图鉴.html')

