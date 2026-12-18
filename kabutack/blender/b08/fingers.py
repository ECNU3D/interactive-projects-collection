"""Cobrander rigid, articulated glove. Positive X is the robot's left side.
The distal phalanges close towards negative local X. Index to little is +Y.
"""
from math import cos, sin, radians
from mathutils import Vector as V

LENGTHS=(33,25,22,17)
RADII=(13.0,13.3,12.8,11.9)
OFFSETS=(-38.4,-12.4,13.4,38)
REACH=(1.,1.047,.994,.90)


def paths(extension=0.,fan=1.):
    """Return points in the hand frame, with fixed bone lengths at every bend."""
    for i,(offset,reach,r) in enumerate(zip(OFFSETS,REACH,RADII)):
        joints=[V((12,offset,52+(reach-1)*50))]
        for j,(l,closed,opened) in enumerate(zip(LENGTHS,(-3,52,118,172),(-5,3,9,15))):
            a=radians(closed+(opened-closed)*extension+i*.9)
            spread=(i-1.5)*(.009+.089*extension*fan)/(1+.3*j)
            direction=V((-sin(a),spread,cos(a))).normalized()
            joints.append(joints[-1]+direction*l*reach)
        yield 'Digit'+str(i+1),joints,r
    # Opposing the thumb outside the index avoids the hooked toy grip.
    thumb=[V(p) for p in ((-5,-30,25),(-31,-52,47),(-47,-50,78),(-46,-19,92))]
    opened=[V(p) for p in ((-5,-30,25),(-26,-60,46),(-38,-82,71),(-39,-99,101))]
    pts=thumb[:1]
    for a,b,c,d in zip(thumb,thumb[1:],opened,opened[1:]):
        axis=(b-a).lerp(d-c,extension).normalized()
        pts.append(pts[-1]+axis*(b-a).length)
    yield 'Thumb',pts,16.1


def chains(origin,axes,extension=0.,fan=1.):
    for stem,points,radius in paths(extension,fan):
        yield stem,[origin+axes@p for p in points],radius


def sample(rest,axes,origin,hand_rotation,scale,extension,fan):
    # Transport the radial seam of each phalanx along its rest direction.
    for (stem,p,_),(_,q,_) in zip(chains(rest,axes),chains(rest,axes,extension,fan)):
        for i,(a,b,c,d) in enumerate(zip(p,p[1:],q,q[1:]),1):
            turn=(b-a).rotation_difference(d-c).to_matrix()
            yield stem+'.'+str(i),(
                origin+hand_rotation@((c-rest)*scale), hand_rotation@turn, scale)

