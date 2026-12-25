"""Contact sheets of qa/phone.mjs: python qa/phone-sheet.py <dir>"""
import glob, os, sys
from PIL import Image, ImageDraw
d = sys.argv[1]
for name, cols, w in (("land", 3, 640), ("small", 3, 640), ("port", 7, 290)):
    files = sorted(glob.glob(f"{d}/[0-9]*-{name}.jpg")) + sorted(glob.glob(f"{d}/fail*-{name}.jpg"))
    size = 12 if name != "port" else 14
    for k in range(0, len(files), size):
        ims = [Image.open(f) for f in files[k:k + size]]
        h = round(ims[0].height * w / ims[0].width)
        rows = -(-len(ims) // cols)
        sheet = Image.new("RGB", (cols * (w + 6), rows * (h + 20)), "white")
        for i, im in enumerate(ims):
            x, y = i % cols * (w + 6), i // cols * (h + 20)
            sheet.paste(im.resize((w, h), Image.LANCZOS), (x, y + 14))
            ImageDraw.Draw(sheet).text((x, y), os.path.basename(files[k + i]), fill="black")
        sheet.save(f"{d}/sheet-{name}-{k // size}.jpg", quality=86)
