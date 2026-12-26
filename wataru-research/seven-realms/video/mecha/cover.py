# 封面：左边超魔神龙神丸，右边魔导剑王，斜线分开。python -X utf8 video/mecha/cover.py
import subprocess,glob,json
from PIL import Image,ImageDraw,ImageFont,ImageEnhance,ImageFilter
W='.cache/mecha/';C=json.load(open(W+'plan.json'));R=lambda q:[c['id'] for c in C if c['shot']==q][-1]
def grab(q,t):
    f=W+q+'.png';subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',W+f'takes/{R(q)}.mp4','-frames:v','1',f],check=True)
    return ImageEnhance.Contrast(ImageEnhance.Color(Image.open(f).convert('RGB')).enhance(1.12)).enhance(1.06)
A,B=grab('final',1),grab('foe7',1.2)
F=lambda z:ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc',round(z))
def part(im,w,h,cx,k,top=.45):
    k*=h/1080;im=im.resize((round(1920*k),round(1080*k)),Image.LANCZOS);x=round(1920*k*cx-w/2);y=max(0,round((im.height-h)*top));return im.crop((x,y,x+w,y+h))
def make(w,h,out):
    hw=round(w*.62);im=Image.new('RGB',(w,h));im.paste(part(A,hw,h,.5,1.45,1),(0,0));r=part(B,hw,h,.52,1.16)
    top,bot=w*.56,w*.44;m=Image.new('L',(w,h),0);ImageDraw.Draw(m).polygon([(top,0),(w,0),(w,h),(bot,h)],fill=255);full=Image.new('RGB',(w,h));full.paste(r,(w-hw,0));im.paste(full,(0,0),m)
    d=ImageDraw.Draw(im);d.line([(top,-9),(bot,h+9)],fill='#ffe08a',width=round(h/90))
    sh=Image.new('L',(w,h),0);ImageDraw.Draw(sh).rectangle((0,int(h*.62),w,h),fill=185);im.paste((8,20,40),(0,0),sh.filter(ImageFilter.GaussianBlur(h//12)))
    d=ImageDraw.Draw(im);u=w/1920 if w/h>1.5 else w/1560
    d.text((w/2,h*.74),'神龙斗士机甲战',font=F(196*u),fill='#ffe08a',anchor='mm',stroke_width=round(14*u),stroke_fill='#0b2038')
    d.text((w/2,h*.895),'7 种形态  7 场首领战',font=F(92*u),fill='white',anchor='mm',stroke_width=round(8*u),stroke_fill='#0b2038');im.save(out,quality=93);return im
a=make(1920,1080,'video/mecha/封面-16x9.jpg');b=make(1600,1200,'video/mecha/封面-4x3.jpg')
c=Image.new('RGB',(1680,540));c.paste(a.resize((960,540)),(0,0));c.paste(b.resize((720,540)),(960,0));c.save(W+'cover-check.jpg')
