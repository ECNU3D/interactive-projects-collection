"""Pack contact occlusion and measured surface roughness into two channels of one local texture."""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import json
from PIL import Image, ImageOps
from surfaces import OUT, SURFACES, fetch

def maps_for(key):
    dest = OUT / (key + "-surface.jpg")
    if dest.exists():
        return
    data = {k.lower(): v for k, v in json.loads(fetch("https://api.polyhaven.com/files/" + SURFACES[key])).items()}
    def channel(names, fallback):
        for name in names:
            if name in data:
                files = data[name]["1k"]
                source = files.get("jpg") or files.get("png")
                if source:
                    return Image.open(BytesIO(fetch(source["url"]))).convert("L").resize((1024, 1024))
        return Image.new("L", (1024, 1024), fallback)
    ao = channel(["ao", "ambient_occlusion"], 255)
    rough = channel(["rough", "roughness"], 203)
    Image.merge("RGB", (ao, rough, Image.new("L", ao.size, 255))).save(dest, quality=89, optimize=True)

if __name__ == "__main__":
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(maps_for, ["stone", "mandi", "brick", "cobble", "wood", "bark", "plaster", "costume"]))
    ceramic = ImageOps.grayscale(Image.open(OUT / "ceramic.jpg"))
    crease = ImageOps.grayscale(Image.open(OUT / "ceramic-n.jpg"))
    tile_rough = ceramic.point(lambda v: min(252, 203 + (210-v)*.55))
    Image.merge("RGB", (crease.point(lambda v: min(255, 232+v*.12)), tile_rough,
                        Image.new("L", ceramic.size, 255))).save(OUT / "ceramic-surface.jpg", quality=88)
