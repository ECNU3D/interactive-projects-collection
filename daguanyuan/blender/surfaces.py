"""Prepare shared photographic surfaces and CC0 human anatomy for the Blender build."""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
import requests
from PIL import Image, ImageOps, ImageEnhance, ImageStat

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets/garden/textures"
CACHE = ROOT / "build/garden"
OUT.mkdir(parents=True, exist_ok=True)
CACHE.mkdir(parents=True, exist_ok=True)
SURFACES = {
    "grass": "leafy_grass", "brick": "brick_wall_10", "mandi": "brick_pavement_02",
    "cobble": "mossy_cobblestone", "rock": "rock_wall_02", "wood": "fine_grained_wood",
    "plaster": "plastered_wall_02", "earth": "forrest_ground_01", "bark": "bark_brown_02",
    "costume": "quatrefoil_jacquard_fabric", "stone": "granite_tile", "thatch": "withered_grass",
}

def fetch(url):
    r = requests.get(url, headers={"User-Agent": "Daguanyuan-Blender-asset-build/1.0"}, timeout=75)
    r.raise_for_status()
    return r.content

def surface(item):
    key, asset = item
    import json
    files = {k.lower(): v for k, v in json.loads(fetch(f"https://api.polyhaven.com/files/{asset}")).items()}
    for channel, suffix in [("diffuse", ""), ("nor_gl", "-n")]:
        dest = OUT / f"{key}{suffix}.jpg"
        if dest.exists():
            continue
        fileset = files.get(channel, files.get("diff"))
        image = Image.open(BytesIO(fetch(fileset["1k"]["jpg"]["url"]))).convert("RGB")
        if not suffix:
            if key in ("wood","brick","plaster","rock","stone","mandi","thatch","costume","bark"):
                grey = ImageOps.grayscale(image)
                mean = ImageStat.Stat(grey).mean[0]
                image = grey.point(lambda p: min(248, 183 + (p - mean) * 1.15)).convert("RGB")
            elif key == "grass":
                image = ImageEnhance.Color(image).enhance(.76)
        image.save(dest, quality=86 if not suffix else 90, optimize=True)

if __name__ == "__main__":
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(surface, SURFACES.items()))
    sky = "kloofendal_48d_partly_cloudy_puresky"
    import json
    skyfiles = json.loads(fetch(f"https://api.polyhaven.com/files/{sky}"))
    Image.open(BytesIO(fetch(skyfiles["tonemapped"]["url"]))).resize((2048, 1024), Image.Resampling.LANCZOS).save(OUT / "sky.jpg", quality=90)
    base = "https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/"
    for name, url in {"base.obj": "3dobjs/base.obj", **{
        k + ".target": f"targets/macrodetails/asian-{k}.target"
        for k in ["female-young", "female-old", "male-young", "male-old"]
    }}.items():
        (CACHE / name).write_bytes(fetch(base + url))
