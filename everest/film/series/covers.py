"""Covers for the three later films, 16:9 and 4:3: python film/series/covers.py"""
import sys,os;sys.path[:0]=['film','film/series']
import cv2,makers as M
from PIL import Image,ImageDraw,ImageFont,ImageFilter
B='C:/Windows/Fonts/msyhbd.ttc';OUT='film/series/bilibili/'
def face(im,rows,out,top=True):
    w,h=im.size;m=Image.new('L',(1,h));m.putdata([int(205*max(0,1-y/(h*.62))**.7) for y in range(h)]);im=im.copy()
    if top:im.paste(Image.new('RGB',(w,h),(8,22,42)),(0,0),m.resize((w,h)))
    sh=Image.new('RGBA',(w,h));tx=Image.new('RGBA',(w,h));a,b=ImageDraw.Draw(sh),ImageDraw.Draw(tx);y=48
    for t,share,c in rows:
        s=30
        while ImageFont.truetype(B,s+2).getlength(t)<w*share:s+=2
        f=ImageFont.truetype(B,s);a.text((w/2,y),t,font=f,fill=(0,10,25,255),anchor='ma',stroke_width=10,stroke_fill=(0,10,25,255));b.text((w/2,y),t,font=f,fill=c,anchor='ma');y+=s*1.24
    Image.alpha_composite(Image.alpha_composite(im.convert('RGBA'),sh.filter(ImageFilter.GaussianBlur(9))),tx).convert('RGB').save(out,quality=93)
def crop(im,w,h,cx,zoom=1.):
    k=max(w/im.width,h/im.height)*zoom;im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS);x=min(max(0,round(im.width*cx-w/2)),im.width-w);y=im.height-h if zoom==1 else round((im.height-h)*.55);return im.crop((x,y,x+w,y+h))
def halves(w,h):
    """The photograph and the game picture from the same place, side by side."""
    a=cv2.imread('research/images/058.jpeg');g=M.like(M.clip('m058').get(60),'058');gap=14;pw=(w-gap*3)//2;ph=round(h*.60);cut=lambda f:(lambda c,x:f[:,x:x+c])(min(f.shape[1],round(f.shape[0]*pw/ph)),round((f.shape[1]-min(f.shape[1],round(f.shape[0]*pw/ph)))*.42));a,g=cut(a),cut(g);im=Image.new('RGB',(w,h),(10,24,42));d=ImageDraw.Draw(im);q=ImageFont.truetype(B,round(w*.027));y=h-ph-gap
    for i,(t,f,c) in enumerate((('真实照片',a,(38,92,140)),('游戏画面',g,(176,96,20)))):
        x=gap+i*(pw+gap);im.paste(Image.fromarray(cv2.resize(f,(pw,ph),interpolation=cv2.INTER_AREA)[...,::-1]),(x,y));e=d.textbbox((x+18,y+16),t,font=q);d.rectangle((x,y,e[2]+18,e[3]+14),fill=c);d.text((x+18,y+16),t,font=q,fill='white')
    return im
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);Y=(255,205,72,255);X='white';shot=lambda n:Image.open(sorted(__import__('glob').glob(f'.cache/film/series/cov2/{n}-*.jpg'))[-1]).convert('RGB')
    for n,w,h in (('16x9',1920,1080),('4x3',1440,1080)):
        if 'solo' in sys.argv: # node film/play.mjs .cache/film/solo --still s_cover
            z=.80 if w>1500 else .92;face(crop(Image.open('.cache/film/solo/cover-down.png').convert('RGB'),w,h,.42),[('珠峰攀登模拟器　单人挑战',.42 if w>1500 else .56,X),('一个人爬珠峰',z*.78,X),('没有氧气瓶，没有路绳',z,Y)],OUT+f'单人挑战-{n}.jpg');continue
        z=.80 if w>1500 else .9
        face(crop(shot('cover_down'),w,h,.5),[('珠峰攀登模拟器',.42 if w>1500 else .5,X),('一局怎么玩',z*.72,X),('6.5 万美元，从买装备到走下山',z,Y)],OUT+f'玩法-{n}.jpg')
        face(halves(w,h),[('左边是照片，右边是网页游戏',z*(.86 if h/w<.6 else 1),X),('游戏里的珠峰有多像？',z*(.8 if h/w<.6 else 1),Y)],OUT+f'还原度-{n}.jpg',False)
        face(crop(shot('cover_wall'),w,h,.5),[('珠峰攀登模拟器',.42 if w>1500 else .5,X),('北坡实机演示',z*.80,X),('从大本营走到 8848 米',z*.80,Y)],OUT+f'实机-{n}.jpg')
