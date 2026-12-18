"""Four articulated corner posts, vertical hinges and patterned double fins."""
from math import radians,pi,cos,sin
from b02.shell02 import X,Y,Z,side
from mathutils import Vector as V
def gate(m,s):
    # Hinge barrel with clearance either side between the silver cap washers.
    m.disc('Wing / bearing','#90959d',(s*94,0,631),Z,19,127,4)
    m.disc('Wing / seam','chrome',(s*94,0,631),Z,20,4,1)
    for f in (1,-1):
        def shape(label,coords,y,t,bevel,mat='#90959d'):
            m.plate('Wing / '+label,mat,[(s*x,631+f*z) for x,z in coords],y,t,bevel)
        shape('web',[(104,0),(521,0),(574,50),(574,80),(140,80),(120,62),(104,62)],0,13,3,'#737987')
        shape('outer rail',[(104,0),(521,0),(574,50),(574,66),(517,11),(104,11)],0,25,4)
        shape('crown',[(106,51),(134,51),(157,77),(554,77),(568,83),(597,83),(597,92),
                       (558,92),(547,88),(146,88),(123,63),(106,63)],0,26,3)
        shape('lock',[(565,53),(599,53),(599,91),(590,91),(590,63),(565,63)],0,26,2)
        shape('return',[(378,79),(404,38),(512,38),(525,51),(580,51),(580,62),(519,62),
                         (506,49),(410,49),(391,79)],0,24,3)
        for a in (143,161,179):
            shape('rib',[(a,56),(a+6,56),(a+21,77),(a+15,77)],0,21,2)
        for a in (425,451,475,500,540):
            m.disc('Wing / rivet','chrome',(s*a,0,631+f*(69 if a==540 else 62)),Y,7,26,2)
        shape('bus',[(441,59),(493,59),(493,66),(441,66)],0,19,2)


def pole(m):
    m.box('Foot / casting','#90959d',(0,0,11),(392,70,22),5,8)
    for s in (1,-1):
        m.box('Foot / leg','#90959d',(0,110*s,11),(70,154,22),5,8)
        for x,y in [(s*164,0),(0,s*158)]:
            m.disc('Foot / stud','chrome',(x,y,29),Z,12,18,4)
    m.disc('Foot / thrust bearing','#90959d',(0,0,37),Z,74,60,4)
    for s in (-1,1):
        m.plate('Foot / gusset','#90959d',[(s*67,17),(s*109,17),(s*67,59)],0,18,3)
    m.disc('Post / fixed tube','#90959d',(0,0,204),Z,60,302,6)
    m.disc('Post / socket','chrome',(0,0,348),Z,56,23,5)
    for i in range(5):
        m.disc('Post / rib','#90959d',(0,0,96+60*i),Z,64,56,6)
    m.disc('Post / pin','line',(0,0,358),Z,49,19,2)

def head(m,c):
    m.disc('Post / piston','chrome',(0,0,406),Z,46,276,4)
    for i in range(3):
        m.disc('Post / rib','#90959d',(0,0,385+60*i),Z,47,53,4)
    m.disc('Post / sleeve','#90959d',(0,0,639),Z,67,224,9)
    m.disc('Post / union','chrome',(0,0,746),Z,51,42,6)
    m.disc('Post / collar','#90959d',(0,0,757),Z,40,42,6)
    m.disc('Light / axle','#90959d',(0,0,808),X,58,91,5)
    for s in (-1,1):
        p=V((s*40,0,808))
        m.round('Light / shell',c,p,X*s,[(0,51,50),(6,55,53),(80,55,53),(92,53,51),(99,47,45)],28,.71)
        m.disc('Light / end cap','#90959d',p+s*X*99,X,44,6,3)
        m.disc('Light / antenna','#90959d',p+s*X*27+Z*52,Z,7,22,2)
        m.lens('Light / pearl','chrome',p+s*X*27+Z*67,9,9,9,n=12)
        for f in (-1,1):
            m.box('Post / clevis','#90959d',(s*74,0,631+75*f),(77,41,14),3)
            m.disc('Wing / pin','chrome',(s*94,0,631+67*f),Z,12,34,2)


from fleet import *
TOWERS=[('Red',-1,1,'ruby'),('Blue',1,-1,'#393ab4'),('Black',-1,-1,'black'),('Silver',1,1,'nickel')]
CHAPTERS=[(0,'收翼待机'),(.65,'红蓝升柱'),(1.51,'黑银升柱'),(2.86,'展开双翼'),
          (4.78,'转向场内'),(6.38,'边界合拢'),(7.6,'锁定四角')]
def build(m):
    for label,_,_,c in TOWERS:
        m.bone(label,'Master',O,Z*352)
        pole(m)
        m.bone(label+'.Piston',label,Z*631,Z*819)
        head(m,c)
        for s in (-1,1):
            m.bone(label+side(s),label+'.Piston',(s*94,0,631),(s*599,0,631))
            gate(m,s)

def pose(m,t):
    for j,(label,x,y,c) in enumerate(TOWERS):
        a=t-.39*j
        raised=e(a,.65,2.22)
        unlock=e(a,2.86,4.58)
        lock=e(t,4.78,7.17)
        yaw=degrees(atan2(x,-y))
        m.place(label,V((571*x,571*y,0)),rz(yaw))
        m.move(label+'.Piston',Z*(-153*(1-raised)+8*bump(a,2.01,2.46)+6*bump(t,7.29,7.75)))
        for s in (-1,1):
            angle=84-67*unlock+35.6*lock
            m.move(label+side(s),rot=rz(s*angle))

def camera_angles(t):
    return 29-58*e(t,0,5.3)+54*e(t,5.3,10),26+21*e(t,.18,4.68)+10*e(t,4.82,7.25)-32*e(t,7.43,10)

