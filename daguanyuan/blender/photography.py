"""Acquire CC0 leaf specimens and complexion maps, keeping the web tiles local."""
from io import BytesIO, RawIOBase
from pathlib import Path
import zipfile, requests, json, subprocess
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
from surfaces import OUT,CACHE,fetch

class RemoteZip(RawIOBase):
    def __init__(self,url):
        self.url=url
        r=requests.get(url,headers={"Range":"bytes=0-0"},timeout=35); r.raise_for_status()
        self.length=int(r.headers["Content-Range"].split("/")[-1]);self.pos=0
    def seekable(self):return True
    def tell(self):return self.pos
    def seek(self,offset,whence=0):
        self.pos=[0,self.pos,self.length][whence]+offset;return self.pos
    def read(self,n=-1):
        if self.pos>=self.length or n==0:return b""
        end=self.length-1 if n<0 else min(self.length-1,self.pos+n-1)
        r=requests.get(self.url,headers={"Range":f"bytes={self.pos}-{end}"},timeout=60)
        r.raise_for_status()
        if r.status_code!=206:raise IOError("asset host did not honor the requested byte range")
        self.pos=end+1;return r.content

def skin():
    pack="https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip"
    with zipfile.ZipFile(RemoteZip(pack)) as z:
        for sex in ("female","male"):
            files=[n for n in z.namelist() if "young_asian_"+sex in n.lower() and n.endswith(".png") and "diffuse" in n.lower()]
            if not files: raise ValueError([f for f in z.namelist() if "young_asian_"+sex in f][:25])
            image=Image.open(BytesIO(z.read(files[0]))).convert("RGB")
            image.thumbnail((2048,2048))
            image.save(OUT/("face-"+sex+".jpg"),quality=91)
def herb(asset):
    j=json.loads(fetch("https://api.polyhaven.com/files/"+asset)); g=j["gltf"]["1k"]["gltf"]
    body=json.loads(fetch(g["url"])); dest=CACHE/asset;dest.mkdir(exist_ok=True)
    (dest/"specimen.gltf").write_text(json.dumps(body))
    for file,desc in g["include"].items():
        if file.endswith(".bin"): (dest/file).write_bytes(fetch(desc["url"]))
    if asset=="tree_small_02":
        # Reduce the two-million-triangle scan before placing the tree instances.
        geometry={k:v for k,v in body.items() if k not in ("images","textures","samplers","extensionsUsed","extensionsRequired")}
        geometry["materials"]=[{"name":m["name"]} for m in body["materials"]]
        (dest/"geometry.gltf").write_text(json.dumps(geometry))
        for lod,ratio in [("near","0.004"),("far","0.00075")]:
            subprocess.run(["node",str(Path(__file__).with_name("pack.mjs")),"-i",str(dest/"geometry.gltf"),
                "-o",str(dest/(lod+".gltf")),"-si",ratio,"-sa","-sp","-se","1","-noq","-kn","-km","-kv"],check=True)
        for key,channel in [("branches","branch_diff"),("trunk","Diffuse"),("leaves","leaves_diff")]:
            pic=Image.open(BytesIO(fetch(j[channel]["1k"]["jpg"]["url"]))).convert("RGBA")
            if key=="leaves":
                pic.putalpha(Image.open(BytesIO(fetch(j["leaves_alpha"]["1k"]["jpg"]["url"]))).convert("L"))
            pic.save(OUT/("woodland_"+key+".png"),optimize=True)
        return
    col=Image.open(BytesIO(fetch(j["Diffuse"]["1k"]["jpg"]["url"]))).convert("RGBA")
    alpha=Image.open(BytesIO(fetch(j["Alpha"]["1k"]["jpg"]["url"]))).convert("L")
    col.putalpha(alpha)
    col.save(OUT/(asset+".png"),optimize=True)
if __name__=="__main__":
    with ThreadPoolExecutor(4) as pool: list(pool.map(herb,["shrub_03","fern_02","grass_medium_01","tree_small_02"]))
    skin()
