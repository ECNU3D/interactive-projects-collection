import json,zlib,base64
from pathlib import Path
root=Path(__file__).resolve().parents[1]
pack={}
for key in [f'{s}{i}' for s,count in [('N',9),('S',8)] for i in range(count)]:
    data=json.loads((root/'.cache/light'/(key+'.light')).read_text())
    data['env']=(root/'.cache/light'/(key+'.env')).read_text()
    def encode(value):
        return base64.b64encode(zlib.compress(base64.b64decode(value),9)).decode()
    pack[key]={k:encode(v) for k,v in data.items()}
(root/'assets/daylight.json').write_text(json.dumps(pack,separators=(',',':')))
