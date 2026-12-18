"""Rebuild the Song crowd library. Run Blender in background with --python people.py.
Coordinates below use metres, Y up, Z forward. UV.x is the joint group, UV.y the dye.
Blender's Z-up and flipped V are converted on input so the GLB uses game coordinates.
"""
import bpy
from math import cos, sin, tau, pi, exp
from mathutils import Vector
from pathlib import Path
from functools import lru_cache

ROOT = Path(__file__).resolve().parent.parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
BODY, HEAD, ARM, LEG, SKIRT, LOAD, FAN = range(7)
FIXED, DYE, SKIN, SILK = range(4)
HAIR, INK, GOLD, IVORY, RED, WOOD = 0x2B211E, 0x282632, 0xE6BA74, 0xF0DEC0, 0x9F3731, 0x935631
WHITE = 0xffffff
# name, default fabric colour in Blender's sample lineup
PEOPLE = dict(worker=0x617984, farmer=0x9B7A53, porter=0x596B62, townsman=0x809582,
              merchant=0x553A53, scholar=0x465779, woman=0xBE5F54, child=0xB04C38,
              hu=0x63443A, server=0xBEB293, stevedore=0x695542, boatman=0x426073, rider=0x32465A,
              keeper=0x39625A, bearerLeft=0x546979, bearerRight=0x546979)

@lru_cache(None)
def linear(rgb):
    def chan(v):
        c = v / 255
        return c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4
    return Vector(tuple(chan((rgb >> i) & 255) for i in (16, 8, 0)))

class Figure:
    def __init__(self, role, lod):
        self.role = role
        self.lod = lod
        self.high, self.low = lod == 0, lod == 2
        self.girl = role == 'woman'
        self.child = role == 'child'
        self.face = 0xE7AC88 if self.girl or self.child else (0xBB7755 if role in ('hu', 'farmer', 'boatman') else 0xD9946B)
        self.long = role in ('woman', 'townsman', 'merchant', 'scholar', 'hu','keeper')
        self.rich = role in ('scholar', 'merchant', 'rider')
        self.fabric = SILK if self.girl or self.rich else DYE
        self.vertices, self.polygons, self.colors, self.uvs = [], [], [], []
        self.joint = BODY

    def detail(self, a, b, c=5):
        return (a, b, c)[self.lod]

    def vert(self, pos, color, dye, ao):
        x, y, z = pos
        self.vertices.append((x, -z, y))
        self.uvs.append((float(self.joint), float(1-dye)))
        self.colors.append(tuple(linear(color) * ao) + (1.,))

    def shell(self, start, n, caps=True):
        end = len(self.vertices) - n
        for row in range(start, end, n):
            for i in range(n):
                a, b = row+i, row+(i+1) % n
                self.polygons.append((a,b,b+n,a+n))
        if caps:
            self.polygons.append(tuple(reversed(range(start, start+n))))
            self.polygons.append(tuple(range(end, end+n)))

    def loft(self, rings, color, n=12, dye=FIXED, folds=0, f=None):
        """Each ring gives height, two radii, x/z shift and occlusion."""
        start = len(self.vertices)
        for ring in rings:
            y, rx, rz, x, z, ao = (tuple(ring) + (0.,0.,1.)[len(ring)-3:])
            for i in range(n):
                t = tau*i/n
                a = folds*(sin(9*t+.8*y)+.4*sin(13*t-2*y)+.3*sin(5*t+3*y))
                pos = (x+sin(t)*rx*(1+a), y, z+cos(t)*rz*(1+a))
                if f:
                    pos = f(*pos,t)
                self.vert(pos, color, dye, ao*(1.+a*1.95))
        self.shell(start, n)

    def ball(self, at, r, color, dye=FIXED, n=8, m=5):
        x,y,z = at
        rx,ry,rz = r
        rings = []
        for i in range(m+1):
            a = pi*(i/m-.5)*.96
            rings.append((y+sin(a)*ry,cos(a)*rx,cos(a)*rz,x,z,.87+.13*sin(a)))
        self.loft(rings, color, n, dye)

    def pipe(self, path, width, color, dye=FIXED, n=6):
        # Variable radius swept along the centre line with parallel transported normals.
        start = len(self.vertices)
        pts = list(map(Vector, path))
        u = None
        for i,p in enumerate(pts):
            d = (pts[min(len(pts)-1,i+1)] - pts[max(0,i-1)]).normalized()
            if u is None:
                u = Vector((1,0,0)) if abs(d.x)<.9 else Vector((0,1,0))
            u = (u - d*u.dot(d)).normalized()
            v = d.cross(u)
            w = width[i] if isinstance(width, list) else width
            a,b = w if isinstance(w, tuple) else (w,w)
            for k in range(n):
                t = tau*k/n
                self.vert(p+u*(cos(t)*a)+v*(sin(t)*b),color,dye,.94)
        self.shell(start, n)

    def head(self):
        self.joint = HEAD
        skin, n = self.face, self.detail(28,10,6)
        self.loft([(1.37,.062,.061,0,0,.6),(1.53,.052,.054,0,.002,.65)],skin,8,SKIN)
        # Jaw, cheeks, orbital planes, forehead, crown. Sculpt the eye sockets and bridge.
        rings = [(1.453,.030,.040,0,.051,.68),(1.461,.045,.061,0,.038,.83),
                 (1.487,.066,.081,0,.019,.91),(1.505,.074,.089,0,.010,.95),
                 (1.529,.081,.096,0,.006,.96),(1.548,.083,.094,0,.004,.84),
                 (1.566,.082,.098,0,.005,.98),(1.583,.083,.098,0,.005,1),
                 (1.616,.081,.097,0,.003,.86),(1.65,.061,.074,0,0,.81),(1.67,.026,.031)]
        if self.child:
            rings = [(r[0],r[1]*1.15,r[2]*1.055,*r[3:]) for r in rings]
        jaw = {'merchant':.14,'farmer':.06,'scholar':-.067,'woman':-.075,'worker':.083,
               'stevedore':.09,'rider':.05,'porter':-.045}.get(self.role,0)
        def face(x,y,z,t):
            x *= 1 + jaw*exp(-((y-1.483)/.039)**2)
            if z>0:
                z += .008*exp(-((y-1.527)/.024)**2 - ((abs(x)-.036)/.023)**2)
                z -= .004*exp(-((y-1.55)/.012)**2 - ((abs(x)-.034)/.025)**2)
            return x,y,z
        first = len(self.vertices)
        self.loft(rings if self.high else rings[::3],skin,n,SKIN,f=face)
        # Natural cheek and lip flushing, with soft occlusion at the temples.
        for i in range(first,len(self.vertices)):
            x,z,y = self.vertices[i]
            blush = exp(-((abs(x)-.047)/.028)**2 - ((y-1.526)/.023)**2)
            tint = (.25 if self.girl or self.child else .13)*blush if z<0 else 0
            self.colors[i] = (*Vector(self.colors[i][:3]).lerp(linear(0xC74A34),tint),1.)
        if not self.low:
            for s in (-1,1):
                self.ball((s*.081,1.524,.003),(.015,.026,.014),skin,SKIN,6,4)
            # Anat. nose bridge and nostrils.
            self.loft([(1.508,.007,.008,0,.103,.55),(1.515,.014,.013,0,.109,.91),
                       (1.523,.011,.012,0,.107,1.),(1.553,.007,.009,0,.096,.91),
                       (1.57,.006,.006,0,.095,.89)],skin,8,SKIN)
        if self.high:
            dz = .006 if self.child else 0
            for s in (-1,1):
                def mirror(coords):
                    return [(s*x,y,z+dz) for x,y,z in coords]
                self.ball((s*.084,1.524,.013),(.009,.018,.005),0xA65A43,SKIN,6,4)
                self.ball((s*.01,1.514,.116),(.004,.0018,.002),0x763628,SKIN,6,3)
                # Almond-shaped eyes, iris, catchlight, tapered lid and brow.
                self.pipe(mirror([(.016,1.543,.094),(.027,1.545,.093),(.037,1.546,.089),(.050,1.549,.080)]),
                          [.0013,.0052,.005,.001],0xE0C7A9,n=7)
                self.ball((s*.031,1.546,.0965+dz),(.0049,.005,.0035),0x31201C,n=8,m=4)
                self.ball((s*.031-.0016,1.548,.0997+dz),(.0012,.0012,.0012),IVORY,n=5,m=3)
                self.pipe(mirror([(.016,1.543,.095),(.026,1.55,.095),(.038,1.551,.091),(.052,1.549,.081)]),
                          [.0006,.0016,.002,.0008],HAIR,n=5)
                self.pipe(mirror([(.012,1.561,.104),(.024,1.565,.102),(.037,1.568,.096),(.044,1.568,.091),(.06,1.562,.076)]),
                          [.0015,.0028,.0026,.0021,.0006],HAIR,n=5)
            self.pipe([(-.021,1.49,.098+dz),(0,1.486,.104+dz),(.021,1.49,.098+dz)],
                      [.0007,.0036,.0007],0xB55045 if self.girl else 0xA56554)
            self.pipe([(-.021,1.49,.098+dz),(-.006,1.492,.105+dz),(0,1.491,.105+dz),(.006,1.492,.105+dz),(.021,1.49,.098+dz)],
                      [.0007,.0026,.0021,.0026,.0007],0x933531 if self.girl else 0x87473C)
        if self.role in ('merchant','scholar','farmer','hu','stevedore','boatman','keeper') and not self.low:
            beard = 0x827166 if self.role=='boatman' else 0x59493B if self.role=='keeper' else HAIR
            thick = self.role in ('hu','merchant')
            for s in [-1,1]:
                self.pipe([(s*.001,1.505,.105),(s*.019,1.5,.103),(s*.034,1.488,.095),(s*.037,1.463,.091)],
                          [.002,.005,.005,.001],beard)
                if thick:
                    self.pipe([(s*.078,1.548,.016),(s*.069,1.494,.053),(s*.033,1.465,.084),(0,1.408,.101)],
                              [.006,.014,.023,.005],HAIR)
            length = .096 if thick else .072 if self.role=='boatman' else .043
            self.pipe([(0,1.474,.092),(0,1.45,.091),(0,1.452-length,.113)],
                      [(.02,.009),(.024,.013),(.005,.004)],beard)
        # Hair follows the forehead at front and drops to the nape at the back.
        r = 1.14 if self.child else 1
        self.loft([(1.615,.088*r,.109),(1.644,.084*r,.105),(1.67,.056*r,.075),(1.685,.018,.021)],
                  HAIR,self.detail(24,9,6),f=lambda x,y,z,t:(x,y-max(0,1.658-y)*(1.38-1.15*cos(t)+.19*cos(3*t)),z-.003))
        if self.girl and not self.low:
            for s in [-1,1]:
                self.pipe([(0,1.613,.085),(s*.053,1.608,.069),(s*.078,1.568,.031),(s*.081,1.53,.023)],
                          [.013,.018,.013,.004],HAIR,n=7)
        self.headwear()

    def headwear(self):
        n = self.detail(24,10,6)
        if self.role in ('farmer','porter','boatman'):
            # Bamboo ribs, low woven dome, folded rim and chin tie.
            self.loft([(1.613,.275,.275,0,0,.53),(1.626,.277,.277),(1.664,.181,.181),(1.734,.076,.076),(1.748,.038,.038)],0xC19553,n)
            if self.high:
                for i in range(16):
                    a = tau*i/16
                    self.pipe([(sin(a)*r,y,cos(a)*r) for r,y in [(.043,1.748),(.18,1.665),(.275,1.625)]],.0025,0xE2BB78,n=4)
                self.loft([(1.611,.277,.277),(1.619,.279,.279)],0x86552D,n)
                for s in (-1,1):
                    self.pipe([(s*.091,1.617,.03),(s*.074,1.492,.045),(0,1.446,.081)],.0026,WOOD,n=5)
        elif self.girl or self.child:
            for s in ((-1,1) if self.child else (0,)):
                x = s*.078
                self.ball((x,1.681,-.035),(.046,.052,.054) if self.child else (.069,.087,.077),HAIR,n=n)
                if not self.low:
                    self.loft([(1.661,.054,.061,x,-.034),(1.675,.06,.070,x,-.034)],RED,n)
            if self.girl and self.high:
                self.pipe([(-.133,1.715,-.057),(.118,1.661,-.057)],.004,GOLD)
                for i in range(5):
                    t=tau*i/5
                    self.ball((-.092+.016*cos(t),1.7+.016*sin(t),.001),(.011,.011,.007),0xE8A189,n=6,m=3)
                self.ball((-.092,1.7,.009),(.009,.009,.009),GOLD,n=6,m=3)
                for s in (-1,1):
                    self.pipe([(s*.085,1.505,.012),(s*.085,1.479,.012)],.0018,GOLD)
                    self.ball((s*.085,1.479,.012),(.005,.009,.005),IVORY,n=5,m=3)
        elif self.role == 'hu':
            self.loft([(1.6,.106,.124),(1.685,.106,.119),(1.807,.028,.056,0,-.025)],0x70452E,n)
            self.loft([(1.593,.108,.126),(1.649,.115,.126)],0xC59F75,n)
        elif self.role in ('stevedore','townsman','worker','server','bearerLeft','bearerRight'):
            self.ball((0,1.674,-.047),(.041,.046,.05),HAIR,n=n)
            if self.role != 'stevedore':
                shade = 0x41404A if self.role=='townsman' else (0xA6754C if self.role.startswith('bearer') else 0xD6C49F)
                if self.role!='townsman':
                    self.loft([(1.573,.09,.112),(1.595,.095,.119),(1.626,.094,.115)],
                              shade,n,f=lambda x,y,z,t:(x,y+.017*sin(t)-.016*(1-cos(t)),z-.003))
                    if not self.low:
                        self.ball((.018,1.562,-.116),(.031,.029,.03),shade,n=6,m=4)
                        self.pipe([(.017,1.562,-.117),(.046,1.512,-.132),(.037,1.451,-.152)],
                                  (.02,.008),shade,n=5)
                else:
                    self.loft([(1.663,.047,.056,0,-.047),(1.68,.045,.056,0,-.047)],shade,n)
                    self.pipe([(-.071,1.692,-.042),(.072,1.675,-.042)],.004,WOOD,n=5)
        elif self.role == 'rider':
            self.loft([(1.593,.096,.116),(1.612,.103,.122),(1.732,.092,.109,0,-.023),(1.746,.085,.09,0,-.025)],INK,n)
            self.loft([(1.589,.098,.119),(1.615,.105,.124)],0x191B27,n)
            for s in [-1,1]:
                self.pipe([(s*.064,1.651,-.089),(s*.25,1.661,-.121),(s*.378,1.682,-.145)],
                          [(.013,.008),(.014,.009),(.01,.005)],INK,n=5)
        else:
            self.loft([(1.578,.091,.111),(1.601,.096,.116),(1.699,.074,.095,0,-.025),(1.739,.043,.052,0,-.054)],
                      INK,n)
            if not self.low:
                self.loft([(1.585,.096,.118),(1.605,.099,.119)],0x443E3B,n)
                for s in (-1,1):
                    self.pipe([(s*.04,1.61,-.105),(s*.067,1.555,-.132),(s*.097,1.41,-.16)],(.021,.007),INK,n=5)

    def robe(self):
        n = self.detail(36,12,7)
        hem = .146 if self.long else .680
        waist = 1.123 if self.girl else 1.007
        folds = .055 if self.high else 0
        dx = .92 if self.girl else 1
        self.joint = SKIRT
        # Folds fan out from a cinched waist, with a slightly heavier trailing hem.
        rings = [(hem,.278,.242,0,-.01,.72),(hem+.044,.277,.24,0,-.01,.94),
                 (hem+.13,.264,.218,0,0,.97),(.78,.2,.159,0,0,.91),(.915,.193,.137,0,0,.74),
                 (waist-.023,.164,.112,0,0,.59),(waist,.158,.107,0,0,.66)]
        if not self.long:
            rings[:3] = [(hem,.231,.178,0,0,.79),(hem+.048,.23,.177,0,0,.93)]
        skirt = 0x6C756A if self.girl else WHITE
        self.loft(rings if self.high else [rings[i] for i in [0,-4,-1]],skirt,n,
                  FIXED if self.girl else self.fabric,folds)
        if self.long and not self.low:
            self.loft([(hem+.046,.281,.243,0,-.01),(hem+.094,.272,.234,0,-.005)],
                      0x604144 if self.girl else 0xCAC5B3,n,FIXED if self.girl else self.fabric,folds)
        self.joint = BODY
        torso = [(waist-.025,.159,.12,0,0,.61),(waist+.032,.174,.129,0,0,.72),
                 (waist+.063,.193,.145,0,0,.95),(1.232,.183,.14,0,.004,.92),
                 (1.318,.202,.132,0,.008,.97),(1.36,.208,.105,0,.006,1),
                 (1.402,.159,.085,0,.001,1),(1.421,.079,.064,0,0,.74)]
        self.loft(torso if self.high else [torso[i] for i in [0,2,4,7]],WHITE,n,self.fabric,folds*.44,
                  f=lambda x,y,z,t:(x*dx,y,z))
        if self.rich:
            self.loft([(1.396,.102,.085),(1.419,.084,.074),(1.432,.071,.068)],0x5B3432,n)
            if self.high:
                self.loft([(1.427,.075,.069),(1.443,.065,.063)],IVORY,n)
        else:
            # Cross collar, right opening. Both layers curve around the shoulders.
            for s in [-1,1]:
                z = s*.006
                path = [(s*.078,1.425,-.012),(s*.077,1.403,.067),(s*.046,1.342,.126+z),
                        (0,1.272,.151+z),(-s*.077,1.18,.137+z),(-s*.14,waist,.073+z)]
                if s<0:
                    path = path[:4]
                self.pipe(path,(.027,.009),0x632E32 if self.girl else 0x938875,FIXED if self.girl else self.fabric,n=6)
                if self.high:
                    self.pipe([(x-s*.022,y,z+.006) for x,y,z in path],.008,IVORY)
        self.loft([(waist-.052,.17,.126,0,0,.68),(waist-.026,.176,.126),
                   (waist+.023,.176,.134),(waist+.039,.18,.135)],RED if self.girl else 0x4C3831,n)
        if not self.low:
            self.ball((.076,waist-.008,.117),(.032,.035,.025),GOLD if self.rich else 0x67453B,n=7,m=3)
            if self.rich and self.high:
                for i in range(10):
                    a = tau*i/10
                    self.ball((.173*sin(a),waist-.009,.131*cos(a)),(.015,.016,.012),GOLD,n=6,m=3)
            elif not self.rich:
                self.joint = SKIRT
                self.pipe([(.075,waist-.011,.121),(.093,waist-.128,.148),(.153,waist-.305,.13)],
                          [(.023,.013),(.031,.01),(.027,.008)],RED if self.girl else 0x573B2D,n=6)
                self.pipe([(.059,waist-.02,.12),(.047,waist-.125,.16),(.006,waist-.234,.18)],
                          (.021,.011),RED if self.girl else 0x563F36,n=6)

    def leg(self,s):
        # The left and right trousers may overlap on the centre line.
        # Encode side explicitly so the inside seam bends with the correct knee.
        self.joint = LEG*s
        x = s*.085
        n = self.detail(14,7,5)
        trousers = 0x514F4B if self.long else 0x544B43
        # Only the lower shin is exposed below the full-length robe. Taper it
        # inside the hem rather than letting an invisible thigh pierce a fold.
        parts = [(.089,.047,.053,x,0,.74),(.155,.049,.054,x,.003,.93)]
        if self.long:
            parts += [(.21,.042,.042,x,0,.78),(.295,.014,.018,x,0,.53)]
        else:
            parts += [(.255,.058,.071,x,-.009,1.),(.317,.065,.07,x,-.003,.73),
                      (.343,.081,.079,x,.006,.7),(.385,.09,.091,x,.009,.91),(.43,.083,.084,x,.014,.95),
                      (.472,.094,.095,x,.02,1),(.516,.085,.084,x,.017,.82),
                      (.651,.087,.083,x,0,.79),(.714,.066,.061,x,0,.7),(.812,.036,.038,x,0,.56)]
            if not self.high:
                parts = [parts[i] for i in (0,3,5,9,11)]
        self.loft(parts,trousers,n,folds=.047 if self.high else 0)
        if not self.long and not self.low:
            self.loft([(.095,.054,.058,x,0,.74),(.283,.063,.076,x,-.009,.92),(.327,.071,.077,x,-.005,.74)],0xAD9774,n)
            if self.high:
                for i in range(4):
                    y = .141+i*.047
                    r = .057+i*.004
                    self.loft([(y,r,r+.007,x,-.005),(y+.014,r+.002,r+.009,x,-.005)],0x66594B,n,
                              f=lambda x,y,z,t:(x,y+.016*sin(t),z))
        shoe = [(.003,.059,.126,x,.041,.6),(.029,.062,.132,x,.041,.87),(.067,.059,.13,x,.04,.93),(.1,.052,.087,x,.005,.97),(.131,.05,.057,x,0,.94)]
        self.loft(shoe if self.high else [shoe[i] for i in (0,2,4)], RED if self.girl else INK,n)
        if self.high:
            self.loft([(.009,.062,.131,x,.041,.75),(.024,.064,.133,x,.041,.85)],0xC1A176,n)

    def arm(self,s):
        r = self.role
        wrist, elbow = (s*.256,.846,.078),(s*.267,1.09,-.034)
        self.joint = ARM
        if r in ('server','merchant','woman','keeper'):
            elbow,wrist = (s*.273,1.073,.042),(s*.117,1.091,.289 if r in ('server','merchant','keeper') else .202)
            self.joint = BODY
        elif r=='rider':
            elbow,wrist = (s*.23,1.094,.044),(s*.132,1.153,.31)
            self.joint = BODY
        elif r=='porter' and s<0:
            elbow,wrist = (-.287,1.207,.205),(-.192,1.393,.365)
            self.joint = BODY
        elif (r=='bearerLeft' and s<0) or (r=='bearerRight' and s>0):
            elbow,wrist = (s*.29,1.16,.197),(s*.197,1.344,.333)
            self.joint = BODY
        elif r=='boatman' and s>0:
            elbow,wrist = (.286,1.111,.089),(.328,1.264,.284)
            self.joint = BODY
        elif r=='scholar' and s>0:
            elbow,wrist = (.306,1.087,.049),(.26,1.182,.311)
            self.joint = FAN
        elif r=='stevedore':
            elbow,wrist = (s*.259,1.073,.047),(s*.153,1.278,.147)
            self.joint = BODY
        n = self.detail(16,8,5)
        shoulder = Vector((s*(.17 if self.girl else .179),1.324,0))
        e,w = Vector(elbow),Vector(wrist)
        forearm = (w-e).normalized()
        mid = e.lerp(w,.56)
        wide = self.rich or self.girl
        radius = (.094,.154) if wide else (.068,.073)
        path = [shoulder+Vector((0,.049,0)),shoulder,shoulder.lerp(e,.4),
                shoulder.lerp(e,.83),e,e.lerp(w,.25),mid,w-.06*forearm,w-.025*forearm]
        radii = [.053,.095,.097,.079,.083,.089,radius,radius,radius]
        if not self.high:
            path,radii = [path[i] for i in [0,2,4,-1]],[radii[i] for i in [0,2,4,-1]]
        self.pipe(path,radii,WHITE,self.fabric,n=n)
        if not self.low:
            self.pipe([w-.056*forearm,w-.021*forearm],(radius[0]+.003,radius[1]+.003),0xC1AE97,self.fabric,n)
            self.pipe([w-.024*forearm,w-.004*forearm],(.055,.061),IVORY,n=n)
        self.pipe([w-.04*forearm,w,w+forearm*.073],[.032,.031,.037],self.face,SKIN,n=7)
        if self.high:
            across = Vector((1,0,0)) if self.joint != ARM else Vector((0,0,1))
            for j in range(4):
                p = w+forearm*.062+across*((j-1.5)*.014)
                self.pipe([p,p+forearm*.04,p+forearm*(.065-abs(j-1)*.006)+Vector((-s*.015,0,0))],
                          [.009,.008,.006],self.face,SKIN,5)
            self.pipe([w+.025*forearm,w+.057*forearm+across*.039,w+.085*forearm+across*.038],
                      [.014,.012,.008],self.face,SKIN,6)

    def equipment(self):
        self.joint = BODY
        n = self.detail(16,8,5)
        if self.role=='porter':
            self.joint = LOAD
            self.pipe([(-.178,1.371,-.935),(-.178,1.424,0),(-.178,1.371,.935)],(.027,.018),0xB28242)
            for s in (-1,1):
                x,z = -.178,s*.85
                self.loft([(.548,.148,.148,x,z,.6),(.578,.154,.154,x,z,.93),(.817,.205,.205,x,z)],0xBC883F,n)
                for a in range(3):
                    t = tau*a/3
                    self.pipe([(x,1.392,z),(x+.201*sin(t),.812,z+.201*cos(t))],.008,0x744B2B,n=4)
                if not self.low:
                    for i in range(6 if self.high else 1):
                        y,r = .812-i*.043,.212-i*.009
                        self.loft([(y-.013,r,r,x,z),(y,r,r,x,z)],0x77512B,n)
                    # Two tied cloth bags of rice, corresponding to the wharf commission.
                    self.loft([(.776,.164,.173,x,z,.72),(.856,.153,.155,x,z,.86),(.902,.117,.122,x,z,1.),
                               (.938,.045,.052,x,z,.93),(.988,.079,.085,x,z,.88)],0xD6B88A,n,folds=.081)
                    self.loft([(.928,.066,.074,x,z),(.944,.057,.065,x,z)],0x75462B,n)
        elif self.role in ('merchant','keeper'):
            # The torn print and the inn's bound account ledger.
            keeper = self.role=='keeper'
            def page(y,t,width,depth,color,x=0,z=.325):
                self.loft([(y,width*1.414,depth*1.414,x,z),(y+t,width*1.414,depth*1.414,x,z)],
                          color,4,f=lambda px,py,pz,a:(x+sin(a+pi/4)*width*1.414,py,z+cos(a+pi/4)*depth*1.414))
            if keeper:
                page(1.126,.01,.192,.111,0x3F3C36)
                page(1.136,.037,.187,.107,IVORY)
                page(1.173,.009,.192,.111,0x3A484C)
                page(1.182,.001,.023,.081,IVORY,x=.127)
                for i in range(5):
                    page(1.148,.038,.021,.003,GOLD,x=-.174,z=.24+i*.04)
            else:
                page(1.126,.01,.15,.092,IVORY)
                self.pipe([(-.149,1.139,.235),(-.149,1.139,.414)],.016,IVORY)
                self.pipe([(.149,1.139,.235),(.149,1.139,.414)],.016,IVORY)
                page(1.136,.001,.022,.022,RED,x=.102,z=.363)
        elif self.role=='server':
            self.loft([(1.122,.292,.2,0,.321),(1.148,.304,.21,0,.321)],0x712B21,n)
            for x in [-.126,.126]:
                self.loft([(1.149,.054,.054,x,.343),(1.235,.109,.109,x,.343)],0xB5C3A1,n)
                if not self.low:
                    self.loft([(1.236,.102,.102,x,.343),(1.24,.102,.102,x,.343)],0x98592C,n)
            for z in (.23,.244):
                self.pipe([(-.15,1.151,z),(.119,1.151,z)],.004,WOOD,n=4)
        elif self.role=='stevedore':
            self.loft([(.9,.205,.151,0,-.199,.64),(1.05,.274,.231,0,-.212),
                       (1.36,.249,.203,0,-.184),(1.523,.12,.078,0,-.182),(1.566,.047,.041,0,-.19),
                       (1.638,.122,.116,0,-.226)],0xB38959,n,folds=.07)
            for s in [-1,1]:
                self.pipe([(s*.144,1.402,-.17),(s*.15,1.407,0),(s*.138,1.298,.147),(s*.136,1.05,.078),
                           (s*.137,1.018,-.077)],.015,0x60482C)
        elif self.role=='scholar':
            self.joint=FAN
            self.pipe([(.26,1.175,.37),(.247,1.4,.383)],.01,WOOD)
            self.ball((.243,1.491,.385),(.125,.143,.008),IVORY,n=n,m=n//2)
            if self.high:
                self.pipe([(.243+.126*cos(tau*i/28),1.491+.144*sin(tau*i/28),.385) for i in range(29)],.004,WOOD,n=4)
                for s in [-1,1]:
                    self.pipe([(.201,1.368,.394),(.247,1.491,.394),(.316,1.578,.394)],.0025,0x5D5239,n=4)
                    for i in range(5):
                        self.pipe([(.24+i*.012,1.48+i*.017,.394),(.24+i*.012+s*.046,1.501+i*.017,.394)],
                                  [.009,.001],0x6A6949,n=4)
        elif self.role=='boatman':
            self.pipe([(.34,-.604,.829),(.34,1.277,.338),(.34,2.366,.057)],.024,0xA07B49,n=7)
            if self.high:
                for i in range(8):
                    y = -.26+.35*i
                    self.pipe([(.34,y,.67-.26*y),(.34,y+.022,.67-.26*(y+.022))],.026,0x604225,n=7)

    def make(self):
        self.robe()
        self.head()
        for s in [-1,1]:
            if self.role == 'rider':
                # The seat straddles a 50 cm wide horse, with the shin hanging below the knee.
                self.joint = BODY
                self.pipe([(s*.103,.889,.003),(s*.253,.828,.109),(s*.333,.662,.239),(s*.352,.58,.226)],
                          [.105,.12,.116,.086],WHITE,SILK,self.detail(14,7))
                self.pipe([(s*.353,.6,.225),(s*.359,.4,.134),(s*.35,.238,.082)],
                          [.092,.067,.054],INK)
                self.ball((s*.354,.211,.142),(.068,.067,.148),INK,n=self.detail(12,6))
                self.pipe([(s*.13,1.149,.366),(s*.198,.977,.678),(s*.128,.862,1.15),(s*.105,.776,1.202)],.008,WOOD,n=5)
            else:
                self.leg(s)
            self.arm(s)
        self.equipment()
        return self.build_mesh()

    def build_mesh(self):
        name = f'{self.role}_{self.lod}'
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices, [], self.polygons)
        mesh.update()
        mesh.polygons.foreach_set('use_smooth',[len(p)==4 for p in self.polygons])
        colors = mesh.color_attributes.new(name='Paint', type='FLOAT_COLOR',domain='POINT')
        colors.data.foreach_set('color',[c for rgba in self.colors for c in rgba])
        uv = mesh.uv_layers.new(name='RigDye')
        uv.data.foreach_set('uv',[v for l in mesh.loops for v in self.uvs[l.vertex_index]])
        obj = bpy.data.objects.new(name,mesh)
        scene.collection.objects.link(obj)
        return obj

# Livestock are built along local +X. Body length, height of withers, width,
# clearance, coat, markings. The last four joint groups drive contact and sway.
BEAST, HOOF, MUZZLE, TAIL = 7,8,9,10
ANIMALS = {
    'horse': (1.56,1.60,.56,.915,0x794936,0x39241E),
    'donkey': (1.22,1.20,.48,.64,0x83746C,0x433730),
    'camel': (1.94,1.98,.74,1.04,0xBE884F,0x80512D),
    'ox': (1.72,1.48,.73,.66,0x85553A,0x503329),
    'dog': (.66,.54,.21,.286,0xC18C52,0x7D4C2A),
    'pig': (.91,.635,.404,.225,0x8B6661,0x6E4F49),
}

class Animal(Figure):
    def profile(self, rings, color, n, belly=False):
        # Cross-sections normal to the spine, with lighter hair under the belly.
        start = len(self.vertices)
        for x,y,ry,rz in rings:
            for i in range(n):
                a = tau*i/n
                c = 0xCEB99B if belly and cos(a)<-.79 else color
                self.vert((x,y+ry*cos(a),rz*sin(a)),c,FIXED,.84+.16*cos(a))
        self.shell(start,n)

    def make(self):
        r = self.role
        horse, donkey, camel, ox, dog, pig = [r == k for k in ANIMALS]
        length,h,w,leg,coat,dark = ANIMALS[r]
        n = self.detail(16,9,6)
        self.joint = BEAST
        d = h-leg
        half = length*.5
        spine = [(-1,.56,.13,.23),(-.94,.58,.32,.37),(-.81,.56,.437,.49),
                 (-.6,.55,.452,.5),(-.38,.5,.421,.46),(-.24,.462,.448,.469),
                 (.14,.46,.486,.501),(.39,.48,.482,.494),(.59,.51,.51,.49),
                 (.72,.56,.491,.49),(.85,.59,.423,.402),(.957,.55,.311,.307),(1,.58,.191,.19)]
        if not self.high:
            spine = spine[::2]
        self.profile([(x*half,leg+y*d,a*d,b*w) for x,y,a,b in spine],coat,n,donkey or dog)
        # Fore and hind legs have different carpal and hock silhouettes.
        for front in [1,-1]:
            for s in [-1,1]:
                self.joint = HOOF
                z = s*w*.29
                x = front*half*.73
                elbow = -.09 if front>0 else .15
                knee = .008 if front>0 else -.094
                fat = (.105 if pig or ox else .083)*length
                hoof = .046*length
                rings = [(.028,.57,.75,.018,.7),(.104,.52,.61,-.007,.92),(.17,.403,.44,-.021,.89),
                         (.235,.35,.47,-.024,.92),(.331,.266,.342,knee*.64,1),(.528,.295,.36,knee,1),
                         (.58,.421,.469,knee,.9),(.662,.398,.467,knee*.79,1.),
                         (.874,.639,.71,elbow*.72,.94),(1,.818,1,elbow,.9),
                         (1+d*.29/leg,1.02,1.41,elbow*.54,.93),(1+d*.64/leg,.77,1.11,0,.99)]
                if not self.high:
                    rings = [rings[i] for i in [0,3,5,8,10]]
                first = len(self.vertices)
                self.loft([(leg*y,fat*a,fat*b,z,x+off*half,ao) for y,a,b,off,ao in rings],
                          coat,n=self.detail(9,6,4),
                          f=lambda x,y,z,t:(z,y,-x))
                if not pig and not dog:
                    for i in range(first,len(self.vertices)):
                        shade = max(0.,min(1.,1.62-1.91*self.vertices[i][2]/leg))
                        self.colors[i] = (*Vector(self.colors[i][:3]).lerp(linear(dark),shade),1.)
                self.loft([(0,hoof*.83,hoof,x+.027*length,-z,.67),
                           (.036*length,hoof*.87,hoof,x+.021*length,-z,.89),
                           (.064*length,hoof*.72,hoof*.716,x+.002*length,-z,.91)],
                          0x302626 if not dog else 0xE2CFB9,n=self.detail(8,6,4))
        # Neck reaches forward in an S for camels and arches back into a mane on horses.
        self.joint = BEAST
        neck = [(half*.62,h-.25*d),(half*.91,h-.105*d),(half*1.059,h+.166*d),(half*1.109,h+.49*d)]
        headX,headY = 1.25*half,h+.516*d
        if camel:
            neck = [(half*.633,h-.4*d),(half,h-.381*d),(half*1.13,h-.132*d),
                    (half*1.11,h+.167*d),(half*1.2,h+.48*d)]
            headX,headY = half*1.31,h+.526*d
        if ox or pig:
            neck = [(half*.59,h-.35*d),(half*.943,h-.331*d),(half*1.173,h-.4*d)]
            headX,headY = half*1.22,h-.38*d
        if dog:
            headX,headY = 1.22*half,h+.49*d
        self.pipe([(x,y,0) for x,y in neck],
                  [w*(.44-.22*i/(len(neck)-1)) for i in range(len(neck))],coat,n=n)
        if horse or donkey:
            crest = [(x-.18*d,y+.115*d,0) for x,y in neck]
            self.pipe(crest,[.071,.108,.095,.082] if horse else [.045,.07,.06,.06],dark,n=self.detail(10,7))
            if self.high:
                for j in range(20):
                    a = j/20
                    x,y = half*(.573+.437*a),h+d*(-.025+.685*a)
                    self.pipe([(x,y,0),(x-.057,y-.022,.105),(x-.084,y-.21,.12)], [.027,.031,.002],dark,n=5)
        self.joint = MUZZLE
        # Muzzle rolls downward while the poll stays high.
        size = w*.85 if not dog else w*1.085
        slope = .85 if horse or donkey else .2 if dog or camel else .62
        def xyz(u,v,b):
            return (headX + size*u, headY + size*(v-u*slope),size*b)
        profile = [(-.35,0,.14,.14),(-.193,.002,.343,.293),(-.044,.017,.381,.324),
                   (.14,.026,.366,.29),(.23,.037,.311,.241),(.405,.027,.237,.196),
                   (.567,.01,.239,.204),(.702,.054,.163,.133)]
        self.profile([(*xyz(u,v,0)[:2],a*size,b*size) for u,v,a,b in profile],coat,n,donkey or dog)
        self.ball(xyz(.606,.061,0),(.166*size,.151*size,.201*size),
                  0x362A26 if dog else 0xD8B4A8 if pig else 0xD6C1A8 if donkey else dark,n=n,m=self.detail(7,4,3))
        for s in [-1,1]:
            ear = .642 if donkey else .179 if dog else .309
            self.pipe([xyz(-.14,.228,.174*s),xyz(-.217,.344,.243*s),xyz(-.306,.234+ear,.31*s)],
                      [size*.056,size*.102,.008],dark,n=self.detail(7,5))
            if ox:
                self.pipe([xyz(-.129,.171,s*.193),xyz(-.16,.287,s*.5),xyz(-.271,.462,s*.66),xyz(-.303,.671,s*.7)],
                          [.053,.047,.029,.002],IVORY,n=n)
            if not self.low:
                self.ball(xyz(.088,.148,s*.278),(.057*size,.049*size,.037*size),0x221817,n=7,m=4)
                self.ball(xyz(.663,.135,s*.146),(.042*size,.028*size,.041*size),0x221817,n=6,m=3)
                if self.high:
                    self.ball(xyz(.103,.164,s*.311),(.012*size,)*3,IVORY,n=5,m=3)
                    self.pipe([xyz(.338,-.065,s*.187),xyz(.558,-.083,s*.193),xyz(.707,-.011,s*.098)],.007,0x312421,n=5)
                if horse or donkey or camel:
                    self.pipe([xyz(-.15,.355,s*.111),xyz(-.19,.064,s*.31),xyz(.481,.04,s*.213),
                               xyz(.526,-.158,s*.154),xyz(.522,-.23,0)],.013,0x5A3024,n=5)
                    self.pipe([xyz(.491,.045,s*.213),xyz(.49,.229,0)],.012,0x5A3024,n=5)
                    self.ball(xyz(.46,.046,s*.214),(.025,.025,.023),GOLD,n=6,m=3)
        self.joint = TAIL
        if pig or dog:
            self.pipe([(-half*.87,h-.17*d,0),(-half*1.09,h-.15*d,0),(-half*1.21,h*1.12,.02),
                       (-half*1.175,h*1.247,.04),(-half*1.06,h*1.258,.05)],
                      [.09*w,.103*w,.096*w,.073*w,.009],dark,n=self.detail(10,6,4))
        else:
            self.pipe([(-half*.87,h-.17*d,0),(-half*1.061,h-.245*d,0),(-half*1.175,h*.8,.04),
                       (-half*1.197,h*.638,.063),(-half*1.205,h*.52,.06),(-half*1.266,h*.392,.04)],
                      [.09*w,.138*w,.137*w,.102*w,.089*w,.012],dark,n=self.detail(10,6,4))
        self.joint = BEAST
        if horse or camel or donkey:
            if camel:
                for s in (-1,1):
                    self.loft([(h-.18,.429,.34,s*.363,0,.72),(h+.075,.33,.26,s*.356,0,.91),
                               (h+.225,.23,.197,s*.315,0,.97),(h+.324,.077,.095,s*.304,0,1.)],coat,n)
            self.loft([(h-.095,length*.209,w*.631),(h+.052,length*.207,w*.645)],
                      RED if horse else 0x8E4B37,n)
            self.loft([(h-.032,length*.212,w*.649),(h-.005,length*.211,w*.652)],GOLD,n)
            if horse:
                self.loft([(h+.046,.214,.178),(h+.146,.257,.189),(h+.181,.229,.144)],dark,n)
            for s in [-1,1]:
                if not self.low:
                    for ix in [-.147,.115]:
                        self.pipe([(ix*length,h-.027,s*w*.553),(ix*length,h-.42*d,s*w*.509),
                                   (ix*length,h-.858*d,s*w*.399),(ix*length,h-d,0)],.021,dark,n=6)
                if not horse:
                    # Loaded coal panniers on the donkeys, textile bales on the camels.
                    z = s*w*.637
                    self.loft([(leg+d*.182,length*.186,.1*w,0,z,.69),(leg+d*.246,length*.229,.194*w,0,z,.89),
                               (leg+d*.72,length*.234,.211*w,0,z,.97),(leg+d*.787,length*.186,.179*w,0,z,1.)],
                              0xA77C48 if donkey else 0x9D6944,n)
                    if donkey and not self.low:
                        for k in range(6):
                            self.ball((length*(k-2.5)*.052,h-.24*d,z),(.076,.081,.077),INK,n=6,m=3)
                    if camel:
                        self.pipe([(-length*.234,h-.105,z),(length*.234,h-.105,z)],.133,0xD6AD6A,n=n)
                    if not self.low:
                        for k in (-1,1):
                            x = k*length*.126
                            self.pipe([(x,h+.05,s*w*.36),(x,h+.047,s*w*.736),(x,leg+.7*d,s*w*.857),
                                       (x,leg+.24*d,s*w*.839),(x,leg+.174*d,s*w*.631)],.021,0x694329,n=5)
        return self.build_mesh()

models = [Figure(role, lod).make() for lod in (0,1,2) for role in PEOPLE]
models += [Animal(role, lod).make() for lod in (0,1,2) for role in ANIMALS]
glb = ROOT/'assets'/'people.glb'
bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_yup=True,export_animations=False,
                          export_materials='NONE',export_vertex_color='ACTIVE',export_active_vertex_color_when_no_material=True)
for lod in range(3):
    counts = [sum(len(p.vertices)-2 for p in o.data.polygons) for o in models if o.name.endswith(f'_{lod}')]
    print(f'LOD{lod}: {min(counts)}–{max(counts)} triangles')

# Arrange editable previews by detail level. Tint a second colour layer so the
# original neutral dye masks in Paint are preserved for re-export.
material = bpy.data.materials.new('Costume')
material.use_nodes = True
nodes = material.node_tree.nodes
vertex = nodes.new('ShaderNodeVertexColor')
vertex.layer_name = 'Preview'
bsdf = nodes.get('Principled BSDF')
bsdf.inputs['Roughness'].default_value = .78
material.node_tree.links.new(vertex.outputs[0], bsdf.inputs['Base Color'])
for i,obj in enumerate(models):
    role,lod = obj.name.split('_')
    if role in ANIMALS:
        obj.location = ((list(ANIMALS).index(role)-2.5)*3.7, 9+int(lod)*3, 0)
    else:
        obj.location = ((i%len(PEOPLE)-(len(PEOPLE)-1)/2)*1.14, int(lod)*3, 0)
    mesh = obj.data
    mesh.materials.append(material)
    preview = mesh.color_attributes.new(name='Preview',type='FLOAT_COLOR',domain='POINT')
    original = mesh.color_attributes['Paint']
    uv = mesh.uv_layers['RigDye']
    for l in mesh.loops:
        j = l.vertex_index
        c = Vector(original.data[j].color[:3])
        if round(1-uv.data[l.index].uv.y) in (DYE,SILK):
            c *= linear(PEOPLE[role])
        preview.data[j].color = (*c,1.)
    mesh.color_attributes.active_color = preview
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.shading.color_type='VERTEX'
            area.spaces.active.region_3d.view_distance=10
source = ROOT/'blender'/'source'
source.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(source/'people.blend'),compress=True)
