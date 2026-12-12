"""Garden specimens, with shared branch structure for the near and distant meshes."""
import math, random
from meshwork import *
from herbarium import scanned
from pathlib import Path
CACHE=Path(__file__).resolve().parents[1]/"build/garden"

FOLIAGE = {
    "huai":(0x52703e, .82), "gui":(0x375536,.55), "yu":(0x667946,.78),
    "sang":(0x778844,.94), "jin":(0x70814c,.72), "zhe":(0x536d40,.73),
    "hai":(0x5e7548,.77),"mei":(0x626f46,.59),"tao":(0x76874e,.72),
    "xing":(0x82905d,.69),"li":(0x586f42,.68),
}
FLOWER = {"mei":0xb94d67,"hai":0xeaaab2,"tao":0xe7a2ae,"xing":0xf1d6c8,"li":0xf0ecdf}
def radial(a): return V((math.cos(a),math.sin(a),0))

def leaf(m,p,d,length,width,drop,color,low=False):
    direction=V(d).normalized()
    side=direction.cross(UP)
    if side.length<.001: side=V((1,0,0))
    side.normalize()
    p=V(p)
    mid=p+direction*length*.48
    tip=p+direction*length-UP*drop
    if low:
        m.part([p,mid-side*width,tip,mid+side*width],[(0,1,2,3)],color,"folium",True,
               uv=[(.5,0),(0,.5),(.5,1),(1,.5)])
        return
    # Arched midrib, asymmetric shoulders and a gently rolled tip catch the grazing light.
    verts=[p];uv=[(.5,0)];colors=[shade(color,.70)]
    for t,w in ((.22,.66),(.49,1),(.76,.73)):
        center=p+direction*length*t+UP*(width*.31*math.sin(t*math.pi)-drop*t*t)
        verts.extend([center-side*width*w-UP*width*.12,center+UP*width*.16,
                      center+side*width*w*.90-UP*width*.21])
        uv.extend([(.5-w*.5,t),(.5,t),(.5+w*.5,t)])
        colors.extend(shade(color,v) for v in (.93,1.11,.96))
    verts.append(tip+side*width*.09);uv.append((.5,1));colors.append(shade(color,.89))
    faces=[(0,1,2),(0,2,3),(1,4,5,2),(2,5,6,3),(4,7,8,5),(5,8,9,6),(7,10,8),(8,10,9)]
    m.part(verts,faces,color,"folium",True,uv=uv,colors=colors)

def flower(m,p,r,c,phase,low=False):
    p=V(p)
    for k in range(5):
        a=phase+k*TAU/5
        d=radial(a); s=radial(a+math.pi/2)
        end=p+d*r+UP*r*(.36+.12*math.sin(a))
        v=[p,p+d*r*.52+s*r*.39+UP*r*.13,end+s*r*.18,end-s*r*.18,p+d*r*.52-s*r*.39+UP*r*.13]
        m.part(v,[(0,1,2,3,4)],c,"botany",True,colors=[shade(c,f) for f in (.7,1,1.08,1.06,.98)])
    if not low:
        m.part([p+UP*r*.14+radial(a*TAU/6)*r*.24 for a in range(6)],[tuple(range(6))],0xe4b657,"botany")

def canopy(m,r,kind,low):
    pine=kind=="song"; willow=kind=="liu"
    c,spread=FOLIAGE.get(kind,(0x536f40,.9))
    h=(8.8 if pine else 7.5 if willow else 4.4 if kind in FLOWER or kind=="gui" else 7.7)*r.uniform(.93,1.12)
    crown=h*(.50 if pine else .48)
    trunk=[V((0,0,0)),V((.06,-.05,h*.23)),V((-.18,.14,h*.42)),V((.21,.1,h*.69)),V((.10,.15,h*.92))]
    bark=0x685a48 if kind!="mei" else 0x57483f
    if low:
        tube(m,trunk,[h*.043,h*.032,h*.025,h*.015,h*.003],bark,"bark",n=8)
    else:
        rows=[];colors=[]
        for p,rad,flare in [(trunk[0]-UP*.035,.055,.21),(trunk[0]+UP*.18,.046,.17),
                             (trunk[0].lerp(trunk[1],.28),.037,.067),(trunk[1],.032,.045),
                             (trunk[2],.025,.04),(trunk[3],.015,.035),(trunk[4],.003,.02)]:
            row=[]
            for k in range(20):
                a=k*TAU/20
                radius=h*rad*(1+flare*math.sin(5*a+p.z*.36)+.038*math.cos(3*a))
                row.append(p+radial(a)*radius)
                colors.append(shade(bark,.84+.13*math.cos(a-.9)+.065*math.sin(5*a+p.z*.35)))
            rows.append(row)
        rings(m,rows,bark,"bark",True,colors=colors)
    for i in range(6):
        d=radial(i*1.05+r.random()*.28)
        tube(m,[d*h*.105-UP*.045,d*h*.07+UP*.025,d*h*.032+UP*.19,UP*h*.11],
             [.012,h*.012,h*.021,h*.021],bark,"bark",n=7)
    cnt=15 if pine else 13
    for i in range(cnt):
        t=i/(cnt-1)
        base=trunk[2].lerp(trunk[-1],t*.91)
        a=i*2.399+r.uniform(-.24,.24)
        d=radial(a)
        span=crown*(1-.76*t)*r.uniform(.75,1.1)*(1 if willow or pine else spread)
        mid=base+d*span*.47+UP*(.05 if pine else h*.10)
        end=base+d*span+UP*(h*(.08 if pine else .24 if willow else .25)+r.uniform(-.3,.3))
        tube(m,[base,mid,end],[h*.017*(1-t*.6),h*.011,h*.003],bark,"bark",n=5)
        for k in range(7):
            u=.31+k*.102
            start=mid.lerp(end,(u-.3)/.72)
            az=a+(-1 if k%2 else 1)*r.uniform(.55,1.48)
            twig=radial(az)
            L=span*.44+r.uniform(.26,.78)
            tip=start+twig*L+UP*(.17 if pine else r.uniform(.15,.78))
            tube(m,[start,tip],[.04,.009],bark,"bark",n=4)
            if willow:
                for strand in range(3):
                    v=tip+radial(az+strand*1.8)*r.uniform(.1,.42)
                    ln=r.uniform(1.2,3.2)*(1-.35*t)
                    side=radial(az+math.pi/2); twist=r.uniform(-1.5,1.5)
                    def strand_at(s):
                        return v+twig*(.17*s+.30*math.sin(s*math.pi))+side*(.17*twist*s*s)-UP*ln*s
                    tube(m,[tip]+[strand_at(j/5) for j in range(6)],
                         [.014,.011,.010,.008,.006,.004,.002],0x77804a,n=4)
                    leaves=max(9,round(ln/.125))
                    for j in range(1,leaves,3 if low else 1):
                        s=j/leaves
                        off=radial(az+(-1)**j*.93+twist*s*1.7)*(.78-.32*s)-UP*(.43+.49*s)
                        leaf(m,strand_at(s),off,.44 if low else .20+.052*math.sin(s*math.pi),
                             .079 if low else .025,.05,shade(0x7d964e,r.uniform(.76,1.16)),low)
            else:
                for j in range(6):
                    v=start.lerp(tip,.36+.125*j)
                    d2=radial(az+(-1)**j*r.uniform(.4,1.52))
                    end2=v+d2*r.uniform(.34,.79)+UP*r.uniform(.09,.33)
                    if not low: tube(m,[v,end2],[.012,.003],bark,n=3)
                    for l in range(6):
                        p=v.lerp(end2,(l+.5)/6)
                        aa=az+l*2.31+r.random()*.8
                        ld=radial(aa)+UP*r.uniform(.03,.65)
                        co=shade(0x4b694b if pine else c,r.uniform(.78,1.31))
                        if low and (j%2 or l%2): continue
                        if pine:
                            for needle in range(4 if not low else 2):
                                dd=radial(aa+needle*.42)+UP*.35
                                leaf(m,p,dd,.39 if not low else .72,.025 if not low else .13,.04,co,True)
                        else:
                            leaf(m,p,ld,.26 if not low else .58,.09 if not low else .21,.085,co,low)
                            if kind in FLOWER and (l+j)%3!=1:
                                flower(m,p+ld*.085,.087 if not low else .18,shade(FLOWER[kind],r.uniform(.9,1.04)),aa,low)
def bamboo(m,r,low):
    h=r.uniform(5.7,7.2); az=r.random()*TAU; d=radial(az); nodes=13
    stalk=[d*(i/nodes)**2*.78+UP*h*i/nodes for i in range(nodes+1)]
    tube(m,stalk,[.080*(1-i/nodes*.88) for i in range(nodes+1)],0x71844f,n=7)
    for i in range(1,nodes):
        p=stalk[i]; rad=.083*(1-i/nodes*.83)
        tube(m,[p-UP*.025,p,p+UP*.02],[rad,rad*1.17,rad],0x89916a,n=7)
        if i<5: continue
        az+=2.4
        for k in range(2):
            dr=radial(az+k*1.55); L=r.uniform(.85,1.65)*(1-(i-5)*.05)
            q=p+dr*L*.58+UP*.57; end=p+dr*L+UP*.53
            tube(m,[p,q,end],[.031,.018,.005],0x71834f,n=4)
            for j in range(6):
                e=q.lerp(end,j/6); v=radial(az+k*1.55+(-1)**j*.83)
                for l in range(4 if not low else 2):
                    leaf(m,e+v*.07*l,v+radial(az+l*1.8)*.5+UP*(.22-l*.09),.44 if not low else .70,.065 if not low else .11,.17,shade(0x527947,r.uniform(.78,1.24)),low)

def undergrowth(m,r,kind,low):
    count={"peony":26,"shrub":38,"vine":6,"rice":20,"meadow":30}.get(kind,18)
    for i in range(count):
        a=i*2.4+r.uniform(-.3,.3); d=radial(a); rr=math.sqrt(r.random())
        base=d*rr*(.24 if kind=="vine" else .54)
        h=r.uniform(.36,.88)*({"rice":1,"peony":1.25,"shrub":1.55,"vine":3.8}.get(kind,.82))
        tip=base+d*(.4 if kind!="vine" else .22)+UP*h
        if kind in ("rice","meadow"):
            leaf(m,base,d*.19+UP,h,.026 if kind=="meadow" else .035,.08,shade(0x718444,r.uniform(.76,1.19)),low)
            if i%4==0:
                tube(m,[base,tip],[.012,.006],0x858c4c,n=3)
                if kind=="meadow": flower(m,tip,.046,0xe9dfc1,a,low)
                else:
                    for j in range(6): leaf(m,tip+d*j*.024-UP*(j/6)**2*.15,d*.5-UP,.072,.023,.02,0xbcaa61,True)
        else:
            mid=base.lerp(tip,.5)+radial(a+.9)*.18
            tube(m,[base,mid,tip],[.028,.016,.006],0x756d4b,n=4)
            for j in range(9 if not low else 5):
                p=mid.lerp(tip,j/(9 if not low else 5)); v=radial(a+j*2.39)
                leaf(m,p,v+UP*.35,.21 if not low else .35,.07 if not low else .12,.06,shade(0x577141,r.uniform(.73,1.21)),low)
            if kind=="peony":
                for size in (1,.68,.38): flower(m,tip+UP*(1-size)*.07,.15*size,shade(0xca8596,.92+.09*size),a+size*4,low)
            if kind=="vine":
                for j in range(10): flower(m,tip-UP*j*.034,.078*(1-j*.057),0xa292b3,a+j,low)

def banana(m,r,low):
    lathe(m,(0,0,0),[(0,.22,.23),(.35,.19,.18),(1.4,.13,.15)],0x879155,"botany",12)
    for i in range(11):
        a=i*2.4; d=radial(a); s=radial(a+1.571); L=r.uniform(1.7,3.0)
        mid=[UP*(1.05+.26*i/11+1.65*math.sin(j/9*2.4))+d*(L*j/9) for j in range(10)]
        tube(m,mid,[.05*(1-j/11) for j in range(10)],0x95a15d,n=5)
        for j in range(1,9):
            w=.44*math.sin(j/9*math.pi)**.68
            for sign in (-1,1):
                p,q=mid[j:j+2]
                m.part([p,q,q+s*sign*w+d*.20-UP*.13,p+s*sign*w+d*.18-UP*.11],[(0,1,2,3)],shade(0x608746,r.uniform(.86,1.16)),"botany",True)
def lotus(m,r,low):
    for i in range(4):
        a=i*2.4; p=radial(a)*r.uniform(.1,.52); h=r.uniform(.08,.52)
        tube(m,[p-UP*.03,p+UP*h],[.017,.012],0x839260,n=5)
        n=18; rows=[]
        for radius in (.008,.13,.35):
            rows.append([p+radial(TAU*j/n)*radius+UP*(h+radius*.35+.035*math.sin(j*2.4)*radius/.35) for j in range(n)])
        rings(m,rows,shade(0x6d956a,r.uniform(.83,1.12)),"botany",True,False)
    tip=V((.18,.14,.85)); tube(m,[(0,0,0),tip],[.022,.013],0x7b9161,n=5)
    for i in range(20):
        a=i*2.4; d=radial(a); s=radial(a+1.571); t=i/20
        m.part([tip,tip+d*(.10-.05*t)+s*.052+UP*.055,tip+d*(.17-.13*t)+UP*(.10+.11*t),tip+d*(.10-.05*t)-s*.052+UP*.055],[(0,1,2),(0,2,3)],shade(0xe3a3ae,1+t*.12),"botany",True)
def plant(kind,variant,low):
    r=random.Random(sum(map(ord,kind))*713+variant*3727)
    m=Mesh()
    if kind=="woodland":
        scanned(m,CACHE,"tree_small_02",0,7.8 if variant else 6.2,source="far" if low else "near")
    elif kind in ("fern","shrub","grasses"):
        source={"fern":"fern_02","shrub":"shrub_03","grasses":"grass_medium_01"}[kind]
        scanned(m,CACHE,source,variant*(4 if kind=="grasses" else 1),{"fern":.69,"shrub":.98,"grasses":.47}[kind])
    elif kind=="zhu": bamboo(m,r,low)
    elif kind=="jiao": banana(m,r,low)
    elif kind=="lotus": lotus(m,r,low)
    elif kind in ("meadow","rice","shrub","peony","vine"): undergrowth(m,r,kind,low)
    else: canopy(m,r,kind,low)
    return m
