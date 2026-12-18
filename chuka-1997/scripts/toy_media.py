"""Build the Toy image and audio payload from the local game. Requires FFmpeg."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from tempfile import NamedTemporaryFile
import os
import subprocess


def _convert(root: Path, src: Path, suffix: str, options: list[str]) -> Path:
    """Share cached conversions, including across simultaneous packaging runs."""
    cache = root / ".cache/toy-media"
    key = sha256(src.read_bytes() + b"\0" + " ".join(options).encode()).hexdigest()
    dest = cache / (key + suffix)
    if dest.is_file() and dest.stat().st_size:
        return dest
    # Seekable output lets FFmpeg include gapless MP3 duration metadata.
    with NamedTemporaryFile(dir=cache, suffix=suffix, delete=False) as f:
        temp = Path(f.name)
    try:
        subprocess.run([
            "ffmpeg", "-nostdin", "-loglevel", "error", "-y",
            "-threads", "1", "-filter_threads", "1", "-i", str(src),
            "-map_metadata", "-1", *options, "-threads", "1", str(temp),
        ], check=True, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        if not temp.stat().st_size:
            raise ValueError(f"Empty output for {src}")
        temp.replace(dest)
    finally:
        temp.unlink(missing_ok=True)
    return dest


def _image_options(src: Path) -> list[str]:
    # Give portraits and recipe reveals more pixels than ingredient thumbnails.
    if src.parent.name == "media":
        edge, quality = {"C": (960, 70), "F": (544, 76), "I": (384, 70),
                         "P": (512, 75), "T": (640, 78)}[src.stem[0]]
    elif src.stem in {"cover", "kitchen", "hall", "title"}:
        edge, quality = 1440, 80
    else:
        edge, quality = 960, 78
    scale = (f"scale=w='min(iw,{edge})':h='min(ih,{edge})':"
             "force_original_aspect_ratio=decrease:flags=lanczos,format=bgra")
    return ["-frames:v", "1", "-vf", scale, "-c:v", "libwebp", "-q:v", str(quality)]


def _music(root: Path) -> bytes:
    retained = root / "toy/music.mp3"
    wav = root / ".cache/trailer/score/score.wav"
    if not retained.is_file():
        retained.parent.mkdir(parents=True, exist_ok=True)
        encoded = _convert(root, wav, ".mp3", ["-vn", "-c:a", "libmp3lame", "-b:a", "96k"])
        # Save a portable copy so a clean checkout need not include the WAV.
        with retained.open("xb") as out:
            out.write(encoded.read_bytes())
    return retained.read_bytes()


def build_media(root: Path) -> dict[str, bytes]:
    """Return bundle-relative paths and contents. root is the chuka-1997 folder."""
    root = Path(root)
    (root / ".cache/toy-media").mkdir(parents=True, exist_ok=True)
    tasks = []
    for folder, ext, count in [
        ("season/media", "webp", 350), ("ep01/art", "png", 12),
        ("season/voice", "mp3", 572), ("ep01/voice", "mp3", 28),
        ("season/films", "jpg", 23),
    ]:
        files = sorted((root / folder).glob("*." + ext))
        if len(files) != count:
            raise ValueError(f"Expected {count} {ext} files in {folder}, found {len(files)}")
        tasks.extend(files)
    tasks.extend([root / "assets/logo.png", root / "season/cover.png"])

    def build(src: Path) -> tuple[str, bytes]:
        name = src.relative_to(root).as_posix().removeprefix("season/")
        if name == "assets/logo.png" or src.suffix == ".jpg":
            return name, src.read_bytes()
        if src.suffix == ".mp3":
            options = ["-vn", "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "40k"]
            return name, _convert(root, src, ".mp3", options).read_bytes()
        encoded = _convert(root, src, ".webp", _image_options(src))
        return name.rsplit(".", 1)[0] + ".webp", encoded.read_bytes()

    with ThreadPoolExecutor(max_workers=min(6, os.cpu_count() or 2)) as pool:
        payload = dict(pool.map(build, tasks))
    payload["music.mp3"] = _music(root)
    return payload


if __name__ == "__main__":
    assets = build_media(Path(__file__).resolve().parents[1])
    for group in ("media/", "ep01/art/", "voice/", "ep01/voice/", "films/",
                  "assets/logo.png", "cover.webp", "music.mp3", ""):
        sizes = [len(data) for name, data in assets.items() if name.startswith(group)]
        print(f"{group or 'Total':>16} {len(sizes):4} files {sum(sizes):10,} bytes")
