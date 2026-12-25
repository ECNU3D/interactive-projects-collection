# Two covers for Bilibili: 16:9 and 4:3, from a rendered film frame.
import sys
from PIL import Image,ImageDraw,ImageFont,ImageFilter
B='C:/Windows/Fonts/msyhbd.ttc'
def cover(src,w,h,cx,out):
    im=Image.open(src).convert('RGB');k=h/im.height;im=im.resize((round(im.width*k),h),Image.LANCZOS);x=min(max(0,round(im.width*cx-w/2)),im.width-w);im=im.crop((x,0,x+w,h))
    m=Image.new('L',(1,h));m.putdata([int(190*max(0,1-y/(h*.62))**.8) for y in range(h)]);im.paste(Image.new('RGB',(w,h),(8,22,42)),(0,0),m.resize((w,h)))
    rows=[('我用 AI 做了一款网页游戏',64,'white',70),('珠峰攀登模拟器',None,'white',160),('6.5 万美元，你能活着下山吗？',None,(255,205,72),0)]
    widths=[None,w*.86,w*.80];y=54;sh=Image.new('RGBA',(w,h));tx=Image.new('RGBA',(w,h));a,b=ImageDraw.Draw(sh),ImageDraw.Draw(tx)
    for (t,s,c,_),fit in zip(rows,widths):
        if s is None:
            s=40
            while ImageFont.truetype(B,s+2).getlength(t)<fit:s+=2
        f=ImageFont.truetype(B,s);a.text((w/2,y),t,font=f,fill=(0,10,25,255),anchor='ma',stroke_width=10,stroke_fill=(0,10,25,255));b.text((w/2,y),t,font=f,fill=c,anchor='ma');y+=s*1.22
    im=Image.alpha_composite(im.convert('RGBA'),sh.filter(ImageFilter.GaussianBlur(9)));Image.alpha_composite(im,tx).convert('RGB').save(out,quality=93)
C='.cache/film/covers-a/'
if __name__=='__main__':
    for n,f,cx in (('ice','ice1-2.5',.44),('top','top1-7',.42)):
        cover(C+f+'.jpg',1920,1080,.5,f'.cache/film/cover-{n}-169.jpg');cover(C+f+'.jpg',1440,1080,cx,f'.cache/film/cover-{n}-43.jpg')
