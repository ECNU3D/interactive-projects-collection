"""B02 articulated gauntlets. Rest space uses the millimetres of Arm.fist."""
from math import radians
import re
from mathutils import Vector as V, Matrix
if __package__:from . import arms02
else:import arms02


def _mirror(p, s):
    return V((s*p.x,p.y,p.z))


def _chains(s):
    suffix='.L' if s==1 else '.R'
    origin=V(arms02.PIVOTS[True]['Hand'])
    u,v,w=arms02.axes(V((-.15,-.42,-1)),V((1,1.15,0)))
    def point(a,b,d):
        return _mirror(origin+(u*1.39)*a+(v*1.39)*b+(w*1.39)*d,s)
    for i,(offset,reach) in enumerate([(-26,1),(-8.5,1.04),(9.2,.985),(25,.88)]):
        pts=[point(a,offset+.28*(i-1.5)*j,46+(d-46)*reach)
             for j,(a,d) in enumerate([(14,47),(14,75),(-8,89),(-25,77),(-24,58)])]
        # Rotation axes are axial vectors under reflection, unlike the vertices.
        yield 'Digit'+str(i+1),suffix,pts,_mirror(v,s)*s
    yield 'Thumb',suffix,[point(-6,-22,20),point(-24,-37,35),
                          point(-36,-32,62),point(-36,-13,74)],_mirror(u,s)*s


CHAINS={s:list(_chains(s)) for s in (-1,1)}


def register(bone):
    for chains in CHAINS.values():
        for stem,suffix,points,axis in chains:
            parent='Wrist'+suffix
            for j,(a,b) in enumerate(zip(points,points[1:]),1):
                name=f'{stem}.{j}{suffix}'
                bone(name,parent,a.copy(),b.copy(),hidden=True)
                parent=name


def assign(ob):
    """Match flexure centres to their pivot, plates to their segment midpoint."""
    part=ob.get('part','')
    if part not in ('Hand.L','Hand.R'):return None
    name=ob.data.name
    if not name.startswith('B02.S.'):return None
    s=1 if part.endswith('.L') else -1
    if 'Thumb ' in name:
        chain=CHAINS[s][-1]
    else:
        match=re.search(r'Finger ([1-4])(?: core|\.([1-4]))',name)
        if not match:return None
        chain=CHAINS[s][int(match[1])-1]
        if match[2]:return chain[0]+'.'+match[2]+chain[1]
    stem,suffix,points,_=chain
    # Vertices are in the original plate space despite the object's global scale.
    centre=sum((v.co for v in ob.data.vertices),V())/len(ob.data.vertices)
    targets=points[:-1] if 'core' in name else [(a+b)*.5 for a,b in zip(points,points[1:])]
    j=min(range(len(targets)),key=lambda i:(targets[i]-centre).length_squared)
    return f'{stem}.{j+1}{suffix}'


def _smooth(t,start,end):
    q=max(0,min(1,(t-start)/(end-start)))
    return q*q*(3-2*q)


def sample(t,s,center,r,scale):
    # Tiny closing strokes. The gauntlet starts and ends in its sculpted pose.
    amount=(_smooth(t,.86,1.12)-_smooth(t,1.37,1.76)
            +_smooth(t,8.07,8.46)-_smooth(t,8.66,9.37))
    origin=_mirror(V(arms02.PIVOTS[True]['Hand']),s)
    out={}
    for stem,suffix,pts,axis in CHAINS[s]:
        angles=(.38,.70,.44) if stem=='Thumb' else (.51,.92,.53,.26)
        head=center+r@((pts[0]-origin)*scale)
        rot=r
        for j,(a,b,angle) in enumerate(zip(pts,pts[1:],angles),1):
            if amount:rot=rot@Matrix.Rotation(radians(amount*angle),3,axis)
            out[f'{stem}.{j}{suffix}']=(head,rot,scale)
            head=head+rot@((b-a)*scale)
    return out

