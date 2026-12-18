"""Build a standalone Toy ZIP. Run python tools/package-toy.py from qingming_picture.

Uses Python 3.10+ and a local esbuild (npm install --prefix .cache esbuild@0.28.1).
For --check, use installed Chrome and Node.js plus npm install --prefix .cache playwright-core esbuild@0.28.1.
Only the entries explicitly assembled below are written to the distribution.
"""
import argparse
import base64
import hashlib
from io import BytesIO
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import threading
import zipfile

ROOT = Path(__file__).resolve().parents[1]
RELEASE = ROOT / 'test-results' / 'release'
ARCHIVE = RELEASE / 'qingming-toy-regatta.zip'
SDK = 'https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js'
CAP = 49_700_000
MODELS = ('architecture', 'boats', 'botany', 'people', 'shops')
TEXTURES = (
    'architecture.png', 'botany.webp', 'ripples-n.jpg', 'river-dawn.webp', 'scroll_full.jpg', 'sky.jpg',
    *(name + '_' + layer + '.webp'
      for name in ('brown_planks_03', 'sparse_grass', 'stone_floor', 'stony_dirt_path')
      for layer in ('Diffuse', 'nor_gl')),
)
VOICES = ('welcome', 'caoyun', 'chengmen', 'feihong', 'jiaodian', 'shuiwu', 'sunyang', 'taicheng',
          'xianqing', 'xinjiu', 'xumu', 'yinzi', 'zhengdao', 'zhima')
LICENSES = ('lib/THREE-LICENSE', 'lib/MESHOPT-LICENSE.md', 'assets/MaShanZheng-OFL.txt')
ALLOWED = {'.html', '.js', '.css', '.json', '.webp', '.png', '.jpg', '.data', '.mp3'}


def asset(name):
    path = (ROOT / name).resolve(strict=True)
    if not path.is_relative_to(ROOT):
        raise ValueError('Unexpected input ' + name)
    data = path.read_bytes()
    if not data or data.startswith(b'version https://git-lfs.github.com'):
        raise ValueError('Missing asset ' + name)
    return data


def embed(name, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode(asset(name)).decode('ascii')


def once(text, old, new):
    if text.count(old) != 1:
        raise ValueError('Review changed source fragment ' + old)
    return text.replace(old, new)


def bundle():
    exe = 'esbuild.cmd' if os.name == 'nt' else 'esbuild'
    locations = (ROOT / '.cache', ROOT, ROOT.parent / 'tiangong')
    tool = next((p for d in locations if (p := d / 'node_modules/.bin' / exe).is_file()), shutil.which(exe))
    if not tool:
        raise RuntimeError('Install esbuild with npm install --prefix .cache esbuild@0.28.1')
    args = [str(tool), 'js/main.js', '--bundle', '--format=iife', '--target=es2020', '--charset=utf8',
            '--minify', '--legal-comments=inline', '--alias:three=./lib/three.module.js',
            '--define:import.meta.url=toyURL']
    code = subprocess.check_output(args, cwd=ROOT).decode('utf8')
    code = once(code, '".glb"', '".gltf.data"')
    # A sandboxed iframe may forbid pointer lock. Dragging the canvas still turns the camera.
    code = once(code, 'this.dom.requestPointerLock', 'window.top===window&&this.dom.requestPointerLock')
    code = once(code, '按住鼠标拖动环顾，点击画面锁定鼠标，Esc 释放', '按住鼠标左键拖动画面，转动视角')
    return ('const toyURL=document.currentScript.src;\n' + code).encode()


def package():
    html = asset('index.html').decode()
    html = html.replace('assets/emblem.svg', embed('assets/emblem.svg', 'image/svg+xml'))
    html = once(html, '<link rel="preload" href="assets/brush.woff2" as="font" type="font/woff2" crossorigin>', '')
    html = once(html, '<script type="importmap">{"imports":{"three":"./lib/three.module.js"}}</script>',
                f'<script id="toy-sdk" async src="{SDK}"></script>')
    html = once(html, '<script type="module" src="js/main.js"></script>',
                '<script defer src="js/toy-container.js"></script>\n<script defer src="js/main.js"></script>')
    if len(html.encode()) > 1_000_000:
        raise ValueError('Toy index.html exceeds 1 MB')
    def stylesheet(name):
        css = asset('css/' + name + '.css').decode()
        for font in ('brush','regatta'):
            path = 'assets/' + font + '.woff2'
            if '../' + path in css:
                css = css.replace('../' + path, embed(path,'font/woff2'))
        return re.sub(r'env\(safe-area-inset-(top|bottom|left|right)\)',r'max(\g<0>,var(--toy-\1,0px))',css).encode()
    files = {
        'index.html': html.encode(),
        **{'css/' + name + '.css': stylesheet(name) for name in
           ('style','journal','marketPuzzles','story','wardrobe','lanternRun','play','regatta')},
        'js/main.js': bundle(), 'js/toy-container.js': asset('tools/toy-container.js'),
        'licenses.json': json.dumps({k: asset(k).decode() for k in LICENSES},ensure_ascii=False).encode(),
        'audio/narrations.json': asset('audio/narrations.json'),
    }
    files['css/journal.css'] += b'\n' + asset('tools/toy.css')
    if set(json.loads(files['audio/narrations.json'])) != set(VOICES):
        raise ValueError('Review narration list')
    for model in MODELS:
        data = asset('assets/' + model + '.glb')
        if data[:4] != b'glTF' or int.from_bytes(data[8:12],'little') != len(data):
            raise ValueError('Invalid model ' + model)
        files['assets/' + model + '.gltf.data'] = data
    for name in TEXTURES:
        files['assets/' + name] = asset('assets/' + name)
    for name in (*VOICES, 'bgm'):
        files['audio/' + name + '.mp3'] = asset('audio/' + name + '.mp3')
    RELEASE.mkdir(parents=True,exist_ok=True)
    candidate = ARCHIVE.with_suffix('.tmp.zip')
    with zipfile.ZipFile(candidate,'w') as archive:
        for name, data in sorted(files.items()):
            if Path(name).suffix not in ALLOWED or not re.fullmatch(r'[\w./-]+',name,re.ASCII):
                raise ValueError('Unexpected runtime file ' + name)
            if Path(name).suffix in {'.html','.js','.json','.css'} and re.search(
                    rb'(?i)-----BEGIN .*PRIVATE KEY|api[_-]?key\s*[:=]|Bearer [A-Za-z0-9_-]{16,}|[a-z]:\\Users\\|localhost:|127\.0\.0\.1:',data):
                raise ValueError('Unexpected private data or local dependency in ' + name)
            info = zipfile.ZipInfo(name, date_time=(2026,1,1,0,0,0))
            archive.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    size = candidate.stat().st_size
    if size > CAP:
        raise ValueError(f'Package too large, {size:,} bytes')
    with zipfile.ZipFile(candidate) as archive:
        if archive.testzip() or set(archive.namelist()) != files.keys():
            raise ValueError('ZIP verification failed')
    candidate.replace(ARCHIVE)
    print(ARCHIVE, f'{size:,} bytes, {len(files)} files, {sum(map(len,files.values())):,} bytes uncompressed')
    print('SHA256',hashlib.sha256(ARCHIVE.read_bytes()).hexdigest(), flush=True)


def check():
    """Use an isolated, extracted release in a subdirectory on a temporary local port."""
    class Static(SimpleHTTPRequestHandler):
        def end_headers(self):
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('X-Content-Type-Options','nosniff')
            super().end_headers()

        def log_message(self, *args):
            pass

    with tempfile.TemporaryDirectory() as tmp, zipfile.ZipFile(BytesIO(ARCHIVE.read_bytes())) as zf:
        zf.extractall(Path(tmp)/'toy/release')
        handler = partial(Static,directory=tmp)
        with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, ThreadingHTTPServer(('127.0.0.1',0),handler) as host:
            for site in (server,host):
                threading.Thread(target=site.serve_forever,daemon=True).start()
            try:
                nested = f'http://127.0.0.1:{server.server_port}/toy/release/'
                outer = f'http://127.0.0.1:{host.server_port}/'
                for mode,permissions in [('normal','allow-scripts allow-same-origin'),('opaque','allow-scripts')]:
                    (Path(tmp)/(mode+'.html')).write_text(
                        '<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style>'
                        f'<iframe style="border:0;width:100vw;height:100vh" sandbox="{permissions}" src="{nested}index.html"></iframe>',
                        encoding='utf8')
                env = os.environ.copy()
                env['NODE_PATH'] = os.pathsep.join([str(ROOT/'.cache/node_modules'),env.get('NODE_PATH','')])
                subprocess.run(['node','tools/check-toy.cjs',nested,outer,SDK,json.dumps(zf.namelist())],
                               cwd=ROOT,env=env,check=True)
            finally:
                server.shutdown()
                host.shutdown()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true',help='Run an offline Playwright smoke test with Chrome')
    args = parser.parse_args()
    package()
    if args.check:
        check()
