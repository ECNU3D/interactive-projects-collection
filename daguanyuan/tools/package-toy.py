"""Build Bilibili's static Toy ZIP from the published garden assets (Python, Pillow, ffmpeg, esbuild)."""
import argparse
import concurrent.futures
import json
from pathlib import Path
import re
import shutil
import subprocess
import zipfile
import zlib
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / 'build/toy'
SITE = BUILD / 'site'
GARDEN = ROOT / 'assets/garden'
CAP = 49_700_000

def soundtrack(src):
    dst = SITE/'audio'/src.name
    if dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime:
        return
    music = src.stem.startswith('bgm_')
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(src),'-map_metadata','-1','-ac',
                    '2' if music else '1','-ar','32000' if music else '24000','-b:a',
                    '56k' if music else '32k',str(dst)],check=True)

def package(bvid):
    if not re.fullmatch(r'BV[A-Za-z0-9]{10}',bvid):
        raise ValueError('Expected the BV number of the companion film.')
    target = SITE/'assets/garden'
    for d in (target/'textures',SITE/'audio',SITE/'css',SITE/'js',SITE/'licenses'):
        d.mkdir(parents=True,exist_ok=True)
    # Only explicitly listed runtime files are archived; build inputs never enter the package.
    files = []
    for src in (ROOT/'lib').glob('*LICENSE*'):
        dst=SITE/'licenses'/(src.stem+'.md')
        shutil.copyfile(src,dst)
        files.append(dst)
    html=(ROOT/'index.html').read_text('utf8').replace('<html lang="zh-CN">','<html lang="zh-CN" data-model-extension=".gltf.data">')
    html=re.sub(r'<script type="importmap">.*?</script>',
                '<script defer src="https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js"></script>',html,flags=re.S)
    html=html.replace('<p class="hint-line">',f'<a id="tour-film" data-bvid="{bvid}" href="https://www.bilibili.com/video/{bvid}/">观看五分钟游园影片</a>\\n    <p class="hint-line">'.replace('\\n','\n'))
    html=html.replace('<script type="module" src="js/main.js"></script>',
                      '<script defer src="js/toy-container.js"></script>\n<script type="module" src="js/main.js"></script>')
    (SITE/'index.html').write_text(html,'utf8')
    shutil.copyfile(ROOT/'css/style.css',SITE/'css/style.css')
    shutil.copyfile(ROOT/'js/toy-container.js',SITE/'js/toy-container.js')
    npx=shutil.which('npx.cmd') or shutil.which('npx')
    subprocess.run([npx,'--yes','--package=esbuild@0.25.12','esbuild','js/main.js','--bundle',
                    '--format=esm','--target=es2020','--minify','--alias:three=./lib/three.module.js',
                    '--outfile='+str(SITE/'js/main.js')],cwd=ROOT,check=True)
    files.extend(SITE/name for name in ['index.html','css/style.css','js/main.js','js/toy-container.js'])
    for src in sorted((GARDEN/'textures').iterdir()):
        if src.suffix not in ('.png','.jpg'):
            continue
        dst=target/'textures'/src.name
        with Image.open(src) as im:
            size=1536 if src.stem.startswith('cast-portrait-') or src.stem in ('sky','plaque') else 512
            im.thumbnail((size,size),Image.Resampling.LANCZOS)
            if src.suffix=='.png':
                im.convert('RGBA').quantize(colors=256,method=Image.Quantize.FASTOCTREE).save(dst,optimize=True)
            else:
                im.convert('RGB').save(dst,quality=80,optimize=True)
        files.append(dst)
    shutil.copyfile(GARDEN/'cover.jpg',target/'cover.jpg')
    shutil.copyfile(ROOT/'audio/narrations.json',SITE/'audio/narrations.json')
    files.extend([target/'cover.jpg',SITE/'audio/narrations.json'])
    sounds=list((ROOT/'audio').glob('*.mp3'))
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        list(pool.map(soundtrack,sounds))
    files.extend(SITE/'audio'/src.name for src in sounds)
    # Keep all views, props and people. Upgrade nearby geometry in order of visual impact.
    world=json.loads((GARDEN/'world.json').read_text('utf8'))
    alternatives={}
    required=[]
    for src in sorted(GARDEN.glob('*.glb')):
        name=src.stem
        if name.startswith('court-') and not name.endswith('-far'):
            alternatives[name]=name+'-far'
        elif name.endswith('-near'):
            alternatives[name]=name.removesuffix('-near')+'-far'
        else: required.append(name)
    important=['court-1-4','court-0-4','court-3-4','court-2-6','court-1-5','court-2-5','liu-near',
               'zhu-near','court-0-6','court-0-7','court-2-8','hai-near','mei-near','tao-near']
    priority=important+[k for k in alternatives if k not in important]
    def cost(src):
        return len(zlib.compress(src.read_bytes(),9))+160
    room=CAP-300_000-sum(cost(f) for f in files)-sum(cost(GARDEN/(name+'.glb')) for name in required)
    for name in priority:
        size=cost(GARDEN/(name+'.glb'))
        if size<=room:
            required.append(name)
            del alternatives[name]
            room-=size
    for name in required:
        src=GARDEN/(name+'.glb')
        dst=target/(name+'.gltf.data')
        shutil.copyfile(src,dst)
        files.append(dst)
    world['modelAliases']=alternatives
    manifest=target/'world.json'
    manifest.write_text(json.dumps(world,ensure_ascii=False,separators=(',',':')),'utf8')
    files.append(manifest)
    archive=BUILD/'daguanyuan-toy.zip'
    with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as zipped:
        for file in sorted(set(files)):
            zipped.write(file,file.relative_to(SITE).as_posix())
    with zipfile.ZipFile(archive) as zipped:
        assert zipped.testzip() is None and 'index.html' in zipped.namelist()
    if archive.stat().st_size>50_000_000:
        raise ValueError(f'Package exceeds 50 MB: {archive.stat().st_size}')
    print(archive,archive.stat().st_size,len(files),'files;',len(alternatives),'shared distant models')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--bvid',required=True)
    package(parser.parse_args().bvid)
