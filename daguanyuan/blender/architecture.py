"""Fabricate the timber frame, masonry, window joinery, and curved ceramic roofs."""
import math, random
from meshwork import *
from ornaments import hanging_lamp, tracery

def from_web(p): return (p[0],-p[2],p[1])

def member(m,record):
    if record[0]=="Quad":
        _,mat,color,points,uv=record
        p=[from_web(k) for k in points]
        normal=(V(p[1])-V(p[0])).cross(V(p[2])-V(p[0]))
        m.part(p,[(0,1,2,3) if normal.z>=0 else (3,2,1,0)],color,mat,uv=uv)
        return
    kind,ch,c,pos,q,d,scale,offset,mode=record
    x,y,z,w=q
    m.transform=Matrix.Translation(from_web(pos)) @ Quaternion((w,x,-z,y)).to_matrix().to_4x4()
    if kind=="Box":
        # Painted beams have their own UV repeat. Structural wood keeps metre-scale grain.
        if ch in ("hexi","sushi","xuanzi"):
            box(m,d[0],d[2],d[1],0x4d665e,"wood")
            for side in (-1,1):
                a,b,h=d[0]/2,-side*(d[2]/2+.002),d[1]/2
                pts=[(-a,b,-h),(a,b,-h),(a,b,h),(-a,b,h)]
                face=(0,1,2,3) if side==1 else (3,2,1,0)
                m.part(pts,[face],0xffffff,ch,uv=[(0,0),(1,0),(1,1),(0,1)])
        else:
            if c==0xc2a04e and ch=="flat": ch="brass"
            box(m,d[0],d[2],d[1],c,ch,bevel=.025 if max(d)>.25 else .004)
    elif kind in ("Cylinder","Cone"):
        sx,h,sz,rt,rb=d
        rad=max(rt,rb)*max(sx,sz)
        n=20 if rad>.18 else 12 if rad>.058 else 8
        lip=min(h*.07,.032)
        profile=[(-h/2,rb*sx*.95,rb*sz*.95),(-h/2+lip,rb*sx,rb*sz),
                 (h/2-lip,rt*sx,rt*sz),(h/2,max(.001,rt*sx*.96),max(.001,rt*sz*.96))]
        if ch=="stone" and h<rad*1.1:
            profile=[(-h/2,rb*sx,rb*sz),(-h*.3,rb*sx,rb*sz),(-h*.19,rb*sx*.90,rb*sz*.90),
                     (0,rb*sx*.92,rb*sz*.92),(h*.25,rt*sx,rt*sz),(h/2,rt*sx*.92,rt*sz*.92)]
        lathe(m,(0,0,0),profile,c,ch,n)
    elif kind=="Sphere": ellipsoid(m,(0,0,0),(d[0],d[2],d[1]),c,ch,14,8)
    elif kind=="Torus":
        path=[(d[0]*math.cos(i*TAU/20),0,d[0]*math.sin(i*TAU/20)) for i in range(21)]
        tube(m,path,[d[1]]*21,c,"brass",7)
    elif kind=="Plane":
        a,h=d[0]/2,d[1]/2
        if ch in ("lattice","ice","zhiling","tortoise"):
            panel=math.floor(pos[0]/7.3)+3*math.floor(pos[2]/6.9)
            m.part([(-a,.035,-h),(a,.035,-h),(a,.035,h),(-a,.035,h)],[(0,1,2,3)],0xd2c9ad,"window-dim" if panel%5<2 else "window-paper",
                   uv=[(0,0),(1,0),(1,1),(0,1)])
            orig=m.transform
            def rail(xx,zz,ww,hh):
                m.transform=orig @ Matrix.Translation((xx,0,zz))
                box(m,ww,.045,hh,0x674737,"wood",.004)
            for xx in (-a+.025,a-.025):rail(xx,0,.05,2*h)
            for zz in (-h+.025,h-.025):rail(0,zz,2*a,.05)
            if ch in ("tortoise","ice"):
                m.transform=orig
                tracery(m,a-.018,h-.018,ch,round(pos[0]*235+pos[2]*193+pos[1]*113))
            else:
                nx=max(1,round(a*2/.18)); nz=max(1,round(h*2/.37))
                for i in range(1,nx): rail(-a+i*2*a/nx,0,.022,2*h)
                for j in range(1,nz):
                    zz=-h+j*2*h/nz
                    if ch=="zhiling" and j%3: continue
                    rail(0,zz,2*a,.025)
                    if j%2==1 and ch!="zhiling": rail(0,zz+.062,2*a,.018)
            m.transform=orig
        else:
            sx,sy=scale or (1,1); ox,oy=offset or (0,0)
            m.part([(-a,0,-h),(a,0,-h),(a,0,h),(-a,0,h)],[(0,1,2,3)],c,ch,
                   uv=[(ox,oy),(ox+sx,oy),(ox+sx,oy+sy),(ox,oy+sy)])
    else: raise ValueError(kind)
    m.transform=IDENTITY

def roof(m,o):
    m.transform=place(o["x"],-o["z"],o["y"],o.get("rot",0))
    typ=o["type"]; ch=o["ch"]; thatch=ch=="thatch"
    A=o["w"]/2+(0 if typ=="yingshan" else o["eave"]); B=o["d"]/2+o["eave"]; H=o["h"]
    rank=o.get("rank",3)
    c=o["color"]; hip=typ in ("wudian","xieshan","zanjian")
    lift=o.get("lift") if o.get("lift") is not None else (.87 if hip else .36 if typ=="juanpeng" else .14)
    hipend= .48 if typ=="xieshan" else 1 if hip else 0
    sides=o.get("zanSides",4) if typ=="zanjian" else 4
    if sides==4: corners=[(-A,-B),(A,-B),(A,B),(-A,B)]
    else: corners=[(A*math.cos((i+.5)*TAU/sides),B*math.sin((i+.5)*TAU/sides)) for i in range(sides)]
    def point(edge,u,t):
        p=corners[edge]; q=corners[(edge+1)%sides]
        x=p[0]*(1-u)+q[0]*u; y=p[1]*(1-u)+q[1]*u
        sx=(1-t if typ=="zanjian" else 1-min(t,hipend)*min(.98,B/A))
        sy=1-t
        z=H*(math.sin(t*math.pi/2)**1.52 if typ=="juanpeng" else t**1.5)
        z+=lift*max(0,(abs(2*u-1)-.45)/.55)**2*(1-t)**2
        return V((x*sx,y*sy,z))
    for edge in range(sides):
        side=sides==4 and edge%2==1
        if side and not hip: continue
        maxt=hipend if side and typ=="xieshan" else 1
        p0=point(edge,0,0); p1=point(edge,1,0)
        width=(p1-p0).length
        rows=max(4,round(width/(.29 if not thatch else .14)))
        cuts=7 if not thatch else 4
        verts=[]; faces=[]; colors=[]; uvs=[]
        # Alternating concave pans and convex cover tiles, including their visible end-grain.
        for j in range(cuts+1):
            t=j/cuts*maxt
            for i in range(rows*4+1):
                u=i/(rows*4); p=point(edge,u,t)
                relief=(.082 if not thatch else .047)*[.06,.12,1,.12][i%4]*(1-.35*t)
                p.z+=relief
                verts.append(p); colors.append(shade(c,(.92+.07*math.sin((i//4)*8.38+edge))*(.96+.04*(i%4==2))))
                uvs.append((i/4,j/cuts*B/.35))
                if j and i:
                    k=len(verts)-1; n=rows*4+1
                    faces.append((k-n-1,k-n,k,k-1))
        m.part(verts,faces,c,ch,False,uv=uvs,colors=colors)
        # Board sheathing follows the entire slope and closes the shell when seen from below.
        boarding=[]; underside=[]
        strips=max(4,round(width/1.4))
        for j in range(cuts+1):
            for i in range(strips+1):
                boarding.append(point(edge,i/strips,j/cuts*maxt)-UP*.14)
                if i and j:
                    k=len(boarding)-1;n=strips+1
                    underside.append((k-1,k,k-n,k-n-1))
        m.part(boarding,underside,0x77583e,"wood")
        eave=[point(edge,i/rows,0) for i in range(rows+1)]
        # Board under each eave and exposed rafter tails.
        m.part([q+UP*z for q in eave for z in (0,-.14)],
               [(2*i,2*i+1,2*i+3,2*i+2) for i in range(rows)],0x584331,"wood")
        inner=[V((q.x*.77,q.y*.77,q.z+.12)) for q in eave]
        m.part([p for pair in zip(eave,inner) for p in pair],
               [(2*i,2*i+1,2*i+3,2*i+2) for i in range(rows)],0x594938,"wood")
        for i in range(rows):
            pt=point(edge,(i+.5)/rows,0)
            direction=(point(edge,(i+.5)/rows,.07)-pt).normalized()
            tube(m,[pt-direction*.045,pt+direction*.23],[.078,.081],shade(c,.86),ch,8)
            if not thatch and rank<=3:
                side=direction.cross(UP).normalized(); vertical=side.cross(direction)
                center=pt-direction*.050
                uv=[(.5+.49*math.cos(k*TAU/12),.5+.49*math.sin(k*TAU/12)) for k in range(12)]
                seal=[center+.151*((u-.5)*side+(v-.5)*vertical) for u,v in uv]
                m.part(seal,[tuple(range(12))],shade(c,1.22),"eave-seal",uv=uv)
            if i%2==0:
                tube(m,[pt-UP*.15,pt+direction*.88-UP*.19],[.073,.082],0x8a6042,"wood",7)
        if hip:
            path=[point(edge,0,j/10*maxt)+UP*.095 for j in range(11)]
            tube(m,path,[.125]*11,shade(c,1.08),ch,8)
    # Continuous roof boarding, soffit fascia and bearing purlins under the tile envelope.
    if sides==4:
        base=m.transform; deck=[]
        for i,(xx,yy) in enumerate(corners):
            deck.append((xx*.81,yy*.81,-.19))
        m.part(deck,[(3,2,1,0)],0x76543c,"wood")
        for sign in (-1,1):
            m.transform=base@Matrix.Translation((0,sign*B*.79,-.19))
            box(m,A*1.65,.21,.36,0x674936,"wood")
            m.transform=base@Matrix.Translation((sign*A*.79,0,-.20))
            box(m,.22,B*1.65,.34,0x674936,"wood")
        m.transform=base
        for j in range(max(3,round(A/1.8))):
            xx=-A*.72+1.44*A*j/(max(3,round(A/1.8))-1)
            m.transform=base@Matrix.Translation((xx,0,-.19))
            box(m,.19,B*1.68,.24,0x70503c,"wood")
        m.transform=base
    if not thatch and ((o["w"]>=10 and o["d"]>=5 and rank<=3) or typ=="zanjian"):
        for sign in (-1,1):
            hook=V((sign*min(o["w"]*.32,6.7),-o["d"]*.50-.30,-.27))
            hanging_lamp(m,hook,rank<=2)
    m.transform=place(o["x"],-o["z"],o["y"],o.get("rot",0))
    top=point(0,0,1); end=point(0,1,1)
    if typ=="zanjian":
        lathe(m,(0,0,H),[(0,.19,.19),(.11,.28,.28),(.29,.19,.19),(.40,.085,.085),(.65,.014,.014)],0xad9354,"brass",18)
    else:
        tube(m,[top-UP*.012,end-UP*.012],[.17,.17],c,ch,12)
        if typ not in ("wudian",):
            start=hipend if typ=="xieshan" else 0
            for sign in (-1,1):
                x=sign*(A*(1-min(start,hipend)*min(.98,B/A))-.10)
                pts=[(x,(1-t)*B*sg,H*(math.sin(t*math.pi/2)**1.52 if typ=="juanpeng" else t**1.5)-.052)
                     for sg in (-1,1) for t in ([start+(1-start)*j/8 for j in range(9)] if sg==-1 else [start+(1-start)*j/8 for j in range(7,-1,-1)])]
                for j in range(len(pts)-1):
                    u,v=pts[j:j+2]; bottom=H*start**1.5-.26
                    face=[(x,u[1],bottom),(x,v[1],bottom),v,u]
                    m.part(face,[(0,1,2,3) if sign==1 else (3,2,1,0)],o.get("gableColor",0xcec9bc),o.get("gableCh","plaster"))
        if rank<=2 and typ!="juanpeng":
            for sign in (-1,1):
                p=top if sign==-1 else end
                tube(m,[p,p+V((sign*.12,0,.35)),p+V((sign*.23,0,.68)),p+V((sign*.12,0,.93)),p+V((-sign*.19,0,.99))],
                     [.25,.27,.22,.11,.017],c,ch,10)
                for j in range(4):
                    q=p+V((sign*.12,0,.17+j*.13))
                    tube(m,[q,q+V((-sign*.40,0,.16))],[.08,.015],shade(c,1.18),ch,6)
    m.transform=IDENTITY

def guardian():
    m=Mesh(); c=0xb9b4a3
    lathe(m,(0,0,0),[(0,.84,.69),(.11,.84,.69),(.18,.72,.59),(.29,.67,.55),(.53,.69,.58),(.60,.82,.67),(.71,.81,.67)],c,"stone",8)
    for p,r in [((0,.08,1.23),(.49,.44,.62)),((0,-.11,1.65),(.41,.37,.46)),((0,-.17,1.98),(.43,.38,.37)),
                ((0,-.48,1.88),(.29,.17,.13)),((0,-.50,2.01),(.24,.18,.12)),((0,-.63,2.08),(.12,.09,.07))]:
        ellipsoid(m,p,r,c,"stone")
    for s in (-1,1):
        ellipsoid(m,(s*.32,.13,1.03),(.26,.31,.28),c,"stone")
        tube(m,[(s*.25,-.15,1.55),(s*.28,-.34,1.16),(s*.30,-.45,.83)],[.18,.13,.105],c,"stone",12)
        ellipsoid(m,(s*.30,-.49,.81),(.16,.21,.1),c,"stone")
        ellipsoid(m,(s*.19,-.49,2.14),(.088,.058,.067),0x79786b,"stone")
        ellipsoid(m,(s*.36,-.13,2.23),(.12,.10,.16),c,"stone")
    for j in range(4):
        for i in range(11):
            a=i*TAU/11+.25*j
            if math.sin(a)<-.34 and j<3: continue
            p=V((.38*math.cos(a),-.16+.31*math.sin(a),1.72+j*.16))
            ellipsoid(m,p,(.102,.095,.112),shade(c,.92+.025*j),"stone",9,6)
    return m
