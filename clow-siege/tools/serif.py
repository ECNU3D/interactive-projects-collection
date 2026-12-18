from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
root=Path(__file__).resolve().parents[1]
f=TTFont('C:/Windows/Fonts/NotoSerifSC-VF.ttf')
text=''.join(p.read_text(encoding='utf-8-sig') for p in [root/'index.html',root/'assets/catalog.js',*(root/'src').glob('*.js')])
ss=subset.Subsetter()
ss.populate(text=''.join(x for x in text if ord(x)>255))
ss.subset(f)
instantiateVariableFont(f,{'wght':(400,500,700)},inplace=True)
f.flavor='woff2'
f.save(root/'assets/serif.woff2')
src=root.parent/'qingming_picture/assets/MaShanZheng-OFL.txt'
license=src.read_text(encoding='utf-8-sig').split('\n',1)[1]
(root/'assets/serif-license.txt').write_text('Noto Serif SC · © 2017-2023 Adobe (http://www.adobe.com/).\n'+license, encoding='utf-8')

