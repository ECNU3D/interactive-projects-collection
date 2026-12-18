"""Build the Bilibili Toy release from the full campaign. Does not edit the offline game."""
from pathlib import Path
from hashlib import sha256
import re
import json
import zipfile
from toy_films import build_films
from toy_book import patch_book
from toy_first import build_first, patch_first, _once, _between
from toy_media import build_media

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "toy"
SDK = "https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js"
LIMIT = 49_700_000
TITLE = "中华一番"


def main_game(source):
    s = patch_first(source)
    s = _once(s, '<h1>小当家</h1>', '<h1>一番</h1>')
    s = _once(s, '<span class="seal">一番</span>', '<span class="seal">同人</span>')
    s = _once(s, '全 五 十 二 集 <b>◆</b> 互 动 剧 场', '全 52 集 <b>◆</b> AI 辅助制作')
    s = _between(s, ' <div class="row links">${btn(\'export\'', "function pause(){",
                 """ <p class="muted">${J.volatile?'当前环境不支持本地存档，进度仅在这次打开期间保留。':'进度保存在当前设备。更换设备、清理本地数据或切换打开方式可能无法继续。'}</p>`)
}
""")
    s = _between(s, " case 'export':{", " case 'about':")
    s = _between(s, " case 'about':", "\n", """ case 'promo':{
  const unavailable=()=>toast('可在 B 站搜索 BV1qkCRz5EsE 观看。');
  if(!window.toy?.navigate)return unavailable();
  return window.toy.navigate({type:'video',id:'BV1qkCRz5EsE'}).catch(unavailable)
 }
 case 'about':return dialog('制作信息',`<p>《中华小当家》非官方同人游戏。以 1997 年版动画的五十二集为蓝本，剧情对白和分支为本作改写。原作权利归相应权利人所有。</p><p>画面及配音使用 AI 辅助制作。部分过场使用即梦生成，配音由本地 Qwen3-TTS 合成。背景音乐为本项目宣传曲《一碗山光》。</p><p class="muted">游戏实录　BV1qkCRz5EsE</p><div class="row">${btn('promo','观看游戏实录','main')}${btn('settings','返回设置')}</div>`)""")
    s = _between(s, "modal.addEventListener('change',", "\n")
    s = _once(s, "当前浏览器无法持久保存，请在存档中导出进度。", "当前环境不支持本地存档，进度仅在这次打开期间保留。")
    return s.replace("动画原声音乐", "背景音乐").replace(",archiveItem=null", "")


def contest(source):
    # No free-form fields or clipboard API, retain compatibility with offline DW1 challenges.
    s = _between(source, "function share(code){", "function lineup(", """function share(code){
 dialog('向好友下战书',`<p>好友在「斗味大会 → 好友战书」选择下方战书码的 16 位，就能挑战你的三局成绩。</p>
 <div class="cup-code" aria-label="战书码"></div>
 <p class="muted">战书只包含赛程和分数。</p>${btn('close','知道了','main wide')}`);
 $('.cup-code').textContent=code
}
function codePicker(){
 const chars='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
 return Array.from({length:16},(_,i)=>`<select aria-label="战书码第${i+1}位">
 <option value="" disabled selected>·</option>${[...(i?chars:chars.slice(0,8))].map(c=>'<option>'+c+'</option>').join('')}</select>`).join('')
}
function challenge(){
 const fields=[...document.querySelectorAll('#cup-code-in select')];
 const blank=fields.find(x=>!x.value);
 const match=!blank&&C.decode('DW1'+fields.map(x=>x.value).join(''),today());
 if(match)return start(match);
 (blank||fields[0]).focus();
 const hint=$('.cup-letter p');hint.className='cup-invalid';hint.textContent=blank?'请选满 16 位，跳过 DW1 和短横线。':'战书码有误，请核对 16 位数字和字母。'
}
""")
    s = _between(s, '<input id="cup-code-in"', '</section>', '<div class="toy-code" id="cup-code-in">${codePicker()}</div>')
    s = _once(s, "输入朋友的战书码，挑战同样的三道菜。", "从左到右选 16 位，跳过 DW1 和短横线。")
    s = _between(s, " $('#cup-code-in')?.addEventListener", "\n}")
    s = _once(s, " case 'copy':return copy();", "")
    return s.replace("复制", "查看").replace("输入这串码", "选出这串码").replace("kitchen.png","kitchen.webp")


def adapt(path):
    s = path.read_text("utf-8")
    if path.name == "index.html":
        s = _once(s, "</head>", f"""<link rel="stylesheet" href="toy-container.css">
<script id="toy-sdk" async src="{SDK}"></script>
<script defer src="toy-container.js"></script>
</head>""")
    elif path.name == "book.js":
        s = patch_book(s)
    elif path.name == "app.js":
        s = main_game(s)
    elif path.name == "audio.js":
        s = _between(s, "const bgms=", "\n")
        s = _once(s, "function tune(name){", "function tune(name){\n name=name?'toy':'';")
        s = _once(s, "'../ep01/bgm/'+bgms[name]+'.mp3'", "'music.mp3'")
    elif path.name == "stage.js":
        s = s.replace("+'.png'", "+'.webp'")
    elif path.name == "tournament.js":
        s = contest(s)
    elif path.suffix == ".css":
        # The Toy shell handles all four insets once, including on rotation.
        s = re.sub(r'env\(safe-area-inset-(?:left|right|top|bottom)(?:,\s*0px)?\)', '0px', s)
        s = re.sub(r'(?<![\w.])(\d*\.?\d+)(?:d|s|l)?vh\b', r'calc(var(--toy-vh,1vh) * \1)', s)
    # The character's nickname is used as a lookup key throughout the story.
    s = s.replace("中华小当家", TITLE)
    return s.replace("../ep01/", "ep01/").replace("../assets/", "assets/").replace("cover.png", "cover.webp").encode()


def cooking_edition(files):
    """Keep story, labelled assets, voice and game feedback in sync."""
    lines = json.loads((OUT/"dialogue.json").read_text("utf-8"))
    cast = json.loads((ROOT/"season/voice/manifest.json").read_text("utf-8"))["items"]
    originals = {line["id"]:line["text"] for line in cast}
    scripts = {name:files[name].decode() for name in ("arc-a.js", "arc-b.js", "arc-c.js")}
    for code, text in lines.items():
        old = originals[code]
        matches = [name for name, script in scripts.items() if old in script]
        if len(matches) != 1:
            raise ValueError(f"Review line {code}")
        name = matches[0]
        scripts[name] = _once(scripts[name], old, text.replace("阿丘", "阿Ｑ"))
        path = f"voice/{code}.mp3"
        files[path] = (OUT/path).read_bytes()
    for name,old,new in (
        ("arc-a.js", "'I032','石头'", "'I032','食用碱粉'"),
        ("arc-b.js", "拼回完整的大陆图", "拼回完整的四味拼盘"),
        ("arc-c.js", "药膳宴胜出！阿飞却受药物控制。", "药膳宴胜出！再为阿飞做一碗汤。"),
    ):
        scripts[name] = _once(scripts[name], old, new)
    for name, script in scripts.items():
        files[name] = script.encode()
    for dest,src in (("assets/logo.png","icon.png"),("media/I032.webp","packet.webp"),
                     ("films/19.mp4","platter.mp4"),("films/19.jpg","platter.jpg")):
        files[dest] = (OUT/src).read_bytes()
    files["ep01/game.css"] += b"\n#brand img{width:clamp(42px,9vh,80px);height:auto}\n"
    # The upload UI can select both the 4:3 cover and the icon from this ZIP.
    files["assets/cover.jpg"] = (OUT/"cover.jpg").read_bytes()
    return len(lines)


def build():
    OUT.mkdir(exist_ok=True)
    season = ROOT/"season"
    files = {"index.html": adapt(season/"index.html")}
    for name in re.findall(rb'(?:src|href)="([^"]+\.(?:js|css))"', files["index.html"]):
        path = name.decode()
        if path.startswith(("https:", "ep01/")):
            continue
        files[path] = (ROOT/"scripts"/path).read_bytes() if path.startswith("toy-") else adapt(season/path)
    for path in ("assets/title.woff2","ep01/art/brush.woff2","assets/OFL.txt","ep01/art/OFL.txt"):
        files[path] = (ROOT/path).read_bytes()
    files.update(build_first(ROOT))
    files.update(build_media(ROOT))
    files.update(build_films(ROOT))
    revised = cooking_edition(files)

    if len(files["index.html"]) > 1_000_000:
        raise ValueError("Entry exceeds platform limit")
    for name,data in files.items():
        if not data or not re.fullmatch(r"[\w/-]+\.(?:html|js|css|png|webp|jpg|mp3|mp4|woff2|txt)",name,re.ASCII):
            raise ValueError(name)
        if name.endswith((".js",".html",".css")):
            if re.search(r'中[华華]小[当當]家|<h1>小当家</h1>', data.decode()):
                raise ValueError(f"Outdated Toy title in {name}")
            match = re.search(r'https?://|type="file"|navigator.clipboard|\.{2}/ep01|bgm/|cover.png|127\.0\.0\.1',data.decode().replace(SDK,""))
            if match:
                raise ValueError((name,match.group()))
    for path in re.findall(rb'(?:src|href)="([^"]+)"',files["index.html"]):
        if path.decode()!=SDK and path.decode() not in files:
            raise ValueError(path)
    archive = OUT/"chuka-toy.zip"
    tmp = archive.with_suffix(".tmp")
    with zipfile.ZipFile(tmp, "w") as out:
        for name,data in files.items():
            out.writestr(zipfile.ZipInfo(name, date_time=(2026,1,1,0,0,0)), data,
                         compress_type=zipfile.ZIP_DEFLATED,compresslevel=7)
    with zipfile.ZipFile(tmp) as z:
        if z.testzip() or len(set(p.lower() for p in z.namelist())) != len(files):
            raise ValueError("Invalid archive")
    summary = dict(file=archive.name, bytes=tmp.stat().st_size, unpacked=sum(map(len,files.values())),
                   sha256=sha256(tmp.read_bytes()).hexdigest(), files=len(files), entry=len(files["index.html"]),
                   episodes=52, films=sum(n.endswith(".mp4") for n in files), voices=sum("voice/" in n for n in files),
                   edition=3, title=TITLE + " · 52集同人游戏", retakes=revised, music="一碗山光", video="BV1qkCRz5EsE", sdk=SDK)
    print(json.dumps(summary,indent=2))
    if summary["bytes"] > LIMIT:
        raise ValueError("Archive exceeds budget")
    tmp.replace(archive)
    (OUT/"build.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2)+"\n",encoding="utf-8")


if __name__=="__main__":
    build()
