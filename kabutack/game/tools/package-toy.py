"""Build the Bilibili upload from runtime files only, never from the offline HTML."""
from pathlib import Path
import hashlib
import json
import re
import shutil
import zipfile

GAME = Path(__file__).resolve().parents[1]
OUT = GAME.parent / "release" / "toy"
SOURCE = OUT.parent / "bilibili"
PREVIEW = GAME / "test-results" / "toy"
SDK = "https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js"
ZIP = OUT / "kabutack-toy.zip"


def read(name):
    return (GAME / name).read_text(encoding="utf-8-sig")


def entry():
    record = (SOURCE / "publication.json").read_text(encoding="utf-8-sig")
    video = re.search(r"\bBV[a-zA-Z0-9]{10}\b", record)[0]
    html = read("index.html").replace(" autofocus", "")
    script = '<script defer src="play.js"></script>'
    audio = '<button id="tune"'
    if html.count(script) != 1 or html.count(audio) != 1:
        raise ValueError("Game template changed, check the Toy entry points")
    html = html.replace(script, f'''<link rel="stylesheet" href="toy.css">
<script async id="toy-sdk" src="{SDK}"></script>
<script defer src="toy-container.js"></script>
{script}''')
    html = html.replace(audio, f'''<div class="toy-foot">
      <a id="toy-video" href="https://www.bilibili.com/video/{video}/" data-bvid="{video}" target="_blank" rel="noopener noreferrer">回看原视频 ↗</a>
      <span>非官方同人作品 · AI 辅助制作</span>
    </div>
    {audio}''')
    return video, html.encode("utf-8")


def package():
    OUT.mkdir(parents=True, exist_ok=True)
    video, html = entry()
    insets = "".join(
        f"--in-{side}:max(env(safe-area-inset-{side},0px),var(--toy-{side},0px));"
        for side in ["top", "right", "bottom", "left"]
    )
    files = {
        "index.html": html,
        "toy.css": (":root{" + insets + "}\n" + read("tools/toy.css")).encode(),
        "toy-container.js": read("tools/toy-container.js").encode(),
    }
    for name in ("style.css", "season.css", "puzzle.css", "competition.css"):
        css = re.sub(r"env\(safe-area-inset-(\w+)(?:,\s*0px)?\)", r"var(--in-\1)", read(name))
        if name == "season.css":
            css = css.replace("100dvh", "var(--toy-height)").replace("100vw", "var(--toy-width)")
        files[name] = css.encode()
    for name in ("play.js", "THREE-LICENSE.txt", "assets/B01.png", "assets/B02.png"):
        files[name] = (GAME / name).read_bytes()
    for pattern, count in (("actors/*.js", 20), ("season/*.webp", 29), ("sound/*.m4a", 4)):
        paths = sorted((GAME / "assets").glob(pattern))
        if len(paths) != count:
            raise ValueError(f"Expected {count} {pattern}, found {len(paths)}")
        for file in paths:
            files[file.relative_to(GAME).as_posix()] = file.read_bytes()

    if len(html) > 1_000_000:
        raise ValueError("index.html exceeds the Toy limit")
    temp = ZIP.with_suffix(".tmp")
    with zipfile.ZipFile(temp, "w") as archive:
        for name, data in files.items():
            if not data or not re.fullmatch(r"[A-Za-z0-9_/-]+\.(html|css|js|txt|png|webp|m4a)", name):
                raise ValueError(f"Unexpected asset {name}")
            archive.writestr(zipfile.ZipInfo(name), data, zipfile.ZIP_DEFLATED, compresslevel=9)
    if temp.stat().st_size > 49_700_000:
        raise ValueError("Too close to the Toy 50 MB package limit")
    with zipfile.ZipFile(temp) as archive:
        if archive.testzip() or archive.namelist() != list(files):
            raise ValueError("ZIP verification failed")
        archive.extractall(PREVIEW)
    temp.replace(ZIP)
    shutil.copyfile(SOURCE / "cover-43.jpg", OUT / "cover.jpg")
    manifest = dict(name=re.search(r"<title>(.+?)</title>", html.decode())[1],
                    video=video, package=ZIP.name, bytes=ZIP.stat().st_size,
                    entryBytes=len(html), files=len(files),
                    sha256=hashlib.sha256(ZIP.read_bytes()).hexdigest())
    report = json.dumps(manifest, ensure_ascii=False, indent=2)
    (OUT / "package.json").write_text(report + "\n", encoding="utf-8")
    print(report)


if __name__ == "__main__":
    package()
