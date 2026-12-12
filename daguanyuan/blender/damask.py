"""A seamless woven peony sprig in neutral silk, tinted by each robe's vertex colours."""
import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

def paint(path):
    size=512
    y,x=np.mgrid[:size,:size]
    thread=204+3*np.cos(x*math.pi/2)+2*np.cos(y*math.pi)+2*np.sin((x+y)*math.pi/4)
    cloth=Image.fromarray(np.uint8(np.stack((thread+3,thread+2,thread),-1)))
    draw=ImageDraw.Draw(cloth)
    for row in range(-1,3):
        for col in range(-1,3):
            cx=col*256+row*128+64;cy=row*256+106
            vine=[]
            for i in range(90):
                t=i/89
                vine.append((cx+96*math.sin(t*3.3)-36*t,cy+180*t))
            draw.line(vine,fill=(231,227,214),width=3)
            for t in (.27,.50,.72):
                px,py=vine[round(t*89)]
                for sign in (-1,1):
                    for j in range(7):
                        q=j/6
                        draw.arc((px-24+sign*20,py-25+q*6,px+24+sign*20,py+15-q*4),
                                 184 if sign<0 else 210,330 if sign<0 else 350,fill=(230,225,211),width=1)
            for j,(rad,n) in enumerate(((41,8),(31,7),(20,6),(10,5))):
                for k in range(n):
                    a=k*math.tau/n+.46*j
                    for inset in (0,3,7):
                        curve=[]
                        for v in range(27):
                            u=v/26
                            rr=(rad-inset)*(.26+.74*math.sin(math.pi*u)**.70)
                            ang=a+.96*(u-.5)
                            curve.append((cx+rr*math.cos(ang), cy+.84*rr*math.sin(ang)))
                        draw.line(curve,fill=(240-j*2,232-j*2,213-j),width=2 if inset==0 else 1)
    cloth.save(path,quality=94,subsampling=0)

if __name__=="__main__":
    paint(Path(__file__).resolve().parents[1]/"assets/garden/textures/robe-damask.jpg")
