"""Anatomical surface, UV layout and blink for the close-up Monkey King.

Coordinates here are in millimetres until the last step. X runs away from
the median plane on each side. The two halves share the central vertex row.
The colour plate describes the skin only: neither eyeball is part of the UV
patch. See figures.py for the gaze pivots, fur and crown.
"""
from math import sin, cos, pi, exp, sqrt
from mathutils import Vector as V


def smooth(a, b, x):
    f = max(0., min(1., (x-a)/(b-a)))
    return f*f*(3-2*f)


def curve(x, samples):
    """Cubic Hermite section with non-uniform spacing."""
    if x <= samples[0][0]:
        return samples[0][1]
    for i in range(1,len(samples)):
        b,y = samples[i]
        if b < x:
            continue
        a,z = samples[i-1]
        l,lo = samples[max(0,i-2)]
        r,hi = samples[min(len(samples)-1,i+1)]
        t = (x-a)/(b-a)
        return z+(y-z)*(3-2*t)*t*t + (b-a)*t*(1-t)*((y-lo)/(b-l)*(1-t)-(hi-z)/(r-a)*t)
    return samples[-1][1]


def bump(x, y):
    return exp(-x*x-y*y)


def level(v):
    return 6.4+(426-v)*.16


# Socket rim, infraorbital ridge, radix, muzzle, chin pad and submental plane.
PROFILE = [(0,91), (166,98), (278,100), (366,99), (434,94),
           (525,96), (660,97), (764,99), (853,103), (914,102),
           (984,100), (1028,97), (1090,96), (1130,91), (1190,76), (1254,39)]
WIDTH = [(0,.94),(247,1.),(455,1.),(553,1.025),(719,.994),
         (894,.922),(1024,.84),(1140,.73),(1254,.64)]
EYE_X, EYE_Y, EYE_Z, RADIUS = 38.4, 6.9, 73.5, 22.5


def eye_cap(x,y):
    return EYE_Z+sqrt(max(0, RADIUS**2-(x-EYE_X)**2-(y-EYE_Y)**2))


def arc(u,v):
    # Roll the plate around the temporal bone and underneath the mandible.
    w = curve(v, WIDTH)
    theta = max(0., u-340)*.0051
    x = min(u,340)*.161 + 38*w*sin(theta)
    x *= 1-(1-w)*smooth(170,625,u)
    fall = .00385*x*x + 54*(1-cos(theta)) + .069*theta*x
    return x,fall


def crease(u,v,a,b,width):
    """Distance falloff from the segment a-b, both in plate pixels."""
    du,dv = b[0]-a[0],b[1]-a[1]
    t = max(0.,min(1.,((u-a[0])*du+(v-a[1])*dv)/(du*du+dv*dv)))
    d = sqrt((u-a[0]-t*du)**2+(v-a[1]-t*dv)**2)
    return exp(-(d/width)**2)*sin(pi*t)**.5


def relief(u,v):
    """Depth of a simian face, in millimetres. The eyeballs stay in place,
    so a raised brow bar and cheekbones set them deeper. The forehead and
    temples fall back, the muzzle comes forward. All of it fades out before
    the ears and the crown band.
    """
    z = -10.5*(1-smooth(40,350,v))*(1-.4*smooth(0,300,u))
    # Continuous brow bar over both eyes, heaviest above the inner canthi.
    z += 8.2*bump((u-196)/165,(v-366+.27*u)/46)
    z += 3.4*bump(u/70,(v-405)/42)
    # High cheekbones, and a hollow beneath them that sets off the muzzle.
    z += 5.4*bump((u-298)/88,(v-548)/66)
    z -= 6.8*bump((u-286)/70,(v-750)/92)
    # The mid face rounds away from the nose below the eyes.
    z -= 7.5*min(1.,u/300)**2*smooth(610,770,v)
    # Fill the lid-cheek junction so it does not shade like a bruise.
    z += 2.2*bump((u-262)/95,(v-505)/42)
    # Muzzle: upper lip, mouth and a short receding chin.
    z += 14.5*bump(u/172,(v-885)/118)
    z += 3.0*bump(u/120,(v-800)/50)
    z -= 4.5*bump(u/170,(v-1125)/72)
    # Nasolabial folds from the nose wings to the corners of the mouth.
    z -= 3.4*crease(u,v,(118,748),(218,948),17)
    z += 1.6*crease(u,v,(96,770),(188,950),20)
    # The temples, the side of the cheek and the jaw turn away from the front.
    z -= 9.0*smooth(285,470,u)*(1-.45*smooth(500,760,v))
    z -= 5.5*smooth(220,420,u)*smooth(780,1000,v)
    return z*(1-smooth(430,540,u))*(1-smooth(1150,1240,v))


def face_point(u,v,scan=None):
    x,fall = arc(u,v)
    y = level(v)
    z = curve(v,PROFILE)-fall
    # Supraorbital arch with a soft medial rise. Leave the canthi recessed.
    z += 6.3*bump((u-194)/186,(v-373+.30*u)/63)
    z -= 3.6*bump((u-239)/134,(v-430)/60)
    z += 3.1*bump((u-363)/130,(v-558)/98)
    z -= 3.4*bump((u-343)/109,(v-766)/163)
    # Nasal bridge, rounded nasal tip and the two wing cartilages.
    z += 8.5*bump(u/75,(v-568)/153)
    z += 18.8*bump(u/77,(v-701)/71)
    z += 6.1*bump((u-94)/35,(v-744)/45)
    z += 5.0*bump(u/29,(v-765)/41)
    z -= 6.0*bump((u-62)/30,(v-757+.49*(u-62))/13)
    z -= 1.6*bump((u-126)/19,(v-730)/70)
    # Muzzle. The philtrum ends at the bow of the lips.
    z += 2.7*bump((u-102)/94,(v-858)/81)
    z -= 1.65*bump(u/13,(v-838)/48)
    z += 1.02*bump((u-23)/13,(v-846)/52)
    line = 936 - 27*(u/195)**2
    lips = 1-smooth(126,207,u)
    z += lips*(3.15*bump(0,(v-line+18)/16)+3.7*bump(0,(v-line-26)/20)
              -2.1*bump(0,(v-line)/6)-1.4*bump(0,(v-line-72)/24))
    z -= 3.0*bump((u-200)/28,(v-909)/30)
    z -= 4.0*bump((u-342)/89,(v-970)/132)
    if scan:
        # Sample fine malar and nasal relief from the original reduced sculpt.
        # Feather it out across both eyelids, under the tip and around the lips.
        influence = (1-smooth(340,447,u))*smooth(435,534,v)*(1-smooth(692,772,v))
        if influence:
            p = scan.ray_cast((u*.001246,-1.4,.126-(v-426)*.001845),(0,1,0))[0]
            if p is not None:
                z += influence*.24*((.069-p.y)*116-z)
    z += relief(u,v)
    if abs(x-EYE_X)<RADIUS and abs(y-EYE_Y)<RADIUS:
        z = max(z,eye_cap(x,y)+1.25)
    return x,y,z


def rim(u):
    # Eye aperture measured on the albedo plate. Outside this contour all
    # visible fibres, brow hair, wet rims and creases are sampled from skin.
    top = curve(u, [(126,466),(144,440),(179,410),(231,391),(269,390),
                    (310,397),(335,404),(351,412)])
    bottom = curve(u, [(126,466),(144,463),(193,467),(244,467),(288,456),
                       (323,437),(351,412)])
    return top,bottom


def outer(t):
    u = 96+290*t
    top,bottom = rim(126+225*t)
    h = sin(pi*t)**.58 if 0<t<1 else 0.
    return u,top-38*h,bottom+39*h


def tint(u,v):
    dim = (1-.38*smooth(465,620,u))*(1-.43*smooth(1090,1254,v))*(.67+.33*smooth(0,140,v))
    return (dim,dim,dim,1.)


def texcoord(sign,u,v):
    return (.5+sign*u/1254.,1-v/1254.)


def blender(sign,point):
    x,y,z = point
    return (sign*x*.001,-z*.001,y*.001)


def quad(buffer,indices,flip=False):
    _,_,faces,ids,_ = buffer
    f = indices[::-1] if flip else indices
    faces.append(f)
    ids.append('WukongSkin')


def uv_mesh(buffer,coords,start):
    _,_,faces,_,seams = buffer
    for index in range(start,len(faces)):
        seams[index] = [coords[i] for i in faces[index]]


N = 32


def skin(buffer,scan):
    verts,colors,faces,_,_ = buffer
    start = len(faces)
    coords = {}
    midline = []
    for sign in (-1,1):
        previous = None
        columns = [i*8 for i in range(12)] + [outer(i/N)[0] for i in range(N+1)] + [386+i*12 for i in range(1,21)]
        for j,u in enumerate(columns):
            t = max(0.,min(1.,(j-12)/N))
            _,upper,lower = outer(t)
            # Rows concentrate around the nostril openings and the mouth seam.
            split = 23
            levels = [4+(upper-4)*i/split for i in range(split+1)]
            levels += [lower+(620-lower)*i/12 for i in range(13)]
            levels += list(range(632,704,12))+list(range(704,792,6))+list(range(794,878,12))
            line = 936-27*min(u/195,1.1)**2
            levels += [line+a for a in (-24,-15,-7,-3,0,4,10,19,30,44,61)]
            levels += list(range(1012,1253,12))
            current = []
            for i,v in enumerate(levels):
                if i==split+1 and upper==lower:
                    current.append(current[-1])
                    continue
                if not j and sign>0:
                    current.append(midline[i])
                    continue
                current.append(len(verts))
                coords[len(verts)] = texcoord(sign,u,v)
                verts.append(blender(sign,face_point(u,v,scan)))
                colors.append(tint(u,v))
            if not j:
                midline = current
            else:
                for i in range(1,len(levels)):
                    if i!=split+1:
                        quad(buffer,(previous[i-1],previous[i],current[i],current[i-1]),sign<0)
            previous = current
    uv_mesh(buffer,coords,start)


def lids(buffer,scan):
    """Each eyelid is sewn to the corresponding row of the socket. During
    closure the leading edges meet a little below the centre of the iris."""
    verts,colors,_,_,_ = buffer
    coords,closed = {},[]
    for sign in (-1,1):
        for side in (1,-1):
            previous = []
            for i,f in enumerate((0.,.13,.28,.46,.63,.81,.92,.96,1.)):
                current = []
                for j in range(N+1):
                    t = j/N
                    gain = max(0,sin(t*pi))**.62
                    a,upper,lower = outer(t)
                    b = 126+225*t
                    top,bot = rim(b)
                    v0 = upper if side>0 else lower
                    v1 = (top if side>0 else bot)
                    u = a*(1-f)+b*f
                    v = v0*(1-f)+v1*f
                    current.append(len(verts))
                    # Stay on the outer side of the tear line, excluding the
                    # iris in the colour plate even with minification.
                    coords[len(verts)] = texcoord(sign,u,v-side*gain*f*8)
                    p = face_point(a,v0,scan)
                    def position(blink):
                        opened = v1 + gain*(10.5 if side>0 else -4.2)
                        closed_line = 466-54*t+18*sin(pi*t)
                        v2 = opened+(closed_line-opened)*blink
                        y = level(v0*(1-f)+v2*f)
                        x,_ = arc(u+f*(.5-t)*20,v0*(1-f)+v2*f)
                        skin_z = face_point(b,v2,scan)[2]
                        edge = eye_cap(x,level(v2))+1.24
                        depth = p[2]*(1-f) + f*(edge*gain+skin_z*(1-gain))
                        z = max(depth,eye_cap(x,y)+1.13)
                        z += gain*(.57*sin(f*pi) - .41*bump((f-.29)/.12,0) + .35*bump((f-.91)/.08,0))
                        return blender(sign,(x,y,z))
                    verts.append(position(False))
                    closed.append(position(True))
                    lash = (.985 if side>0 else .54)*smooth(.80 if side>0 else .94,1,f)
                    shade = (1 - lash)*(.55+.45*gain**.4 if f>.75 else 1.)
                    shade *= 1-.35*gain*bump((f-.29)/.10,0)
                    colors.append((shade,shade,shade,1))
                    if i and j:
                        quad(buffer,(previous[j-1],current[j-1],current[j],previous[j]),sign*side<0)
                previous = current
    uv_mesh(buffer,coords,0)
    return closed


def expression_key(head):
    """Low amplitude zygomatic lift. Only high-detail cutaneous vertices
    participate. The eyelids, crown, muzzle centre and hairline stay pinned."""
    head.shape_key_add(name='Basis')
    grin = head.shape_key_add(name='WrySmile',from_mix=False)
    skin_indices = {v for p in head.data.polygons
                    if head.data.materials[p.material_index].name == 'WukongSkin'
                    for v in p.vertices}
    for index in skin_indices:
        point = grin.data[index].co
        x,y,z = point.x*1000,point.z*1000,-point.y*1000
        if z<60 or y>-14 or y<-105:
            continue
        gain = (.49 if x<0 else 1.)*smooth(60,85,z)*smooth(-14,-27,y)*smooth(-105,-91,y)
        lift = bump((abs(x)-31)/17,(y+71)/10)
        cheek = bump((abs(x)-46)/16,(y+40)/19)
        point.x += (.0018 if x>0 else -.0018)*lift*gain
        point.z += (.00375*lift+.00135*cheek)*gain
        point.y += (.0022*lift-.0019*cheek)*gain
    grin.value = 0

