"""B04. Split cast brow, ruby sights and layered respirator. Authoring units mm."""
from math import sin, cos, pi
from mathutils import Vector as V
from b02.shell02 import Skin, X,Y,Z

def seq(n):
    return [j/n for j in range(n+1)]

class Head(Skin):
    def patch(self,name,mat,fn,n,thickness,edge):
        rows=[]
        for u in seq(n):
            row=[fn(u,v) for v in seq(8)]
            rows.append(row+[p+thickness for p in reversed(row)])
        return self.stack(name,mat,rows,edge,True)

    def crown(self):
        self.b='Crown'
        # A swept centre arris and two overhanging eaves. The whole casting,
        # including the four vent slots, becomes the hatch in the short pose.
        def roof(u,v):
            a=abs(u)
            x=156*u*(1-.025*v-.117*v*v-.19*v**6)
            y0=-174+28*a+62*max(0,(a-.65)/.35)
            y1=151-23*a*a-52*a**7
            y=y0+(y1-y0)*v
            c=sin(pi*v)
            z=2057-43*a+(74.4-27*a**1.64)*c-97*v**6+15*a*v**6
            return V((x,y,z))
        def rim(u,v):
            a=abs(u);x,y,z=roof(u,v)
            low=1972+31*min(1,(a/.61)**1.31)+16*max(0,(a-.65)/.35)
            return V((x*(.968-.027*v),y+3-5*v,low+23*sin(pi*v)-v**4*(low-1928-13*a)))
        rings=[]
        us=[-.99,-.975,-.94,-.90,-.85,-.8,-.75,-.7,-.675,-.65,-.625]+[-.6+.025*i for i in range(49)]+[.625,.65,.675,.7,.75,.8,.85,.90,.94,.975,.99]
        for u in [-1]+us+[1]:
            contour=[roof(u,v) for v in seq(30)]
            contour+=[rim(u,v) for v in reversed(seq(30))]
            rings.append(contour)
        self.stack('Crown / winged silver brow','silver',rings,2.6,True)
        for s in (-1,1):
            def slot(u,v):
                a=s*(.699+.233*u)
                return rim(a,0).lerp(roof(a,0),.25+.36*v)+V((s*.92,-.85,0))
            self.patch('Crown / lateral intake','black',slot,12,V((-s*8,7,0)),1)
            for v0 in (.146,.219):
                def flute(u,v):
                    a=s*(.106+.592*u)
                    v1=v0+.042*u+.034*v
                    return roof(a,v1)+V((s*.35,-.43,.63))
                self.patch('Crown / paired vent','line',flute,32,V((0,1,-3)),.62)
        # Dark flexible lining visible only from below.
        self.stack('Crown / brow seal','line',[[rim(u,v)+V((0,3,d)) for u in us] +
                   [rim(u,v)+V((0,9,d)) for u in reversed(us)] for v,d in [(0,-2.8),(.003,3)]],.6,True)

    def eyes(self):
        for s in (-1,1):
            def lens(u,v,k=0):
                lo=1964-18*sin(pi*u)**.79-6*u+19*u**6
                hi=1984+26*u+10*sin(pi*u)
                return V((s*(1.1+99*u),-142+59*u**2-5*sin(pi*v)*sin(pi*u)-k,
                         lo+(hi-lo)*v))
            self.b='Helmet'
            self.patch('Optic / recessed well','line',
                       lambda u,v:lens(u,v,-9)+V((s*4*u,0,10*v-6)),28,Y*34,1.2)
            self.b='Visor'
            self.patch('Optic / ruby crystal','ruby',lens,32,Y*14,1.7)
            self.tube('Optic / catchlight','glint',
                      [lens(.793+v*.042,.38+v*.21,1.05) for v in seq(6)],1.44)
            self.b='Helmet'
            self.tube('Optic / violet seal','lilac',[lens(u,0,-1)-Z*6 for u in seq(26)],3.1)

    def mask(self):
        self.b='Helmet'
        # The lips of the separate silver vanes stand proud of the shadowed gasket.
        def pos(u,v):
            t=abs(u)
            return V((u*(41+11*sin(v*pi*.83)),-145-13*v+27*t**1.12,
                      1841+96*v+(13+8*v)*(1-t**1.2)))
        self.patch('Grille / rim','shadow',lambda u,v:pos(u*2-1,v),24,Y*41,2)
        for i in range(4):
            def blade(u,v):
                a=2*u-1
                p=pos(a*.92,(i+.035+v*.842)*.25)
                return p-Y*(6+4*sin(pi*v*.89)+2*v)
            self.patch('Grille / nickel chevron','silver',blade,24,Y*16,1.15)
        # Tapered lower jaw, folded up to the outer ear hinges.
        self.stack('Grille / chin','silver',[
            [(w*x,cy+y*d,z+dz) for x,y,dz in [(-1,.15,3),(-.83,-.48,0),(0,-1,3),
                (.83,-.48,0),(1,.15,3),(.83,1,7),(-.83,1,7)]] for z,w,cy,d in
            [(1826,32,-92,40),(1833,37,-100,45),(1864,44,-108,33),(1873,45,-106,30)]],3)
        for s in (-1,1):
            self.stack('Mandible / cheek guard','silver',[
                [(s*(x+w*i),y+d*j,z+k) for i,j,k in
                 [(-1,-.31,0),(-.43,-1,-2),(.59,-.62,0),(1,-.18,2),
                  (1,.44,3),(.36,1,4),(-.73,1,3),(-1,.74,1)]] for z,x,w,y,d in
                 [(1820,41,6,-100,22),(1840,54,11,-98,35),(1864,67,14,-82,47),
                  (1880,76,18,-76,45),(1894,83,16,-63,39)]],2.6)
            self.stack('Mandible / side return','chrome',[
                [(s*(x+w*i),y+d*j,z) for i,j in [(-1,-1),(.42,-1),(1,-.68),
                 (1,.61),(.57,1),(-1,1)]] for z,x,w,y,d in
                [(1841,69,13,-48,30),(1865,87,18,-42,53),(1897,98,17,-36,49),
                 (1911,99,15,-14,27),(1939,104,12,2,19),(1955,107,12,1,21)]],3.1)

    def casing(self):
        self.b='Helmet'
        self.round('Casing / violet skull','purple',(0,4,0),Z,
            [(1831,56,78),(1839,79,88),(1852,94,92),(1884,104,100),(1912,112,111),
             (1952,117,114),(1991,122,119),(2014,112,106),(2033,96,94),(2047,72,72)],68,.85)
        self.round('Casing / lower seal','shadow',(0,7,0),Z,
            [(1820,66,63),(1824,80,72),(1837,86,75),(1846,89,75)],56,.79)
        for s in (-1,1):
            def cheek(u,v):
                h=1870+v*83+31*u**5*v+11*u-11*sin(pi*u)*v
                return V((s*(34+u*71+8*v*u),-122+68*u**2-6*v,h))
            self.patch('Casing / swept cheek','purple',cheek,24,Y*48,3.8)
            for mat,x,r,w in [('shadow',116,44,16),('black',123,40,16),
                              ('silver',129,36,15),('chrome',136,31,8)]:
                self.disc('Temple / rotary bearing',mat,(s*x,2,1961),X,r,w,3)
            self.round('Temple / ear cup','silver',(s*135,2,1961),X*s,
                       [(0,29,29),(4,28,28),(8,24,24),(11,18,18),(13,6,6)],38)
        # Rear cowl and two partly shielded lines on the nape.
        for z,w,d in ((1872,101,98),(1907,111,110)):
            self.tube('Casing / rear seam','plum',[(w*sin(u),5+d*(1-abs(sin(u))**(2/.85))**.425,z)
                       for u in [(i-16)*.049 for i in range(33)]],1.65)

def build(M):
    g=Head(M,True)
    g.casing()
    g.eyes()
    g.mask()
    g.crown()
