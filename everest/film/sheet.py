# python film/sheet.py DIR OUT COLS WIDTH [prefix ...] : contact sheet of every still whose name starts so.
import sys,glob,os
from PIL import Image,ImageDraw
d,o,c,w,*n=sys.argv[1:];c=int(c);w=int(w)
f=[p for p in sorted(glob.glob(d+'/*.jpg')) if not n or any(os.path.basename(p).startswith(k) for k in n)]
h=round(w*9/16);s=Image.new('RGB',(c*w,-(-len(f)//c)*h));g=ImageDraw.Draw(s)
for i,p in enumerate(f):
    s.paste(Image.open(p).resize((w,h),Image.LANCZOS),(i%c*w,i//c*h));g.text((i%c*w+6,i//c*h+4),os.path.basename(p)[:-4],fill='yellow',stroke_width=2,stroke_fill='black')
s.save(o,quality=88);print(len(f))
