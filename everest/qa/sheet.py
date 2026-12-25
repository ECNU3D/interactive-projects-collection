"""Contact sheet of captures: python qa/sheet.py out.jpg cols width a.jpg b.jpg ..."""
import sys
from PIL import Image,ImageDraw
out,cols,w,files=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4:]
ims=[Image.open(f).convert('RGB') for f in files]
h=int(w*ims[0].height/ims[0].width)
im=Image.new('RGB',(w*cols,h*-(-len(ims)//cols)))
for k,(f,t) in enumerate(zip(files,ims)):
    im.paste(t.resize((w,h),Image.LANCZOS),(k%cols*w,k//cols*h))
    ImageDraw.Draw(im).text((k%cols*w+6,k//cols*h+4),f.replace('\\','/').split('/')[-1][:-4],fill='red')
im.save(out,quality=88)
