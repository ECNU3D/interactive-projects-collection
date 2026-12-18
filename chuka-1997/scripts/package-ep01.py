"""Build a portable edition with the relative layout expected by the game."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile
import json

root = Path(__file__).resolve().parents[1]
dest = root / "第一集-黄金炒饭-试玩版.zip"
home = """<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<title>中华小当家 · 黄金炒饭</title>
<meta http-equiv="refresh" content="0;url=ep01/index.html">
<a href="ep01/index.html">进入菊下楼</a></html>"""
manifest = json.loads((root / "ep01/voice/manifest.json").read_text(encoding="utf-8-sig"))
files = [
    "assets/logo.png", "assets/title.woff2", "assets/OFL.txt",
    "scripts/serve-ep01.cjs",
    "ep01/index.html", "ep01/README.md", "ep01/game.js", "ep01/game.css",
    "ep01/lines.js", "ep01/audio.js", "ep01/sound.js", "ep01/voice/manifest.json",
    "ep01/art/brush.woff2", "ep01/art/OFL.txt", "ep01/art/生成记录.md",
]
files += ["ep01/voice/" + clip["file"] for clip in manifest["clips"].values()]
music = json.loads((root / "ep01/bgm/manifest.json").read_text(encoding="utf-8-sig"))
files += ["ep01/bgm/manifest.json"] + ["ep01/bgm/" + track["file"] for track in music["tracks"]]
files += ["ep01/art/" + name + ".png" for name in
          "cover title hall kitchen li ling mao shao lid eggbowl eggwok finalwok".split()]
files += ["图库/游戏素材/" + stem + ".png" for stem in
          "原料/I001 原料/I002 原料/I003 原料/I006 制作中/D01 成品/D01 成品/D02".split()]
for name in files:
    if not (root / name).is_file():
        raise FileNotFoundError(name)
with ZipFile(dest, "w") as archive:
    archive.writestr("开始游戏.html", home.encode("utf-8"))
    for name in files:
        mode = ZIP_STORED if name.endswith((".mp3", ".png", ".woff2")) else ZIP_DEFLATED
        archive.write(root / name, name, compress_type=mode)
with ZipFile(dest) as archive:
    bad = archive.testzip()
    if bad:
        raise ValueError(bad)
    print(f"{dest.name} · {len(archive.namelist())} files · {dest.stat().st_size/1048576:.1f} MiB")
