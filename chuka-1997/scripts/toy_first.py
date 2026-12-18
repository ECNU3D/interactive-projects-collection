"""Adapt the first episode for the single-entry Toy build without changing the offline game."""
import json
from pathlib import Path
import re


def _once(source: str, old: str, new: str) -> str:
    if source.count(old) != 1:
        raise ValueError(f"Review episode 1 Toy adapter near {old[:72]!r}")
    return source.replace(old, new)


def _between(source: str, start: str, end: str, replacement: str = "") -> str:
    left = source.index(start)
    right = source.index(end, left + len(start))
    return _once(source, source[left:right], replacement)


def patch_first(app: str) -> str:
    """Keep a separate document for the game's CSS, events and audio, with no HTML request."""
    # The iframe inherits the parent page's base URL, even under a nested CDN path.
    # Use a data attribute for the options because about:srcdoc has no query string.
    html = (Path(__file__).resolve().parents[1] / "ep01/index.html").read_text("utf-8")
    html = _once(html, '<html lang="zh-CN">', '<html lang="zh-CN" data-options="@OPTIONS@">')
    html = _between(html, '<link rel="icon"', '<link rel="stylesheet"')
    html = html.replace('src="../assets/', 'src="assets/').replace('href="game.css"', 'href="ep01/game.css"')
    html = html.replace('<script defer src="', '<script defer src="ep01/')
    html = _once(html, '<div id="player" hidden></div>', '')
    template = json.dumps(html, ensure_ascii=False).replace('</script>', r'<\/script>')
    # When a sandbox blocks storage, retain this page's in-memory checkpoint across
    # iframe removal. Only messages from the active child pass the campaign guard.
    app = _once(app, "function first(mode){", "const firstMemory=new Map();\nfunction first(mode){")
    app = _between(app, " show('first',art(1),", "\n}", """ if(firstMemory.has(J.state.slot))q.set('memory',firstMemory.get(J.state.slot));
 show('first',art(1),'<iframe id="first" title="第一集　天才料理少年，阿昴" allow="autoplay; fullscreen"></iframe>','');
 const html=""" + template + """;
 $('#first').srcdoc=html.replace('@OPTIONS@',()=>q.toString().replaceAll('&','&amp;'));""")
    return _once(app, " if(type==='exit')return listPage(1);", """ if(type==='memory'&&typeof event.data.value==='string'){
  firstMemory.set(J.state.slot,event.data.value);return
 }
 if(type==='exit')return listPage(1);""")


def _game(source: str) -> str:
    source = _between(source, "const art=name=>", "const IMG=", """const art=name=>'ep01/art/'+name+'.webp';
const food={rice:'I001',egg:'I002',prawn:'I003',pea:'I006',gold:'F01',sea:'F02',wok:'P01'};
const src=id=>food[id]?'media/'+food[id]+'.webp':art(id);
""")
    source = _once(source, "location.search", "document.documentElement.dataset.options")
    source = _once(source, "JSON.parse(localStorage.getItem(storageKey))",
                   "JSON.parse(query.get('memory')||localStorage.getItem(storageKey))")
    source = _once(source, "try{localStorage.setItem(storageKey,JSON.stringify({state:save,record}))}catch{}",
                   """const value=JSON.stringify({state:save,record});
 try{localStorage.setItem(storageKey,value)}catch{
  window.parent.postMessage({source:'chuka-first',type:'memory',value},'*')
 }""")
    # Keep the existing volume slider, switches, voice replay and dialogue history.
    source = _between(source, "// 点击试听", "function popup(")
    source = _once(source, " const playing=escape(S.label);", "")
    source = _between(source, " <h3>${S.local?", ' <label class="bgmLevel">')
    source = _between(source, " <small>已内置", " </section>`,'sound')",
                      " <small>对白期间自动降低背景音乐音量。</small>\n")
    source = _between(source, "  case 'listen':", "  case 'auto':")
    source = _between(source, "dialog.onchange=", "document.addEventListener('keydown'")
    source = _once(source, "if(!$('#player').hidden)run('closePreview');else if(view!=='title')",
                   "if(view!=='title')")
    return _once(source, "'next','closePreview','start'", "'next','start'")


# One loop for the whole Toy. The standalone album, preview and user file picker
# are not loaded. Reuse the recorded line timing and pause logic from sound.js.
def _sound(source: str) -> str:
    source = source[source.index("(() => {"):]
    source = _once(source, "location.search", "document.documentElement.dataset.options")
    source = _between(source, "let index=0,tracks=", "function duck(on)", """const music=new Audio();
music.loop=true;
score.music(false);
const soundOn=()=>live&&prefs.master&&!document.hidden;
function store(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}}
function envelope(){
 music.muted=!prefs.level;
 music.volume=prefs.level/100*(speaking?.4:1)
}
function syncMusic(){
 if(!soundOn()||!prefs.music){music.pause();return}
 envelope();
 if(!music.src)music.src='music.mp3';
 if(music.paused)music.play().catch(()=>{})
}
""")
    source = _between(source, "function apply(){", "function stop(){", """function apply(){
 score.effects(prefs.effects);
 score.setEnabled(soundOn()&&prefs.effects);
 if(!prefs.master||!prefs.voice)stop();
 syncMusic();store()
}
""")
    source = _once(source, "'voice/'+id+'.mp3?v=2'", "'ep01/voice/'+id+'.mp3'")
    source = _once(source, " if(!prefs.master||name==='music')closePreview();", "")
    source = _once(source, " if(name==='music'&&value)failed=false;", "")
    source = _once(source, "score.setEnabled(false);closePreview();envelope()", "score.setEnabled(false);music.pause()")
    source = source[:source.index("function select(n){")]
    return source + """window.Sound={
 profile,prefs,stop,say,set,pause,
 begin(){if(!live){live=true;apply()}else if(music.paused)syncMusic()},
 scene(v){
  if(scene===v)return;
  scene=v;
  score.scene(v==='market'||v==='kitchen'?v:['tasting','reveal','ending'].includes(v)?'ending':'story')
 },
 play(k){if(soundOn()&&prefs.effects)score.play(k)},
 volume(value){prefs.level=Math.max(0,Math.min(100,value));envelope();store()},
 get speaking(){return speaking}
};
window.addEventListener('pagehide',e=>{if(!e.persisted){music.pause();stop();score.destroy()}});
})();
"""


def build_first(root: Path) -> dict[str, bytes]:
    """Return code and styles. The parent build owns the shared images, music and speech."""
    ep = root / "ep01"
    css = (ep / "game.css").read_text("utf-8")
    css = css.replace("art/cover.png", "art/hall.webp").replace(".png)", ".webp)")
    css = _between(css, ".audioFiles{", ".options small{")
    css = _between(css, "#player{", "#tip{")
    files = {
        "ep01/game.css": css.encode(),
        "ep01/game.js": _game((ep / "game.js").read_text("utf-8")).encode(),
        "ep01/sound.js": _sound((ep / "sound.js").read_text("utf-8")).encode(),
        "ep01/lines.js": (ep / "lines.js").read_bytes(),
        "ep01/audio.js": (ep / "audio.js").read_bytes(),
    }
    for name, data in files.items():
        if re.search(rb'https?://|127\.0\.0\.1|musicFile|Apple Music|type="file"|\.png\b|\.mp4\b', data):
            raise ValueError(f"Unexpected external reference or stale media in {name}")
    return files
