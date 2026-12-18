"""Build only the Bilibili Toy ZIP. Run from tiangong after npm run build.

    python tools/package-toy.py --check
    python tools/package-toy.py --bvid <companion video BV number> --check

Requires Python 3.10+, ffmpeg with libmp3lame and (for --check) project dev dependencies.
No platform credentials, upload, or modifications to dist are involved.
"""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
import hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
from pathlib import Path
import re
import subprocess
import threading
from urllib.parse import urlsplit
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
CACHE = ROOT / '.cache/toy-audio'
BUILD = ROOT / 'build/toy'
ARCHIVE = BUILD / 'tiangong-toy.zip'
SDK = 'https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js'
CAP = 49_700_000  # decimal bytes
ALLOWED = {'.html', '.css', '.js', '.json', '.jpg', '.data', '.mp3'}
MODELS = ('court', 'emperor', 'figures', 'gardens', 'moon-maiden', 'orrery', 'palaces')
TEXTURES = ('clouds', 'jade', 'slabs-n-r', 'slabs-n', 'slabs', 'timber', 'waves')
MUSIC = ('layer_base', 'layer_grand', 'layer_melody', 'scene_doushuaigong',
         'scene_guanghangong', 'scene_pantaoyuan', 'scene_yaochi')
# Prioritize the longer narration, most frequent player lines and first conversation.
FEATURED = {'shuoshu', 'narrator', 'taibai-jinxing', 'wukong-gongcheng', 'wukong-neiyuan'}
# A desktop Toy preview is a phone-sized iframe with a fine pointer and no OS insets.
TOUCH_VIEW = '(pointer: coarse), (max-width: 700px), (max-width: 980px) and (max-height: 500px)'


def replace_one(source: str, old: str, new: str) -> str:
    if source.count(old) != 1:
        raise ValueError(f'Expected exactly one instance of {old!r} in dist')
    return source.replace(old, new)


def insets(css: str) -> str:
    # Native Toy container chrome can extend farther than the device notch.
    return re.sub(r'env\(safe-area-inset-(top|right|bottom|left)\)',
                  r'max(\g<0>,var(--toy-\1,0px))', css)


def entry(bvid: str | None) -> str:
    html = insets((DIST / 'index.html').read_text('utf8'))
    html = html.replace('@media (pointer: coarse) {', '@media ' + TOUCH_VIEW + ' {')
    html = html.replace('@media (pointer: coarse) and (orientation: landscape) and (max-height: 480px)',
                        '@media (max-width: 980px) and (orientation: landscape) and (max-height: 480px)')
    scripts = f'''  <script id="toy-sdk" async src="{SDK}"></script>
  <script defer src="./assets/toy-container.js"></script>
  <script type="module"'''
    html = replace_one(html, '  <script type="module"', scripts)
    # Respect asymmetric insets for native modal dialogs and give the Toy capsule room.
    rules = '@media ' + TOUCH_VIEW + """ {
      :root { --toy-floor-top:96px; --toy-floor-bottom:84px; }
      body #az-tab, body.touch #tg-minimap { top:var(--hud-t); }
      #boot .menu { bottom:max(2dvh,var(--hud-b)); }
      #lens { bottom:var(--hud-b); }
    }
    @media (orientation:landscape) and (max-height:500px) {
      :root { --toy-floor-top:clamp(44px,14dvh,64px); --toy-floor-bottom:clamp(32px,11dvh,48px); }
      #boot .menu { bottom:auto; }
    }
    @media (orientation:portrait) and (max-width:640px) {
      #astrolabe .az-chart { width:min(75vw,29dvh); min-width:204px; margin-bottom:8px; }
      #astrolabe .az-row { margin-top:8px; }
      #astrolabe .az-orb { min-width:40px; min-height:40px; }
    }
      :root {
        --toy-top:max(var(--toy-floor-top,0px),var(--sdk-top,0px));
        --toy-bottom:max(var(--toy-floor-bottom,0px),var(--sdk-bottom,0px));
        --toy-left:var(--sdk-left,0px); --toy-right:var(--sdk-right,0px);
      }
      #astrolabe { top:var(--hud-t); right:var(--hud-r); bottom:var(--hud-b); left:var(--hud-l);
        max-height:calc(100dvh - var(--hud-t) - var(--hud-b)); }
      #tg-compass { top:max(18px,var(--hud-t)); }
      #tg-minimap { top:max(18px,var(--hud-t)); right:max(18px,var(--hud-r)); }
      #tg-region { top:calc(var(--hud-t) + 32px); }
    """
    if bvid:
        settings = '<button id="boot-settings">设置</button>'
        film = f'<button type="button" id="toy-film" data-bvid="{bvid}">观看视频</button>'
        html = replace_one(html, settings, f'<div class="toy-links">{settings}{film}</div>')
        rules += """
      .toy-links { display:flex; align-items:baseline; }
      #boot #toy-film, #tg-settings #toy-film-settings { padding:0 10px; margin:0;
        border:0; background:none; cursor:pointer; box-shadow:none;
        color:#ffe2a8; font:14px/44px "Songti SC",STSong,serif; letter-spacing:.12em;
        text-decoration:underline; text-underline-offset:4px; }
      #tg-settings #toy-film-settings { float:right; margin-top:-10px; }
      #toy-video-help { padding:18px; color:#efe5d4; border:1px solid #a5814e;
        background:#141c24; max-width:85vw; border-radius:10px; text-align:center; }
      #toy-video-help::backdrop { background:#080d15ba; }
      #toy-video-help strong { display:block; user-select:all; -webkit-user-select:all;
        font:20px/2 monospace; color:#ffe2a8; }
      #toy-video-help button { color:#ffe2a8; border:0; padding:12px 20px;
        background:none; cursor:pointer; }
      @media (max-height:480px) { #boot #boot-settings { padding-inline:12px; } }
        """
    # Toy hosting serves index.html for secondary page requests. Deliver attribution
    # in the entry document so that it also works offline and inside a sandboxed frame.
    credit = (ROOT / 'tools/toy-credits.html').read_text(encoding='utf8')
    styles = credit.split('<style>', 1)[1].split('</style>', 1)[0]
    body = credit[credit.index('<main id="toy-attribution">'):credit.index('</main>') + 7]
    html = replace_one(html, '</body>', '<template id="toy-license">' + body + '</template></body>')
    return replace_one(html, '</style>', rules + styles + '</style>')


# The public Toy edition keeps the exploration and puzzle story, but leaves out
# the graphic punishment passages, adjacent banter and insults. The source game,
# including its verbatim quotations and corresponding voices, is unchanged.
OMIT = {
    *(f'lore_zhanyaotai_{i:02}' for i in range(1, 7)),
    'w_lj_06', 'w_lj_07', 'junfa_01', 'junfa_02',
    'w_jl_02', 'w_jl_03', 'qingzui_03',
    'w_cm_xixue_01', 'w_cm_bima_01', 'w_jc_pinji_06',
}
# This line continues with the cauldron story after a pause in the original recording.
TRIM_MS = {'lore_doushuaigong_05': 3302}


def abridge_text(data: str) -> str:
    for line in sorted(OMIT):
        # Match a single compiled dialogue entry with an optional voice_settings object.
        pattern = r'\{id:"' + re.escape(line) + r'",(?:[^{}]|\{[^{}]*\})*\}'
        matches = re.findall(pattern, data)
        # Juanlian and Juling share two cue IDs, but use different voice banks.
        if line in ('w_jl_02', 'w_jl_03'):
            matches = [m for m in matches if '天王要斩你' in m or '脓包' in m]
        if len(matches) != 1 or 'text:' not in matches[0]:
            raise ValueError('Review Toy dialogue cut: ' + line)
        item = matches[0]
        data = replace_one(data, item + ',' if item + ',' in data else ',' + item, '')
    data = replace_one(data, '骂人解闷', '随口打趣')
    data = replace_one(data, '见考据栏白名单', '《西游记》')
    # The recordings already contain the pauses and acting directions. Remove
    # production cues from the text shared by subtitles and the quotation panel.
    def clean_dialogue(match: re.Match) -> str:
        text = re.sub(r'<#[\d.]+#>', '', match.group(2))
        text = re.sub(r'\((chuckle|clear-throat|gasps|laughs|breath|sighs)\)', '……', text)
        return match.group(1) + text + '"'

    data = re.sub(r'(\{id:"\w+",[^{}]{0,240}?text:")([^"]*)"', clean_dialogue, data)
    # A narrator's lead-in followed by a quotation is a retelling as a whole.
    data = re.sub(r'(\{id:"lore_\w+",speaker:"npc",text:"[^"]*：[^"]*"),quote:!0',
                  r'\1', data)
    if any(s in data for s in ('脓包', '下贱之役', '骂人解闷', '见考据栏白名单')):
        raise ValueError('Review the public Toy dialogue and annotations')
    data = replace_one(data, '再日后，斩妖台上砍你不死，老君把你收进', '老君把你收进')
    return replace_one(data,
        '「押去斩妖台下，绑在降妖柱上，刀砍斧剁，枪刺剑刳，莫想伤及其身。」此刻它还空着。没有 NPC，没有音乐，没有台词。',
        '原著第七回，悟空凭一身神通安然脱险。眼下蟠桃会还没开，台上只有风声。')


def abridge_recording(index: Path, cues: dict) -> tuple[bytes, dict]:
    """Physically cut the same lines from the voice bank and recompute its cue sheet."""
    # 24 kHz, mono, s16le. Retain the original voices and a 200 ms inter-cue gap.
    pcm = subprocess.check_output(['ffmpeg', '-nostdin', '-v', 'error', '-i',
        str(index.with_suffix('.webm')), '-ar', '24000', '-ac', '1', '-f', 's16le', '-'])
    out = bytearray()
    new = {}
    for key, (start, length) in sorted(cues.items(), key=lambda pair: pair[1][0]):
        if key in OMIT and not (index.stem == 'wukong-gongcheng' and key in ('w_jl_02', 'w_jl_03')):
            continue
        offset = TRIM_MS.get(key, 0)
        if offset >= length:
            raise ValueError(f'Review cue cut: {index}/{key}')
        new[key] = [len(out) // 48, length - offset]
        out.extend(pcm[(start+offset)*48:(start+length)*48])
        out.extend(bytes(200*48))
    return bytes(out), new


def encode(src: Path, audio: bytes | None = None) -> tuple[str, bytes]:
    music = src.parent.name == 'bgm'
    rate = 112 if music else 48 if src.stem in FEATURED else 40
    args = ['-ar', '44100' if music else '24000', '-ac', '2' if music else '1',
            '-c:a', 'libmp3lame', '-compression_level', '0', '-b:a', f'{rate}k']
    key = hashlib.sha256((audio if audio is not None else src.read_bytes()) + ' '.join(args).encode()).hexdigest()
    cached = CACHE / (key + '.mp3')
    if not cached.exists():
        temp = cached.with_suffix('.tmp.mp3')
        source = ['-f', 's16le', '-ar', '24000', '-ac', '1', '-i', '-'] if audio else ['-i', str(src)]
        subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', *source,
                        '-map_metadata', '-1', *args, str(temp)], check=True, input=audio)
        temp.replace(cached)
    return src.relative_to(DIST).with_suffix('.mp3').as_posix(), cached.read_bytes()


def package(bvid: str | None):
    if bvid is not None and not re.fullmatch(r'BV[A-Za-z0-9]{10}', bvid):
        raise ValueError('Use --bvid with a published BV number, or omit the option.')
    BUILD.mkdir(exist_ok=True, parents=True)
    CACHE.mkdir(exist_ok=True, parents=True)
    html = entry(bvid)
    files = {'index.html': html.encode(),
             'assets/toy-container.js': (ROOT / 'tools/toy-container.js').read_bytes()}

    # Only the two Vite assets referenced by the production document are eligible.
    for ext in ('js', 'css'):
        paths = re.findall(r'"\./(assets/index-[a-zA-Z0-9_-]+\.' + ext + ')"', html)
        if len(paths) != 1:
            raise ValueError(f'Unexpected Vite {ext} entry points: {paths}')
        path = paths[0]
        data = (DIST / path).read_text('utf8')
        if ext == 'js':
            data = abridge_text(data)
            data = replace_one(data, '"./credits.html"', '"#toy-credits"')
            data = replace_one(data, '.glb`', '.gltf.data`')
            touch = 'navigator.maxTouchPoints>0&&!matchMedia("(pointer: fine)").matches'
            data = replace_one(data, touch, f'({touch}||matchMedia("{TOUCH_VIEW}").matches)')
            data = data.replace('@media (pointer: coarse) {', '@media ' + TOUCH_VIEW + ' {')
            if data.count('.webm`') != 3:
                raise ValueError('Voice or music URL pattern changed, review Toy packaging')
            data = data.replace('.webm`', '.mp3`')
        else:
            data = insets(data)
        files[path] = data.encode()

    # The binary glTF payloads and JPG textures are copied byte-for-byte.
    for model in MODELS:
        data = (DIST / f'models/{model}.glb').read_bytes()
        if not data.startswith(b'glTF'):
            raise ValueError(f'Invalid GLB: {model}')
        files[f'models/{model}.gltf.data'] = data
    for texture in TEXTURES:
        path = f'textures/{texture}.jpg'
        files[path] = (DIST / path).read_bytes()

    voice = DIST / 'audio/voice'
    indexes = sorted(voice.glob('*.json'))
    lines = 0
    for index in indexes:
        if not re.fullmatch('[a-z0-9-]+', index.stem):
            raise ValueError(f'Unexpected voice pack: {index}')
        data = index.read_bytes()
        cues = json.loads(data)
        if not cues or not all(len(pair) == 2 and pair[0] >= 0 and pair[1] > 0 for pair in cues.values()):
            raise ValueError(f'Invalid cue sheet: {index}')
        if set(cues).intersection(OMIT | TRIM_MS.keys()):
            audio, cues = abridge_recording(index, cues)
            path, bank = encode(index.with_suffix('.webm'), audio)
            files[path] = bank
            data = json.dumps(cues, separators=(',', ':')).encode('utf8')
        lines += len(cues)
        files[index.relative_to(DIST).as_posix()] = data
    tracks = [DIST / f'audio/bgm/{name}.webm' for name in MUSIC]
    tracks += [index.with_suffix('.webm') for index in indexes]
    if len(indexes) != 61 or set(tracks) != set((DIST / 'audio').rglob('*.webm')):
        raise ValueError('Mismatched audio inventory, check dist and update the allowlist')
    with ThreadPoolExecutor(max_workers=5) as pool:
        unchanged = [t for t in tracks if t.relative_to(DIST).with_suffix('.mp3').as_posix() not in files]
        files.update(pool.map(encode, unchanged))

    candidate = ARCHIVE.with_suffix('.tmp.zip')
    with zipfile.ZipFile(candidate, 'w') as zf:
        for name, data in sorted(files.items()):
            if Path(name).suffix not in ALLOWED or not data:
                raise ValueError(f'Unknown or empty file: {name}')
            zf.writestr(zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0)), data,
                        compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    size = candidate.stat().st_size
    if size > CAP:
        raise ValueError(f'Toy ZIP is too large ({size:,} bytes, limit {CAP:,})')
    with zipfile.ZipFile(candidate) as zf:
        if zf.testzip() or set(zf.namelist()) != files.keys():
            raise ValueError('ZIP verification failed')
    candidate.replace(ARCHIVE)
    print(f'{ARCHIVE}  {size:,} bytes  {len(files)} files  video={bvid or "none"}')
    print(f'{len(MODELS)} models, {len(TEXTURES)} textures, {len(MUSIC)} music tracks, '
          f'{len(indexes)} voice banks, {lines} cues')
    print('SHA-256', hashlib.sha256(ARCHIVE.read_bytes()).hexdigest(), flush=True)


@contextmanager
def serve_archive():
    # Test the finished ZIP under a nested URL. No access to dist or the source tree.
    with zipfile.ZipFile(ARCHIVE) as zf:
        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                path = urlsplit(self.path).path
                name = path.removeprefix('/toy/game/')
                if name == path or name not in zf.namelist():
                    self.send_error(404)
                    return
                data = zf.read(name)
                self.send_response(200)
                self.send_header('Content-Type', mimetypes.guess_type(name)[0] or 'application/octet-stream')
                self.send_header('Content-Length', str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def log_message(self, *args):
                pass

        with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as http:
            threading.Thread(target=http.serve_forever, daemon=True).start()
            try:
                yield f'http://127.0.0.1:{http.server_port}/toy/game/index.html', zf.namelist()
            finally:
                http.shutdown()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--bvid', help='Optional companion video BV number')
    parser.add_argument('--check', action='store_true', help='Test the completed local ZIP in Chromium')
    args = parser.parse_args()
    package(args.bvid)
    if args.check:
        with serve_archive() as (url, names):
            subprocess.run(['node', '--import', 'tsx', 'tools/toy-check.ts', url,
                            args.bvid or '', json.dumps(names)], cwd=ROOT, check=True)
