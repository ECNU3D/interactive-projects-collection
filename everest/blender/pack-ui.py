"""python blender/pack-ui.py. Portraits, equipment icons and drill photographs for the menus."""
import sys;from pathlib import Path
import numpy as np;from PIL import Image,ImageFilter
R=Path(__file__).resolve().parents[1];sys.path.insert(0,str(R/'blender'));S=R/'.cache'
import people_form as P
strip=Image.new('RGB',(6*240,240))
for i,n in enumerate(['mingma','pasang','yangjin','nima','doctor','hans']):
    c,m,t=P.views(n)[0];x=P.MID[n][0];w=262;y=max(0,t-14);a=c[y:y+w,x-w//2:x+w//2][...,::-1];k=m[y:y+w,x-w//2:x+w//2]
    yy=np.linspace(0,1,a.shape[0])[:,None,None];bg=np.array([148,168,190])*(1-yy)+np.array([84,90,98])*yy;k=np.asarray(Image.fromarray((k*255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1)))[...,None]/255
    strip.paste(Image.fromarray(np.clip(a*k+bg*(1-k),0,255).astype('uint8')).resize((240,240),Image.LANCZOS),(i*240,0))
strip.save(R/'assets/portraits.webp',quality=88)
g=Image.open(next((S/'dreamina/dl').glob('b3a79ac5*_1.png'))).convert('RGB');k=2048/1200;ic=Image.new('RGB',(800,800))
xs=[(34,246),(265,477),(496,707),(726,937),(955,1167)];ys=[(43,250),(273,477),(502,709),(730,932),(954,1160)]
for j,(a,b) in enumerate(ys):
    for i,(c,d) in enumerate(xs):ic.paste(g.crop((int((c+7)*k),int((a+7)*k),int((d-7)*k),int((b-7)*k))).resize((160,160),Image.LANCZOS),(i*160,j*160))
ic.save(R/'assets/icons.webp',quality=86)
for n in('icewall','ladder'):Image.open(S/f'people/{n}.png').convert('RGB').resize((1600,int(1600*9/16)),Image.LANCZOS).save(R/f'assets/{n}.webp',quality=82)
