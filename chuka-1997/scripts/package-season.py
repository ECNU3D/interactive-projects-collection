"""Build the complete portable game. The original ep01 archive remains untouched."""
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "中华小当家-全52集-离线版.zip"
HOME = ROOT / "开始游戏.html"
MEDIA = {".mp3", ".mp4", ".woff2", ".png", ".jpg", ".webp"}
INCLUDE = MEDIA | {".js", ".html", ".css", ".json", ".txt", ".md"}


def tracks(folder, key):
    directory = ROOT / "ep01" / folder
    data = json.loads((directory / "manifest.json").read_text(encoding="utf-8-sig"))[key]
    for item in data.values() if isinstance(data, dict) else data:
        name = item["file"]
        if Path(name).name != name or not name.endswith(".mp3") or ":" in name:
            raise ValueError(name)
        yield directory / name


def season_files(directory):
    for entry in sorted(directory.iterdir()):
        if entry.name.startswith(".") or entry.name.lower() == "engine.md":
            continue
        if entry.is_symlink() or entry.resolve() != entry:
            continue
        if entry.is_dir():
            yield from season_files(entry)
        elif entry.is_file() and entry.suffix.lower() in INCLUDE:
            yield entry


def collect():
    files = [ROOT / path for path in (
        "assets/logo.png", "assets/title.woff2", "assets/OFL.txt",
        "scripts/serve-ep01.cjs", "scripts/serve-season.cjs", "scripts/package-season.py",
        "ep01/index.html", "ep01/README.md", "ep01/game.js", "ep01/game.css",
        "ep01/lines.js", "ep01/audio.js", "ep01/sound.js",
        "ep01/voice/manifest.json", "ep01/bgm/manifest.json",
        "ep01/art/brush.woff2", "ep01/art/OFL.txt", "ep01/art/生成记录.md",
        "season/index.html", "season/arc-a.js", "season/arc-b.js", "season/arc-c.js",
    )]
    files.extend(tracks("voice", "clips"))
    files.extend(tracks("bgm", "tracks"))
    files.extend((ROOT / "ep01/art").glob("*.png"))
    files.extend(ROOT / "图库/游戏素材" / (stem + ".png") for stem in
                 "原料/I001 原料/I002 原料/I003 原料/I006 制作中/D01 成品/D01 成品/D02".split())
    files.extend(season_files(ROOT / "season"))
    for file in sorted(set(files)):
        if file.resolve() != file or not file.is_file() or not file.is_relative_to(ROOT):
            raise FileNotFoundError(file)
        yield file


def build():
    files = list(collect())
    with NamedTemporaryFile(dir=ROOT, prefix=".season-", suffix=".tmp", delete=False) as temp:
        pending = Path(temp.name)
    try:
        with ZipFile(pending, "w", allowZip64=True) as archive:
            archive.write(HOME, HOME.name)
            for file in files:
                mode = ZIP_STORED if file.suffix.lower() in MEDIA else ZIP_DEFLATED
                archive.write(file, file.relative_to(ROOT).as_posix(), compress_type=mode)
        with ZipFile(pending) as archive:
            bad = archive.testzip()
            if bad:
                raise ValueError("ZIP 校验失败 " + bad)
        pending.replace(DEST)
    finally:
        pending.unlink(missing_ok=True)
    print(f"{DEST.name} · {len(files)+1} files · {DEST.stat().st_size/1048576:.1f} MiB")


if __name__ == "__main__":
    build()
