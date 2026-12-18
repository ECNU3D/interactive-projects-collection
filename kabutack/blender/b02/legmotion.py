"""B02 leg choreography in millimetres. Only the animated copy uses split sleeves."""
from math import sqrt
from mathutils import Vector as V, Matrix as Mat
if __package__:
    from .legs02 import PIVOTS, span
else:
    from legs02 import PIVOTS, span

I=Mat.Identity(3)
Z=V((0,0,1))
N,S=([V(PIVOTS[h][name]) for name in ('Thigh','Shin','Foot')] for h in (False,True))
HINGE=(N[0].z,S[0].z)
LN=(N[1]-N[2]).length
LS=(S[1]-S[2]).length
FLOOR=.00006
PREFIX="Leg."

def mirror(v,s):
    return V((s*v.x,v.y,v.z))

def axes(a,b,yaw=0):
    return span(a,b,yaw)[0].to_3x3()

def register(bone):
    pelvis=Z*HINGE[0]
    bone(PREFIX+'Hip','Master',pelvis,pelvis+Z*58)
    for s,side in ((1,'.L'),(-1,'.R')):
        def add(name,parent,v,w=None,hidden=True):
            bone(PREFIX+name+side,PREFIX+parent+('' if parent=='Hip' else side),
                 mirror(v,s),mirror(v+Z*36 if w is None else w,s),hidden)
        add('Thigh','Hip',N[0],N[1],False)
        add('Shin','Thigh',N[1],N[2],False)
        add('Foot','Shin',N[2],N[2]+V((0,-129,-66)),False)
        add('Socket','Thigh',N[0])
        add('Ribs','Thigh',N[1])
        add('Knee','Thigh',S[1])
        add('Housing','Thigh',S[0])
        add('Sleeve','Thigh',S[1])
        add('UpperTube','Shin',S[1])
        add('LowerTube','Shin',N[2])

def split_casing(ob,hero,s):
    """Turn the two static castings into nested open-ended cylinders.

    Preserve the compact ankle fillet and the tall knee opening. Only the
    hidden ends and the mid-calf overlap are changed, once at construction.
    """
    if ob.get('split_tube'): return
    ref=S if hero else N
    frame=axes(ref[2],ref[1],.185 if hero else .16)
    for v in ob.data.vertices:
        local=frame.transposed()@(mirror(v.co,s)-ref[2])
        x,y,z=local
        if hero:
            # Park the bottom lip inside the wider green slide, even at full travel.
            if z<209:
                z1=184+.097*z
                x*=.864
                y*=.864
            elif z<315:
                z1=z
                x*=.986
                y*=.986
            else:z1=z
        else:
            # Expand the top of the lower tube to receive the nested sleeve.
            u=max(0.,min(1.,(z-59)/(LN-76)))
            k=1+.083*u
            x*=k
            y*=k
            z1=z-65*u
        v.co=mirror(ref[2]+frame@V((x,y,z1)),s)
    ob.data.update()
    ob['split_tube']=True

def assign(ob,hero):
    part=ob['part']
    if part=='Hip':return None if hero else PREFIX+'Hip'
    side=part[-2:]
    name=ob.name
    key=None
    if part.startswith('Foot'):
        if not hero:key='Foot'
    elif part.startswith('Shin'):
        if 'Calf / tapered casing' in name:
            split_casing(ob,hero,1 if side=='.L' else -1)
            key='UpperTube' if hero else 'LowerTube'
        elif 'Knee /' in name:
            if hero:key='UpperTube'
        elif not hero:key='LowerTube'
    elif part.startswith('Thigh'):
        if hero:
            if 'Thigh / coxa' in name or 'Thigh / waist seal' in name:key='Housing'
            elif 'Knee / socket' in name or 'Knee / dust boot' in name or 'Knee / retainer' in name:key='Knee'
            else:key='Sleeve'
        elif 'Hip /' in name:key='Socket'
        elif 'Thigh /' in name:key='Ribs'
    return PREFIX+key+side if key else None

def ease(t,a,b):
    u=max(0.,min(1.,(t-a)/(b-a)))
    return u*u*(3-2*u)

def load(t):
    return (ease(t,1.78,2.075)-ease(t,2.075,2.24)
            +.7*(ease(t,3.245,3.35)-ease(t,3.35,3.5)))

def air(t):
    q=max(0.,min(1.,(t-2.17)/1.11))
    return 4*q*(1-q)*122.

def height(t):
    return 198*ease(t,2.10,3.24)+air(t)-35*load(t)

def sample(t):
    e=lambda a,b:ease(t,a,b)
    lift=e(2.10,3.24)
    shift=e(2.24,3.17)
    hip=V((84+6*lift,0,641+height(t)+10*lift))
    foot=V((231-43*shift,0,141+air(t)))
    knee=V((173-26*shift,-15-shift-89*load(t),0))
    shinlen=LN+(LS-LN)*lift
    knee.z=foot.z+sqrt(shinlen**2-(knee.x-foot.x)**2-knee.y**2)
    body=Z*hip.z
    out={PREFIX+'Hip':(body,I,1.)}
    axis=(hip-knee).normalized()
    cover=e(2.25,2.74)
    slide=.68*e(2.32,2.77)+.32*e(2.62,3.135)
    # The neutral upper edge is nested inside the hip cap. Extend downwards.
    distance=((hip-knee).length-12)*(1-slide)+211*slide
    sleeve=knee+axis*(distance-211*slide)
    for s,side in ((1,'.L'),(-1,'.R')):
        def place(key,pos,rot,scale=1.):
            out[PREFIX+key+side]=(mirror(pos,s),rot,max(FLOOR,scale))
        H,K,A=[mirror(v,s) for v in (hip,knee,foot)]
        upper=axes(K,H,s*.115)
        lower=axes(A,K,s*(.16+.025*shift))
        def delta(ref):
            nh,nk,na=[mirror(v,s) for v in ref]
            return upper@axes(nk,nh,s*.115).transposed(),lower@axes(na,nk,s*(.16 if ref is N else .185)).transposed()
        an,bn=delta(N)
        ah,bh=delta(S)
        place('Thigh',hip,an)
        place('Shin',knee,bn)
        place('Foot',foot,Mat.Rotation(s*.055*shift,3,'Z'))
        place('Socket',hip,an,1-e(2.52,2.95))
        # Follow the hip until the silver sleeve has captured the upper rib.
        travel=min(21.,max(0.,(hip-knee).length-196.))*(1-e(2.54,2.9))
        place('Ribs',knee+axis*travel,an,1-.21*e(2.53,3.07))
        place('Knee',knee,ah)
        place('Housing',hip,ah,cover)
        place('Sleeve',sleeve,ah,slide)
        place('UpperTube',knee,bh,(98+6*lift)/104)
        place('LowerTube',foot,bn,(98+6*lift)/98)
    return out

