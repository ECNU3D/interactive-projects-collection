"""Pictures in two sizes and the ZIP for tools/toy.mjs. Needs Pillow."""
import hashlib, json, re, sys, time, zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
# name pattern: (longest side on computers, on phones). 0 keeps the original size.
SIZES = [
    (r"(tent|mess)-(sky|sun)", 5120, 3072), (r"(tent|mess)-lamp", 4096, 2048), (r"(tent|mess)-mask", 3072, 1536), (r"tent-fire", 2048, 1024),
    (r"camp-tent-rough", 1536, 1024), (r"camp-tent-normal", 2560, 1536), (r"camp-tent-.*", 3072, 1536), (r"camp-gear-rough", 1400, 1024), (r"camp-gear-.*", 2048, 1024), (r".*-head", 2048, 1024), (r"(red|orange|blue|gold|mingma|pasang|yangjin|nima|doctor|hans)", 1600, 1024), (r"pack", 1536, 1024),
    (r"massif-rise", 0, 0), (r"massif-.*", 0, 1600), (r"food-.*", 2304, 1152), (r"bite-.*", 1024, 512), (r"baghchal", 1800, 1200),
    (r"(rock_06|rocky_trail|snow_01|boulder_01)[-_].*", 1024, 768), (r"leather.*", 1024, 512), (r"relief", 1200, 1200), (r".*", 0, 0),
]
LIMIT = 50_000_000


def media(out):
    out = Path(out)
    files = [*Path("assets").glob("*.webp"), *Path("assets").glob("*.jpg"), *Path("assets/people").glob("*.webp"),
             Path("research/images/019.jpeg"), Path("research/images/001.jpeg"), Path("research/geo/relief.jpg")]
    files = [f for f in files if not re.match(r"(rock_06|rocky_trail|snow_01)-Rough", f.stem)]

    def one(src):
        high, low = next((h, l) for p, h, l in SIZES if re.fullmatch(p, src.stem))
        normal = bool(re.search(r"normal|nor_gl", src.stem))
        for tier, side in (("high", high), ("low", low)):
            folder = out / tier
            folder.mkdir(parents=True, exist_ok=True)
            with Image.open(src) as im:
                heavy = tier == "high" and re.fullmatch(r"massif-(east|south|snow)|camp-(tent|gear)-color|baghchal", src.stem)
                keep = src.suffix == ".webp" and not heavy and (not side or max(im.size) <= side)
                # Normal maps lose their direction when colour is stored at half size, so they stay JPEG 4:4:4.
                target = folder / (src.stem + (".webp" if keep or not normal else ".jpg"))
                key = hashlib.sha256(src.read_bytes() + f"{side}{keep}5".encode()).hexdigest()
                note = target.with_suffix(".key")
                if target.exists() and note.exists() and note.read_text() == key:
                    continue
                if keep:
                    target.write_bytes(src.read_bytes())
                else:
                    im = im if im.mode in ("RGB", "RGBA", "L") else im.convert("RGB")
                    if side and max(im.size) > side:
                        k = side / max(im.size)
                        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
                    if normal:
                        im.convert("RGB").save(target, quality=85 if tier == "high" else 80, subsampling=0, optimize=True)
                    else:
                        im.save(target, quality=74 if src.stem.startswith("massif") else 86 if tier == "high" else 82, method=6)
                note.write_text(key)

    with ThreadPoolExecutor(6) as pool:
        list(pool.map(one, files))


def pack(site, target, high, low):
    site, target = Path(site), Path(target)
    files = sorted(p for p in site.rglob("*") if p.is_file())
    names = [p.relative_to(site).as_posix() for p in files]
    assert "index.html" in names and (site / "index.html").stat().st_size < 1_000_000
    bad = [n for n in names if not re.fullmatch(r"[A-Za-z0-9_/.-]+\.(html|css|js|bin|webp|jpg|mp3)", n)]
    assert not bad, bad
    temp = target.with_suffix(".tmp")
    with zipfile.ZipFile(temp, "w") as z:
        for p, n in zip(files, names):
            text = p.suffix in (".html", ".css", ".js")
            z.writestr(zipfile.ZipInfo(n), p.read_bytes(), zipfile.ZIP_DEFLATED if text else zipfile.ZIP_STORED, 9 if text else None)
    with zipfile.ZipFile(temp) as z:
        assert z.testzip() is None
    size = temp.stat().st_size
    if size > LIMIT:
        for p in sorted(files, key=lambda p: -p.stat().st_size)[:25]:
            print(p.stat().st_size // 1024, "KB", p.name)
        sys.exit(f"{size / 1e6:.1f} MB is over the {LIMIT / 1e6:.0f} MB kept as the package limit")
    temp.replace(target)
    info = dict(file=target.name, bytes=size, unpacked=sum(p.stat().st_size for p in files), files=len(files),
                entry=(site / "index.html").stat().st_size, sha256=hashlib.sha256(target.read_bytes()).hexdigest(),
                firstLoadMB=dict(computer=float(high), phone=float(low)), built=time.strftime("%Y-%m-%dT%H:%M:%S%z"))
    (target.parent / "build.json").write_text(json.dumps(info, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(info, ensure_ascii=False))


if __name__ == "__main__":
    media(sys.argv[2]) if sys.argv[1] == "media" else pack(*sys.argv[2:])
