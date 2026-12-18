"""Spydon, super mode. Millimetres, facing -Y, fitted to the rising neck."""
from math import cos, sin, pi, sqrt, hypot
from mathutils import Vector as V
from b02.shell02 import Skin, X, Y, Z


def steps(n):
    return [i/n for i in range(n+1)]


def profile(table, h):
    for a,b in zip(table,table[1:]):
        if h<=b[0]:
            t=max(0,(h-a[0])/(b[0]-a[0]))
            return [x+(y-x)*t for x,y in zip(a[1:],b[1:])]
    return table[-1][1:]


class Head(Skin):
    def panel(self,name,mat,fn,w,h,return_depth,r):
        rows=[]
        for u in steps(w):
            row=[fn(u,v) for v in steps(h)]
            rows.append(row+[p+Y*return_depth for p in reversed(row)])
        return self.stack(name,mat,rows,r,True)

    def skull(self):
        # Lower casting. The pocket on the nape is sunk into the shell, with a
        # red bottom visible through the curved lip even from three quarters.
        shape=[(1792,62,67),(1797,75,79),(1814,89,95),(1840,98,103),
               (1880,106,112),(1913,109,116),(1932,108,115),(1938,103,111)]
        grid=sorted({z for z,*_ in shape}|set(range(1840,1938,3)))
        angles=[j*.028 for j in range(-20,21)]
        angles+=[.56+(2*pi-1.12)*j/54 for j in range(1,54)]
        rings=[]
        for z in grid:
            w,d=profile(shape,z)
            row=[]
            for a in angles:
                x=w*sin(a)
                radius=hypot(x,z-1887)
                y=5+d*cos(a)
                if cos(a)>0 and radius<46:
                    depth=profile([(0,26),(30,24),(34,23),(36,19),
                                   (38,7),(40,1.5),(43,-.7),(46,0)],radius)[0]
                    y-=depth
                row.append((x,y,z))
            rings.append(row)
        self.stack('Nape / pocket casting','sun',rings,smooth=True)
        self.stack('Nape / recessed port','darkred',[
            [(x,96-.004*x*x+.122*z+dy,1887+z)
             for x,z in [(r*cos(i*pi/24),r*sin(i*pi/24)) for i in range(48)]]
            for r,dy in [(37,-14),(36,-2),(34,0),(26,.5),(16,.9),(8,1.05),(1,1.1)]],smooth=True)
        self.round('Cap / shadow line','line',(0,4,0),Z,[(1928,107,113),
                   (1931,110,117),(1940,110,117),(1944,108,114)],72)
        # The spider's fine web is fitted to the same profile as the dome.
        dome=[(1932,107,114),(1937,110,116),(1946,110,118),
              (1962,109,120),(1980,106,119),(1998,101,113),
              (2018,92,104),(2034,80,92),(2049,66,76),
              (2061,48,57),(2068,31,38),(2072,16,21),(2073,5,7)]
        self.round('Cap / piano black dome','onyx',(0,-2,0),Z,dome,80)

        def point(x,z,relief=0):
            w,d=profile(dome,z)
            return V((x,-2-d*sqrt(max(.001,1-(x/w)**2))-relief,z))
        for i in range(-2,3):
            self.tube('Web / spoke','nickel',
                      [point(i*(6+19*u),1960+u*(94-6*i*i),.35) for u in steps(22)],1.2)
        for base,rise,span in [(1973,17,38),(1991,18,52)]:
            self.tube('Web / curved thread','nickel',
                      [point(span*t,base+rise*(1-t*t),.46) for t in [2*u-1 for u in steps(32)]],1.25)
        self.lens('Web / abdominal jewel','nickel',point(0,1971,1),21,10.4,14,.86)
        for s in (-1,1):
            self.lens('Web / eye','nickel',point(s*14,1993,1),6,4.8,6,n=24)
            # Hinge ends tuck behind the tips of the cheek returns.
            self.disc('Temple / shadow','line',(s*103,-28,1927),X,31,18,3)
            self.disc('Temple / hinge','nickel',(s*110,-28,1927),X,28,16,5)
            self.round('Temple / domed cap','nickel',(s*115,-28,1927),s*X,
                       [(0,24,24),(3,23,23),(5,20,20),(6,14,14),(6.5,5,5)],36)

    def crest(self):
        # Cross-sections sweep continuously across the nose into the two
        # blades. Each row describes the inside and outside edges, then depth.
        line=[(0,1946,0,1881,48),(11,1948,10,1888,47),(21,1952,15,1902,46),
              (30,1958,21,1916,45),(37,1965,30,1928,44),(43,1973,44,1938,44),
              (48,1983,63,1946,44),(51,1994,81,1951,42),(52,2006,90,1956,41),
              (52,2018,93,1966,40),(51,2031,94,1983,39),(49,2044,93,2009,38),
              (46,2056,91,2038,37),(42,2069,88,2061,36),(37,2081,83,2080,33),
              (33,2091,78,2099,30),(32,2102,65,2118,26),(32,2117,50,2133,19),
              (33,2130,43,2139,12),(35,2138,39,2140,6)]
        def blade(s,t):
            a,h,b,k,d=t
            outline=[]
            for f,q in [(0,.2),(.03,.08),(.12,.02),(.58,0),(.89,.035),
                        (.98,.1),(1,.19),(1,.84),(.94,.97),(.85,1),
                        (.13,1),(.025,.94),(0,.82)]:
                x=a*(1-f)+b*f
                z=h*(1-f)+k*f
                y=-143+.0041*x*x+.185*max(z-1930,0)+d*q
                outline.append((s*x,y,z))
            return outline
        rings=[blade(-1,row) for row in line[:0:-1]]+[blade(1,row) for row in line]
        self.stack('Crest / seamless wishbone','sun',rings,smooth=True)
        # The outer tines start at the temple hinges. A narrow slot separates
        # each pair above the ear, opening out towards their unequal tips.
        crown=[(1946,76,104,-74,-9),(1950,75,115,-76,-6),(1956,75,120,-75,-5),
               (1966,78,121,-72,-6),(1980,84,121,-67,-8),(1995,92,121,-61,-10),
               (2010,97,121,-56,-12),(2034,98,120,-51,-13),(2051,95,119,-48,-13),
               (2068,89,115,-46,-14),(2083,82,108,-44,-16),(2095,79,101,-43,-18),
               (2107,79,91,-41,-22),(2114,80,85,-38,-28),(2116,81,83,-36,-31)]
        for s in (-1,1):
            self.stack('Crest / outer tine','sun',[
                [(s*(x0+(x1-x0)*f),y0+(y1-y0)*q,z) for f,q in
                 [(0,.19),(.07,.06),(.21,.01),(.69,0),(.90,.05),(.98,.16),
                  (1,.48),(.97,.81),(.85,.97),(.6,1),(.16,.98),(.04,.84)]]
                for z,x0,x1,y0,y1 in crown],1.8,True)

    def visor(self):
        # The red ribbon sits in a black seal, narrowing towards the bridge.
        for s in (-1,1):
            def lens(u,v,rim=False):
                x=13+85*u+1.25*u**4*sin(pi*v)
                bottom=1894+15*u+5*u*u
                top=1900+53*(1-(1-u)**3.15)+3*u
                if rim:
                    x+=3.8*u-3
                    top+=3
                    bottom-=4
                z=bottom+(top-bottom)*v
                y=-135+.00485*x*x-5*sin(pi*u)*sin(pi*v)+23*u**6+(3 if rim else 0)
                return V((s*x,y,z))
            self.panel('Sight / seal','line',lambda u,v:lens(u,v,True),24,6,45,2)
            self.b='Visor'
            self.panel('Sight / ruby wraparound','ruby',lens,26,7,15,1.7)
            self.b='Helmet'

    def jaw(self):
        # A recessed trapezoid. The bright, folded louvers stay distinct in
        # profile, with a stepped lip and a dark root behind each vane.
        def face(u,v):
            a=abs(u)
            return V((u*(30+22*v),-130-8*v+11*a*a,
                      1788+89*v+(7+5*v)*min(1,a*1.75)))
        self.panel('Muzzle / gasket','line',lambda u,v:face(2*u-1,v),28,9,65,2)
        for i in range(6):
            def vane(u,v):
                p=face((2*u-1)*.96,(i+.06+.815*v)/6)
                return p-Y*(3+2.8*sin(.92*pi*v)+2*v)
            self.panel('Muzzle / folded louvre','nickel',vane,24,5,11,.86)
        for s in (-1,1):
            def cheek(u,v):
                start=29+22*v
                stop=63+32*v+7*sin(pi*v)
                x=start+(stop-start)*u
                y=-137+.00448*x*x+14*(1-v)+14*max(0,(u-.71)/.29)
                z=1788+100*v+u*(10+4*v)+9*u**4
                return V((s*x,y,z))
            self.panel('Jaw / cheek plane','sun',cheek,16,9,53,2.75)
            def edge(u,v):
                p=cheek(.94+u*.06,v)
                return p+V((s*(1+3*u),2+17*u,2))
            self.panel('Jaw / cheek bevel','amber',edge,5,8,23,1.35)
            self.stack('Jaw / flared side plate','sun',[
                [(s*(x+f*w),y+q*d,z+q*lift) for f,q in
                [(-1,-.9),(.07,-1),(.68,-.69),(1,-.32),(1,.46),(.66,1),(-1,1)]]
                for z,x,w,y,d,lift in [(1800,61,11,-56,20,8),(1819,75,13,-49,28,10),
                  (1858,89,18,-41,33,7),(1896,94,18,-42,34,-3),(1905,94,14,-50,27,-5)]],3)
        def rail(u,v):
            a=abs(u*2-1)
            x=105*(u*2-1)
            lo=1874+13*min(1,a*3.4)+6*a*a
            hi=1894+18*a+5*a*a
            return V((x,-140+.00463*x*x-1.8*sin(pi*v)+24*a**7,lo+(hi-lo)*v))
        self.panel('Jaw / upper rail','sun',rail,44,5,33,2)


def build(M):
    head=Head(M,True)
    head.b='Helmet'
    head.skull()
    head.crest()
    head.visor()
    head.jaw()
