"""tools/toy.mjs 用的图片、音乐压缩和 ZIP 打包。需要 Pillow 和 ffmpeg。"""
import hashlib, json, re, subprocess, sys, time, zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

LIMIT = 50_000_000  # 之前几个 Toy 都按 50 MB 控制包体


def media(src, out):
    src, out = Path(src), Path(out)
    out.mkdir(parents=True, exist_ok=True)

    def one(f):
        music = f.suffix == ".mp3"
        target = out / (f.name if music else f.stem + ".webp")
        note, key = target.with_suffix(".key"), hashlib.sha256(f.read_bytes() + b"3").hexdigest()
        if target.exists() and note.exists() and note.read_text() == key:
            return
        if music:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(f), "-map", "0:a", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "112k", str(target)], check=True)
        else:
            with Image.open(f) as im:
                im = im.convert("RGBA" if im.mode in ("RGBA", "LA") or "transparency" in im.info else "RGB")
                side = 640 if f.suffix == ".png" else 960
                im.thumbnail((side, side), Image.LANCZOS)
                im.save(target, quality=80, method=6)
        note.write_text(key)

    with ThreadPoolExecutor(8) as pool:
        list(pool.map(one, [f for f in Path(src).iterdir() if f.suffix in (".png", ".jpg", ".mp3")]))


def pack(site, target):
    site, target = Path(site), Path(target)
    files = sorted(p for p in site.rglob("*") if p.is_file())
    names = [p.relative_to(site).as_posix() for p in files]
    assert "index.html" in names and (site / "index.html").stat().st_size < 1_000_000
    bad = [n for n in names if not re.fullmatch(r"[A-Za-z0-9_/.-]+\.(html|css|js|bin|webp|mp3|txt)", n)]
    assert not bad, bad
    temp = target.with_suffix(".tmp")
    with zipfile.ZipFile(temp, "w") as z:
        for p, n in zip(files, names):
            text = p.suffix in (".html", ".css", ".js", ".txt")
            z.writestr(zipfile.ZipInfo(n), p.read_bytes(), zipfile.ZIP_DEFLATED if text else zipfile.ZIP_STORED, 9 if text else None)
    with zipfile.ZipFile(temp) as z:
        assert z.testzip() is None
    size = temp.stat().st_size
    if size > LIMIT:
        sys.exit(f"{size / 1e6:.1f} MB 超过了 {LIMIT / 1e6:.0f} MB")
    temp.replace(target)
    info = dict(file=target.name, bytes=size, unpacked=sum(p.stat().st_size for p in files), files=len(files), entry=(site / "index.html").stat().st_size,
                sha256=hashlib.sha256(target.read_bytes()).hexdigest(), built=time.strftime("%Y-%m-%dT%H:%M:%S%z"))
    (target.parent / "build.json").write_text(json.dumps(info, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(info, ensure_ascii=False))


if __name__ == "__main__":
    media(*sys.argv[2:4]) if sys.argv[1] == "media" else pack(*sys.argv[2:4])
