"""Carved bracket sets, boarded door leaves and the stone and timber crossings."""
from meshwork import *
from ornaments import bridge_lamp

def solid(m,outline,thickness,color,mat):
    n=len(outline)
    v=[(x,y,z) for y in (-thickness/2,thickness/2) for x,z in outline]
    faces=[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)]
    m.part(v,faces,color,mat)
def bracket(m,o):
    root=place(o["x"],-o["z"],o["y"],o["rot"])
    tiers=o["tiers"]
    for i in range(tiers):
        h=i*.29
        m.transform=root@Matrix.Translation((0,0,h))
        lathe(m,(0,0,0),[(-.13,.22,.22),(-.06,.22,.22),(.02,.31,.31),(.13,.31,.31)],0x4e695d,"wood",4)
        for rot in (0,math.pi/2):
            a=.51+i*.23
            m.transform=root@Matrix.Translation((0,0,h+.12))@Matrix.Rotation(rot,4,"Z")
            outline=[(-a,.20),(-a*.81,.19),(-a*.70,.09),(-a*.47,.065),(-a*.37,.005),
                     (a*.37,.005),(a*.47,.065),(a*.70,.09),(a*.81,.19),(a,.20),
                     (a,.34),(-a,.34)]
            solid(m,outline,.21,0x4b7062 if i%2==0 else 0x4f6462,"wood")
            for s in (-1,1):
                tube(m,[(s*a*.33,-.108,.11),(s*a*.64,-.108,.17),(s*a*.84,-.108,.25)],
                     [.012,.012,.008],0xb89a65,"brass",4)
                lathe(m,(s*a*.83,0,.34),[(0,.12,.12),(.08,.16,.16),(.14,.16,.16)],0x735846,"wood",4)
    m.transform=IDENTITY

def doors(m,o):
    root=place(o["x"],-o["z"],o["y"],o["rot"]); w=o["w"];h=o["h"]
    m.transform=root@Matrix.Translation((0,.06,h*.50));box(m,w,.23,h,0x4a3228,"wood")
    for side in (-1,1):
        cx=side*w*.234
        for j in range(6):
            xx=cx+(j-2.5)*w*.071
            m.transform=root@Matrix.Translation((xx,-.09,h*.47))
            box(m,w*.071-.008,.14,h*.87,shade(0x89392c,.94+.04*math.cos(j*1.7)),"wood",.009)
        for zz in (.10,.79):
            m.transform=root@Matrix.Translation((cx,-.173,h*zz))
            box(m,w*.424,.09,.13,0x762e24,"wood")
        m.transform=root
        for row in range(5):
            for col in range(3):
                ellipsoid(m,(cx+(col-1)*w*.125,-.177,h*(.19+row*.135)),(.049,.032,.049),0xaf8854,"brass",9,5)
        q=V((side*w*.073,-.201,h*.46))
        ellipsoid(m,q,(.097,.044,.122),0x987041,"brass",12,7)
        tube(m,[q+V((.077*math.cos(i*TAU/15),-.047,-.09+.090*math.sin(i*TAU/15))) for i in range(16)],[.013]*16,0x96734c,"brass",7)
    m.transform=IDENTITY

def pier(m,o):
    root=place(o["x"],-o["z"],o["y"],o["rot"]); w=o["w"]
    m.transform=root@Matrix.Translation((0,0,-.18));box(m,w,w,.36,0xb6ab94,"stone")
    # The pavilion sits on the bridge crown. The water pavilion has its own piles.
    if not o["bridge"]:
        for sx in (-1,1):
            for sy in (-1,1):
                m.transform=root
                tube(m,[(sx*w*.38,sy*w*.38,-o["y"]-1.6),(sx*w*.38,sy*w*.38,-.24)],[.26,.23],0x655840,"wood",12)
    m.transform=IDENTITY

def bridge(m,o):
    ax,az=o["a"];bx,bz=o["b"];dx,dz=bx-ax,bz-az
    L=math.hypot(dx,dz); w=o["w"];rise=o["rise"];stone=o["stone"]
    root=place((ax+bx)/2,-(az+bz)/2,0,math.atan2(dx,dz)+math.pi)
    m.transform=root
    mat="stone" if stone else "wood"; color=0xbab5a9 if stone else 0x80664b
    def deck(y):return rise*math.sin(math.pi*(y/L+.5))
    if stone:
        half=L*.355
        def arch(y):return -1.14+(rise+.36)*math.sqrt(max(0,1-(y/half)**2))
        for i in range(48):
            a=L*(i/48-.5);b=L*((i+1)/48-.5)
            for s in (-1,1):
                x=s*w*.5
                vv=[(x,a,arch(a)),(x,b,arch(b)),(x,b,deck(b)-.14),(x,a,deck(a)-.14)]
                m.part(vv,[(0,1,2,3) if s==1 else (3,2,1,0)],0xb4b2a1,"brick")
            m.part([(-w/2,a,arch(a)),(w/2,a,arch(a)),(w/2,b,arch(b)),(-w/2,b,arch(b))],[(3,2,1,0)],color,mat)
        for j in range(28):
            t0=math.pi*(j+.03)/28;t1=math.pi*(j+.97)/28
            for s in (-1,1):
                def rim(t,offset):return (s*(w*.50+.035),math.cos(t)*(half+offset),-1.14+math.sin(t)*(rise+.36+offset))
                vv=[rim(t0,0),rim(t1,0),rim(t1,.26),rim(t0,.26)]
                m.part(vv,[(0,1,2,3) if s==-1 else (3,2,1,0)],shade(color,.90+.09*math.cos(j*1.7)),mat)
    strips=max(10,round(L/(.46 if stone else .29)))
    for j in range(strips):
        a=L*(j/strips-.5);b=L*((j+1)/strips-.5); y=(a+b)/2
        m.transform=root@Matrix.Translation((0,y,deck(y)-.09))@Matrix.Rotation(math.atan2(deck(b)-deck(a),b-a),4,"X")
        box(m,w+.11,L/strips+.015,.18,color,mat,.015)
    m.transform=root
    if w>=3.1:
        for side in (-1,1):
            y=side*(L/2-.83)
            bridge_lamp(m,side*(w/2-.41),y,deck(y))
    n=max(4,round(L/2.1))
    for s in (-1,1):
        x=s*(w/2-.10)
        for j in range(n+1):
            y=L*(j/n-.5);h=deck(y)
            if o["id"]=="qinfang" and abs(y)<3.6: continue
            m.transform=root
            lathe(m,(x,y,h),[(0,.13,.13),(.10,.17,.17),(.18,.115,.115),(.77,.108,.108),(.82,.15,.15),(.91,.145,.145),(.95,.082,.082)],color,mat,8 if stone else 6)
            ellipsoid(m,(x,y,h+.99),(.115,.115,.128),color,mat,n=12,stacks=7)
            if not stone and j%2==0:
                tube(m,[(x,y,-1.7),(x,y,h)],[.155,.13],0x74664b,mat,10)
        for j in range(n):
            a=L*(j/n-.5);b=L*((j+1)/n-.5)
            if o["id"]=="qinfang" and abs((a+b)/2)<3.6:continue
            for zz in (.76,.33):
                m.transform=root
                tube(m,[(x,a,deck(a)+zz),(x,b,deck(b)+zz)],[.063,.063],color,mat,8)
            for k in (1,2,3):
                y=a+(b-a)*k/4
                lathe(m,(x,y,deck(y)),[(.34,.040,.040),(.45,.069,.069),(.52,.057,.057),(.68,.032,.032),(.75,.045,.045)],color,mat,8)
    m.transform=IDENTITY
DETAILS={"bracket":bracket,"doors":doors,"bridge":bridge,"pier":pier}
