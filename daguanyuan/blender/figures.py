"""Dress individualized MakeHuman head sculpts with fitted Qing-period garments."""
from pathlib import Path
import math, random
import numpy as np
from meshwork import *
from hands import fitted_hand
from hair_fit import fit_hair
from cast_portraits import SILKS, reconstructed_figure
from portrait import GOWNS, sculpt, fit_features, face_tree, brows, dress_hair

def sleeve(mesh, shoulder, elbow, wrist, cloth, trim, textile):
    """Drape a continuous sleeve over the bend of the arm, with gathering at the cuff."""
    control_a=V((math.copysign(.241,shoulder.x),shoulder.y+.003,1.327))
    control_b=elbow.lerp(wrist,.04)
    control_b.z-=.047
    rows=[]
    for j in range(17):
        t=j/16
        u=1-t
        center=u**3*shoulder+3*u*u*t*control_a+3*u*t*t*control_b+t**3*wrist
        tangent=(u*u*(control_a-shoulder)+2*u*t*(control_b-control_a)+t*t*(wrist-control_b)).normalized()
        side=tangent.cross(V((0,1,0))).normalized()
        across=tangent.cross(side)
        radius=.059+.015*math.sin(math.pi*t)+.018*t**3
        row=[]
        for k in range(28):
            a=TAU*k/28
            fold=1+.040*math.cos(6*a+2*t)+.035*math.sin(19*t+2*a)*math.sin(math.pi*t)
            pos=center+radius*fold*(side*math.cos(a)+across*math.sin(a))
            pos.z-=.026*(1+math.sin(a))*.5*math.sin(math.pi*t)
            row.append(pos)
        rows.append(row)
    rings(mesh,rows,cloth,textile)
    cuff=[]
    for row in rows[13:16]:
        center=sum(row,V((0,0,0)))/len(row)
        cuff.append([p+(p-center)*.018 for p in row])
    rings(mesh,cuff,trim,"costume",caps=False)

def personal_item(mesh, ident, left, right):
    """Hand-held objects and the stone worn at Baoyu's collar are independently modeled."""
    if ident=="daiyu":
        p=left+V((.002,-.017,.002))
        rows=[]
        for j in range(7):
            t=j/6
            row=[]
            for k in range(9):
                u=k/8
                row.append(p+V(((u-.5)*(.032+.083*t),-.015*t+.009*math.sin(8*u+4*t)*t,
                                 -.16*t+.018*math.cos(5*u)*t)))
            rows.append(row)
        faces=[(j*9+i,j*9+i+1,(j+1)*9+i+1,(j+1)*9+i) for j in range(6) for i in range(8)]
        mesh.part([v for row in rows for v in row],faces,0xcacfc3,"silk",True)
        tube(mesh,rows[-1],[.0018]*9,0x899b91,"costume",5)
    if ident in ("baochai","xiangyun"):
        p=right+V((0,-.018,0));tip=p+V((.041,-.012,.22))
        tube(mesh,[p-UP*.029,tip],[.0047,.0032],0x705039,"wood",7)
        outline=[tip+V((.081*math.cos(TAU*i/40),-.006,.091*math.sin(TAU*i/40))) for i in range(40)]
        mesh.part([tip]+outline,[(0,i+1,(i+1)%40+1) for i in range(40)],0xe3d5b5,"fan-paper",True)
        for twig in range(3):
            line=[]
            for j in range(17):
                t=j/16
                q=tip+V((-.051+.064*t+twig*.009*t,-.007,-.056+(.082-twig*.011)*t+.012*math.sin(4*t+twig)*t))
                line.append(q)
                if j in (5,10,14):
                    petal=0xad7f7c if ident=="xiangyun" else 0x859177
                    for pet in range(5):
                        ang=pet*TAU/5
                        ellipsoid(mesh,q+V((.003*math.cos(ang),-.001,.003*math.sin(ang))),(.0027,.0006,.0022),petal,"silk-petal",9,5)
            tube(mesh,line,[.0014*(1-j/21) for j in range(17)],0x766b54,"costume",5)
        tube(mesh,outline+[outline[0]],[.0022]*41,0x977d56,"costume",6)
        tube(mesh,[p-UP*.030,p+V((.011,0,-.081)),p+V((.007,0,-.132))],[.0022,.002,.006],0x8d6767,"costume",6)
    if ident=="baoyu":
        tube(mesh,[(-.047,-.066,1.37),(-.030,-.122,1.29),(0,-.130,1.22),(.037,-.11,1.29),(.048,-.067,1.37)],
             [.002]*5,0xab5744,"costume",6)
        ellipsoid(mesh,(0,-.133,1.205),(.018,.005,.027),0xb1bc92,"stone",n=20)

def anatomy_sources(directory):
    points=[]; groups={}; current=None; texcoords=[]; body_uv=[]; group=""
    for line in (directory/"base.obj").read_text().splitlines():
        words=line.split()
        if not words: continue
        if words[0]=="v": points.append(list(map(float,words[1:4])))
        if words[0]=="vt": texcoords.append(tuple(map(float,words[1:3])))
        if words[0]=="g":
            group=words[1]
            current=groups.setdefault(words[1],[])
        if words[0]=="f":
            current.append([int(w.split("/")[0])-1 for w in words[1:]])
            if group=="body": body_uv.append([texcoords[int(w.split("/")[1])-1] for w in words[1:]])
    targets={}
    for sex in ("female","male"):
        for age in ("young","old"):
            xyz=np.array(points)
            for line in (directory/f"{sex}-{age}.target").read_text().splitlines():
                if line and line[0].isdigit():
                    idx,*vec=line.split(); xyz[int(idx)]+=np.array(vec,dtype=float)
            targets[sex,age]=xyz
    return np.array(points),groups,targets,body_uv

def figure(spec,sources):
    ident=spec.get("id",spec.get("key")); kind=spec["kind"]; o=spec["o"]
    if ident in SILKS:
        return reconstructed_figure(spec)
    rng=random.Random(sum(map(ord,ident)))
    female=kind in ("nu","po","zhu") or ident=="miaoyu"
    elder=ident in ("jiamu_ren","pozi","jiazheng","wangfuren")
    original,groups,targets,body_uv=sources
    xyz=sculpt(targets["female" if female else "male","old" if elder else "young"],ident)
    headids=[k for k,f in enumerate(groups["body"]) if all(original[i,1]>4.35 and (original[i,1]>6.06 or abs(original[i,0])<.87) for i in f)]
    headfaces=[groups["body"][k] for k in headids]
    used=sorted({i for face in headfaces for i in face})
    ids={k:i for i,k in enumerate(used)}
    top=xyz[used,1].max()
    scale=.102 if female else .109
    width=rng.uniform(.96,1.04); depth=rng.uniform(.95,1.05)
    def to_head(p):
        return V((float(p[0])*scale*width,-(float(p[2])-.46)*scale*depth,1.64+(float(p[1])-top)*scale))
    def center(group):return xyz[np.unique(np.array(groups[group]).flatten())].mean(0)
    m=Mesh(); skin=0xd5ac91 if female else 0xc89c81
    hair=o.get("hair",0x35302d); robe=o["robe"]; skirt=o.get("skirt",o.get("pants",o.get("gua",robe)))
    trim=o.get("trim",0xc6af81 if not female else 0xd8cdb3)
    if ident in GOWNS:
        robe,skirt,trim = GOWNS[ident]
    head=fit_features([to_head(xyz[i]) for i in used],ident)
    for q in head:
        # Keep the low cervical surface tucked inside the raised collar all the way around.
        blend=max(0,min(1,((1.428 if female else 1.399)-q.z)/.033))
        radius=math.hypot(q.x/.053,(q.y-.002)/.049)
        if radius>1 and blend:
            factor=1+blend*(1/radius-1)
            q.x*=factor; q.y=.002+(q.y-.002)*factor
    faces=[tuple(ids[i] for i in face) for face in headfaces]
    tree=face_tree(head,faces)
    # Warm the centres of the cheeks without baking light into the complexion.
    colours=[]
    for x,y,z in head:
        blush=math.exp(-((abs(x)-.045)/.025)**2-((z-(1.503 if female else 1.490))/.023)**2) if y<-.035 else 0
        colours.append((.977,.966-.054*blush,.952-.049*blush))
    eyes=[]
    face_key=ident if ident in GOWNS else ("female" if female else "male")
    m.part(head,faces,0xffffff,"face-"+face_key,True,colors=colours)
    for i,k in enumerate(headids): m.uvs[i]=body_uv[k]
    for sign,key in ((1,"joint-l-eye"),(-1,"joint-r-eye")):
        eye=fit_features([to_head(center(key))],ident)[0]; eyes.append(eye); rad=.0131
        ellipsoid(m,eye,(rad,rad,rad*.97),0xd7c9b9,"sclera",28,14)
        iris=eye+V((0,-.0119,-.0008))
        vertices=[iris+V((0,-.0023,0))];uv=[(.5,.5)]
        for i in range(40):
            a=TAU*i/40;cx=math.cos(a);cz=math.sin(a)
            vertices.append(iris+V((.0063*cx,-.00035,.0063*cz)));uv.append((.5+.497*cx,.5+.497*cz))
        m.part(vertices,[(0,i+1,(i+1)%40+1) for i in range(40)],0xffffff,"iris-detail",True,uv=uv)
        ellipsoid(m,iris+V((-.0017,-.00265,.0022)),(.00115,.00048,.00108),0xf1e8d5,"pearl",12,6)
    if ident in GOWNS:
        fit_hair(m,xyz,to_head,ident)
    else:
        brows(m,tree,eyes,ident,female)
    dress_hair(m,tree,eyes,ident,female,hair)
    if not female and ident!="baoyu" and kind=="guan":
        lathe(m,(0,.004,1.557),[(0,.084,.096),(.016,.087,.099),(.05,.071,.079),(.085,.022,.025)],hair,"costume",24)
        ellipsoid(m,(0,.004,1.65),(.014,.014,.014),0x945042)
    elif not female and ident!="baoyu":
        tube(m,[(0,.075,1.56),(.014,.102,1.43),(-.01,.13,1.27),(.02,.13,1.12)],[.022,.017,.012,.004],hair,"costume",8)

    short=kind in ("gong","si")
    for s in (-1,1):
        ellipsoid(m,(s*.086,-.035,.068),(.060,.117,.044),0x383631,n=18)
        if short:
            lathe(m,(s*.085,0,0),[(.09,.057,.07),(.19,.06,.064),(.38,.092,.096),(.72,.097,.10),(.82,.089,.09)],skirt,"costume",28,fold=.05,pleats=5)
    if not short:
        profile=[(.105,.258,.171),(.135,.26,.173),(.34,.234,.16),(.59,.195,.135),(.83,.155,.115),(1.00,.142,.112)]
        lathe(m,(0,0,0),profile,skirt,"costume",64,fold=.083 if female else .034,pleats=16)
        lathe(m,(0,0,0),[(.119,.261,.176),(.132,.263,.177)],trim,"costume",64,fold=.083 if female else .034,pleats=16)
        if spec.get("id") and female:
            hem=[];uv=[]
            for j in range(2):
                for i in range(97):
                    a=TAU*i/96; fold=1+.083*math.cos(16*a+.11)
                    hem.append((math.cos(a)*(.262-j*.004)*fold,math.sin(a)*(.175-j*.002)*fold,.14+j*.040))
                    uv.append((i/8,j))
            m.part(hem,[(i,i+1,98+i,97+i) for i in range(96)],shade(skirt,1.20),"brocade",True,uv=uv)

    bottom=.76 if female or short else .91
    fabric=robe if ident in GOWNS else (o.get("gua",robe) if kind=="guan" else robe)
    coat="robe-damask" if ident in GOWNS else "costume"
    lathe(m,(0,0,0),[(bottom,.19,.137),(bottom+.025,.19,.139),(.96,.151,.117),(1.12,.163,.123),(1.25,.18,.117),(1.33,.16,.094),(1.37,.064,.059)],fabric,coat,48,fold=.016,pleats=8)
    lathe(m,(0,-.003,0),[(1.330,.079,.070),(1.358,.074,.065),(1.391,.064,.059)],shade(fabric,.86),coat,40)
    lathe(m,(0,-.003,0),[(1.386,.065,.059),(1.393,.064,.058)],trim,"costume",40)
    if ident in GOWNS:
        profile=[(bottom,.19,.137),(.96,.151,.117),(1.12,.163,.123),(1.25,.18,.117),(1.33,.16,.094),(1.37,.064,.059)]
        path=[(-.042,1.357),(-.019,1.334),(.032,1.298),(.083,1.255),(.122,1.211),
              (.143,1.152),(.141,1.060),(.134,.966),(.147,bottom+.012)]
        rows=[]
        for j in range(len(path)-1):
            x0,z0=path[j]; x1,z1=path[j+1]
            for k in range(7):
                t=k/7
                x=x0+(x1-x0)*t;z=z0+(z1-z0)*t
                rx=np.interp(z,[v[0] for v in profile],[v[1] for v in profile])
                ry=np.interp(z,[v[0] for v in profile],[v[2] for v in profile])
                row=[]
                for delta in (-.008,.008):
                    px=x+delta
                    row.append((px,-ry*math.sqrt(max(.02,1-(px/rx)**2))-.0038,z))
                rows.append(row)
        pts=[pt for row in rows for pt in row]
        uv=[(i/14,k) for i in range(len(rows)) for k in range(2)]
        m.part(pts,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(len(rows)-1)],trim,"brocade",True,uv=uv)
        tube(m,[row[0] for row in rows],[.0016]*len(rows),shade(trim,.81),"costume",6)
    else:
        tube(m,[(-.04,-.067,1.372),(.036,-.11,1.29),(.104,-.097,1.23),(.147,-.056,1.20)],[.005,.004,.004,.003],trim,"costume",6)
    hands=[]
    for s in (-1,1):
        p=V((s*.085,-.002,1.277)); elbow=V((s*.212,.009,1.082))
        wrist=V((s*(.084 if female else .20),-.145 if female else -.061,.989 if female else .915))
        if female and s==1:
            wrist+=V((-.035,-.017,.033 if ident not in ("baochai","xiangyun") else .090))
        if ident=="baoyu" and s==1:
            wrist=V((.097,-.193,1.08))
        elif ident=="tanchun" and s==-1:
            wrist=V((-.156,-.203,1.055))
        elif ident=="daiyu" and s==-1:
            wrist=V((-.060,-.154,1.032))
        direction=(wrist-elbow).normalized()
        sleeve(m,p,elbow,wrist,fabric,trim,coat)
        if ident in GOWNS:
            hands.append(fitted_hand(m,xyz,groups,body_uv,s,wrist,direction,"face-"+face_key))
        else:
            palm=wrist+direction*.044
            hands.append(palm)
            ellipsoid(m,palm,(.025,.024,.037),skin,n=12)
            for k in range(4):
                q=palm+V(((k-1.5)*.010,-.004,-.016))
                tube(m,[q,q+direction*.025,q+direction*.035-UP*.007],[.006,.005,.0038],skin,"costume",6)
    personal_item(m,ident,*hands)
    for j in range(4):
        p=V((.131,-.078,1.20-j*.064))
        tube(m,[p,p+V((.022,.014,0))],[.0028,.003],trim,"costume",5)
        ellipsoid(m,p,(.005,.005,.004),trim,n=8,stacks=5)
    if not short and kind!="dao":
        sash=o.get("cape",shade(robe,.78))
        lathe(m,(0,-.002,0),[(.932,.159,.124),(.94,.159,.124),(.982,.153,.119)],sash,"costume",36)
        for k in range(2):
            pp=[(.087+k*.027,-.116,.948),(.112+k*.023,-.151,.81),(.084+k*.046,-.162,.66-k*.035)]
            pts=[(x+side*.016,y,z) for x,y,z in pp for side in (-1,1)]
            m.part(pts,[(0,1,3,2),(2,3,5,4)],sash,"costume",True)
    # Brocaded sprays ascend one side of the jacket, using individually couched petals.
    if kind=="zhu" or ident=="baoyu":
        for j in range(7):
            a=j*.98; p=V((-.091+.026*math.sin(a),-.113,1.015+j*.034))
            for l in range(5):
                t=TAU*l/5
                ellipsoid(m,p+V((.006*math.cos(t),-.003,.006*math.sin(t))),(.0041,.002,.0047),trim,n=6,stacks=4)
    factor=o.get("h",1.66)/1.66
    m.v=[(x*factor,y*factor,z*factor) for x,y,z in m.v]
    return m
