"""Kuwagiro. Enamel shells, expression, mechanical head and double crown.
All authoring coordinates are in millimetres. Y negative looks at the viewer.
"""
import bpy,bmesh
from mathutils import Vector as V, Matrix
from math import sin,cos,pi,sqrt,radians,copysign
X=V((1,0,0));Y=V((0,1,0));Z=V((0,0,1))
def side(s):return '.L' if s>0 else '.R'
def bevelbox(w,h,c):
    return [(-w+c,-h),(w-c,-h),(w,-h+c),(w,h-c),(w-c,h),(-w+c,h),(-w,h-c),(-w,-h+c)]
def signpow(x,p):return copysign(abs(x)**p,x)

class Skin:
    def __init__(self,M,hero):
        self.m=M
        self.prefix='S.' if hero else 'N.'
        self.hero=hero
        self.b='Trunk'
        self.d=198 if hero else 0
    def solid(self,name,mat,verts,faces,r=0,smooth=False):
        name=self.prefix+self.b+' | '+name
        me=bpy.data.meshes.new(name)
        me.from_pydata(verts,[],faces)
        me.materials.append(self.m[mat])
        bm=bmesh.new();bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(me);bm.free();me.update()
        ob=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(ob)
        ob['part']=self.b
        for p in me.polygons:p.use_smooth=smooth or bool(r)
        if r:
            bevel=ob.modifiers.new('Edge radii','BEVEL');bevel.width=r;bevel.segments=4
            bevel.harden_normals=True;bevel.limit_method='ANGLE';bevel.angle_limit=.38
            weight=ob.modifiers.new('Face normals','WEIGHTED_NORMAL');weight.keep_sharp=True
        return ob
    def stack(self,name,mat,rings,r=0,smooth=False):
        n=len(rings[0]);v=[p for a in rings for p in a]
        faces=[(i*n+j,i*n+(j+1)%n,(1+i)*n+(j+1)%n,(1+i)*n+j) for i in range(len(rings)-1) for j in range(n)]
        faces+=[tuple(range(n)),tuple(range(len(v)-n,len(v)))]
        ob=self.solid(name,mat,v,faces,r,smooth)
        if smooth:
            for p in ob.data.polygons[-2:]:p.use_smooth=False
        return ob
    def plate(self,name,mat,pts,y,t,r=0,sign=1):
        return self.stack(name,mat,[[(sign*x,q,z) for x,z in pts] for q in [y-t*.5,y+t*.5]],r)
    def box(self,name,mat,center,dims,r=1,cut=0):
        x,y,z=center;w,t,h=dims
        outline=bevelbox(w*.5,h*.5,cut) if cut else [(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)]
        return self.plate(name,mat,[(x+u,z+v) for u,v in outline],y,t,r)
    def round(self,name,mat,p,dir,profile,n=44,power=1):
        w=V(dir).normalized();u=Y if abs(w.x)>.95 else X
        u=(u-w*u.dot(w)).normalized();v=w.cross(u)
        rings=[]
        for t,a,b in profile:
            rings.append([V(p)+w*t+u*(a*signpow(cos(2*pi*j/n),power))+v*(b*signpow(sin(2*pi*j/n),power)) for j in range(n)])
        return self.stack(name,mat,rings,smooth=True)
    def lens(self,name,mat,p,rx,ry,rz,power=1,n=36):
        return self.round(name,mat,p,-Y,[(ry*sin(t*pi/32),rx*cos(t*pi/32),rz*cos(t*pi/32)) for t in range(-15,16)],n,power)
    def disc(self,name,mat,p,axis,r,h,edge=1.7):
        b=min(r*.42,h*.49,edge)
        half=[(-h*.5+b*(1-cos(a*pi/6)),r-b*(1-sin(a*pi/6))) for a in range(4)]
        self.round(name,mat,p,axis,[(z,a,a) for z,a in half+[(-z,a) for z,a in reversed(half)]],32)
    def tube(self,name,mat,pts,r):
        pts=[V(p) for p in pts];rings=[]
        for i,p in enumerate(pts):
            w=(pts[min(len(pts)-1,i+1)]-pts[max(i-1,0)]).normalized()
            u=w.cross(Y if abs(w.y)<.99 else X).normalized();v=w.cross(u)
            rings.append([p+r*(u*cos(j*pi/6)+v*sin(j*pi/6)) for j in range(12)])
        self.stack(name,mat,rings,smooth=True)
    def hull(self):
        d=self.d
        # Shield with compound taper, broad planar front and rolled transverse flanks.
        rows=[(655,112,107),(659,122,111),(671,128,119),(717,143,132),
              (793,172,148),(820,180,152),(860,182,155),(971,183,155),
              (1060,181,150),(1084,175,144),(1092,159,136)]
        self.round('Abdominal clamshell','green',(0,0,d),Z,rows,n=80,power=.43)
        def extent(z):
            for a,b in zip(rows,rows[1:]):
                if a[0]<=z<=b[0]:
                    t=(z-a[0])/(b[0]-a[0]);return [a[i]*(1-t)+b[i]*t for i in [1,2]]
            return rows[-1][1:]
        def face(x,z):
            w,h=extent(z)
            return -h*(max(0,1-abs(x/w)**(2/.43)))**(.43/2)
        def skin(name,mat,table,depth,thick):
            seg=36
            verts=[];f=[];layers=len(table);L=(seg+1)*layers
            for dd in (depth,depth-thick):
                for z,w in table:
                    for k in range(seg+1):
                        x=w*(2*k/seg-1);verts.append((x,face(x,z)-dd,z+d))
            for i in range(layers-1):
                for j in range(seg):
                    a=i*(seg+1)+j
                    for off in (0,L):
                        t=a+off;f.append((t,t+1,t+seg+2,t+seg+1))
                for a in (i*(seg+1),i*(seg+1)+seg):f.append((a,a+seg+1,a+seg+1+L,a+L))
            for i in range(seg):
                for j in (i,L-seg-1+i):f.append((j,j+1,j+1+L,j+L))
            self.solid(name,mat,verts,f,min(1.1,thick*.29))
        black=[(718,86),(722,95),(730,99),(793,122),(818,128),(837,130),(860,130),(971,130),(1060,130),(1084,126)]
        skin('Recess reveal','dark',[(z,w+3) for z,w in black],2,5)
        skin('Twin black enamel panels','obsidian',black,4,4)
        skin('Divider seat','line',[(z,11) for z,w,h in rows],6,7)
        skin('Silver carapace division','silver',[(z,8) for z,w,h in rows],9,5)
        # Reversed triangular ruby under the lower face rail.
        for name,key,w,bot,top,y in [('Setting','dark',71,1009,1086,-159),('Triangle bezel','silver',65,1016,1084,-166),('Triangle ruby','badge',47,1032,1079,-173)]:
            self.plate(name,key,[(-w,top),(w,top),(0,bot)],y,10,3).location.z=d
        # Rear sliding lock and inset hardware, following the toy rear view.
        self.box('Rear service flange','deep',(0,149,916+d),(237,23,280),7,34)
        self.box('Rear panel','green',(0,159,916+d),(217,16,261),6,31)
        self.box('Rail channel','line',(0,168,955+d),(58,11,172),4,22)
        self.box('Lock slide','dark',(0,173,973+d),(36,8,130),3,11)
        self.box('Carriage','silver',(0,181,1004+d),(45,17,58),5,8)
        self.disc('Spring lock','gold',(0,192,1006+d),Y,13,10)
        self.disc('Lock dimple','dark',(0,197,1006+d),Y,5,3)
        for s in (-1,1):
            for z in [811,1015]:
                self.disc('Rear pin','deep',(s*78,167,z+d),Y,7,4)
                self.disc('Retainer','line',(s*78,170,z+d),Y,4,3)
            for z in [869,887,905,923]:
                self.box('Heat sink','dark',(s*183,18,z+d),(5,110,7),2.2)
            self.box('Flank seam','deep',(s*181,0,946+d),(5,8,218),2)
        self.box('Throat','rubber',(0,1,1084+d),(267,244,61),12,24)
    def frame(self):
        d=self.d;self.b='Frame'
        def p(name,key,outline,y,t,r):
            return self.plate(name,key,[(x,z+d) for x,z in outline],y,t,r)
        p('Inner skull','deep',[(-203,1154),(-142,1080),(142,1080),(203,1154),(205,1316),(155,1368),(-155,1368),(-205,1316)],8,315,16)
        p('Chin foundation','silver',[(-190,1186),(-190,1131),(-136,1080),(136,1080),(190,1131),(190,1186)],-3,334,9)
        p('Silver jaw rim','silver',[(-191,1231),(-191,1142),(-145,1098),(145,1098),(191,1142),(191,1231),
                 (160,1231),(160,1154),(137,1131),(-137,1131),(-160,1154),(-160,1231)],-162,43,6)
        p('Facial gasket','dark',[(-157,1326),(-157,1156),(-134,1131),(134,1131),(157,1156),(157,1326)],-157,31,5)
        self.box('Eye recess','black',(0,-170,1224+d),(298,13,172),6,22)
        for s in (-1,1):
            self.b='Side'+side(s)
            self.plate('Temple housing','green',[(x,z+d) for x,z in [(143,1196),(207,1196),(215,1205),(215,1342),(176,1372),(143,1372)]],-8,345,11,s)
            self.box('Temple return','deep',(s*196,12,1200+d),(29,302,16),4)
            self.disc('Hatch pivot','dark',(s*213,14,1287+d),X,32,9,2)
            self.disc('Cap','green',(s*218,14,1287+d),X,25,10,2)
            self.disc('Axle','silver',(s*224,14,1287+d),X,8,4,1)
            self.box('Visor runner','dark',(s*143,-170,1247+d),(11,24,136),4)
            self.b='Frame'
            self.disc('Bearing','dark',(s*100,168,1149+d),Y,27,17,3)
            self.disc('Bearing cap','green',(s*100,178,1149+d),Y,22,8,2)
        self.box('Back cover','green',(0,164,1280+d),(385,42,153),14,26)
        self.box('Stamped inset','deep',(0,185,1280+d),(211,7,72),3,8)
        for j in range(5):
            self.box('Rear louvre','green',(0,190,(1256+j*12)+d),(174,10,6),2)
        self.disc('Rear neck lock','rubber',(0,173,1143+d),Y,18,21)
        self.disc('Lock button','deep',(0,185,1143+d),Y,13,6)
        for s in (-1,1):
            self.disc('Lid bearing','dark',(s*156,-35,1363+d),Y,25,265,4)
            self.disc('Lid pin','silver',(s*156,-169,1363+d),Y,14,7,2)
            self.disc('Lid pin core','deep',(s*156,-174,1363+d),Y,8,6,1)
    def eyes(self):
        for s in (-1,1):
            self.b='Eye'+side(s)
            self.lens('Ocular trim','dark',(s*69,-175,1218),69,8,70)
            self.lens('Porcelain eye','white',(s*69,-182,1218),65,12,65,n=52)
            self.lens('Pupil','pupil',(s*46,-194,1220),26.5,5,41,n=44)
            self.lens('Catchlight','glint',(s*46-10,-199,1236),6.25,2,8.6)
            self.lens('Lower glint','glint',(s*46-8,-199,1205),3.25,1.4,4.2)
        self.b='Frame'
        self.box('Brow damper','obsidian',(0,-181,1284),(290,22,23),6)
    def glare(self):
        for s in (-1,1):
            self.b='Lid'+side(s)
            # Animated brow stops slide out from under the black forehead.
            arc=[(69+64*cos(a),min(1270,1210+64*sin(a))) for a in [.6+i*.126 for i in range(21)]]
            self.plate('Focus shutter','white',[(5,1211),(122,1246),*arc],-201,2.4,.6,s)
            self.plate('Fine black lower lip','line',[(5,1211),(122,1246),(122,1248),(5,1213)],-202.5,1.2,.38,s)

    def hatch(self):
        # Green underpanels and individual roller hinges on a split lacquer roof.
        for s in (-1,1):
            self.b='Crown'+side(s)
            if not self.hero:
                self.box('Split top','obsidian',(s*78,0,1367),(154,321,29),6)
                self.box('Lacquer visor','obsidian',(s*73,-174,1326),(145,54,96),5)
                self.box('Join at visor','black',(s*73,-201,1325),(145,3,4),1.4)
                self.box('Rear crown rail','deep',(s*74,134,1381),(136,28,7),3)
                self.box('Upper ridge','black',(s*73,-167,1373),(140,47,7),3)
                self.box('Underside','green',(s*79,-13,1348),(137,282,14),6)
            else:
                def wing(name,mat,outline,y,t,r):
                    # Local wing plane ascends away from the shoulder.
                    return self.plate(name,mat,[(x+187,1561+h+.255*x) for x,h in outline],y,t,r,s)
                wing('Raised roof panel','green',[(-11,-24),(27,-47),(195,-35),(209,0),(202,19),(5,24)],-6,254,8)
                wing('Dark lower flange','obsidian',[(22,-46),(195,-34),(205,-4),(25,-8)],-6,256,5)
                wing('Flash channel','deep',[(30,-9),(100,-8),(111,3),(99,16),(29,15),(19,4)],-136,9,3)
                wing('Inlaid metal','silver',[(34,-5),(96,-5),(103,3),(96,11),(34,11),(26,4)],-141,6,2)
                wing('Turnback','deep',[(0,-14),(32,-16),(43,27),(25,34),(1,23)],-3,245,4)
                self.disc('Turnback joint','deep',(s*189,-7,1552),Y,38,249,4)
                self.disc('Pivot cap','green',(s*189,-135,1552),Y,29,12,3)
                self.disc('Stud','silver',(s*189,-141,1552),Y,10,4,1)
    def horns(self):
        for s in (-1,1):
            self.b='Antler'+side(s)
            if self.hero:
                # Long mandible with recessed gold lands and two inward teeth.
                outline=[(90,1672),(88,1740),(97,1788),(148,1850),(159,1949),(102,2031),(103,2051),
                         (202,1974),(205,1952),(185,1813),(134,1752),(127,1698)]
                inlays=[[(101,1726),(109,1785),(153,1841),(174,1821),(124,1750),(118,1718)],
                         [(157,1857),(168,1952),(190,1960),(177,1839)],
                         [(114,2030),(183,1970),(166,1965)]]
                teeth=[[(157,1907),(122,1916),(123,1932),(162,1940)],[(151,1859),(117,1874),(119,1893),(157,1895)]]
                y=0;th=67
            else:
                outline=[(90,1353),(59,1387),(129,1429),(133,1539),(45,1622),(44,1648),
                  (64,1643),(177,1580),(193,1563),(197,1541),(192,1404),(150,1351)]
                inlays=[[(91,1389),(143,1421),(170,1404),(135,1356),(118,1356)],
                         [(144,1437),(145,1536),(180,1554),(175,1420)],
                         [(61,1631),(169,1565),(139,1550),(62,1620)]]
                teeth=[[(139,1470),(101,1469),(101,1446),(136,1428)],[(138,1530),(102,1517),(103,1493),(139,1482)],
                       [(90,1367),(58,1380),(60,1416),(78,1424),(119,1392)]]
                y=9;th=69
            self.plate('Fork','green',outline,y,th,5,s)
            for i,poly in enumerate(teeth):self.plate('Inner tooth '+str(i+1),'green',poly,y,th-10,4,s)
            for j,poly in enumerate(inlays):
                center=tuple(sum(k)/len(poly) for k in zip(*poly))
                outer=[(center[0]+(x-center[0])*1.1,center[1]+(z-center[1])*1.05) for x,z in poly]
                self.plate('Gold seat','dark',outer,y-th/2-.4,3.6,1.5,s)
                self.plate('Reflector','gold',poly,y-th/2-2,3.7,1.4,s)
                self.plate('Rear reflector','deep',poly,y+th/2,3.5,1,s)
            pos=(s*(98 if self.hero else 126),y,1718 if self.hero else 1363)
            self.disc('Fork swivel','deep',pos,X,49,40,5)
            self.disc('Raised boss','green',(pos[0]+s*18,y,pos[2]),X,36,19,5)
    def crest(self):
        self.b='Badge'
        for name,key,w,h,y,t,r,c in [('Sliding plate','dark',330,211,-167,49,10,37),
             ('Matte fascia','obsidian',321,180,-192,18,7,31),('Amber outline','gold',275,118,-204,10,3,22),
             ('Scarlet badge','badge',265,108,-210,8,3,20)]:
            self.box(name,key,(0,y,1418),(w,t,h),r,c)
        for s in (-1,1):
            self.plate('Kuwagata emblem','phosphor',[(0,1463),(86,1438),(86,1421),
                 (65,1396),(65,1416),(0,1416)],-216,7,2,s)
            self.disc('Emblem dot','phosphor',(s*43,-216,1391),Y,13,8,1.9)
            for h in [-67,67]:self.box('Registration','silver',(s*81,-202,1418+h),(39,5,6),1.5)
            self.box('Registration','silver',(s*145,-202,1418),(6,5,34),1.9)
    def head(self):
        self.b='Neck'
        self.disc('Lower neck ring','dark',(0,0,1572),Z,81,66,5)
        self.disc('Collar','silver',(0,0,1589),Z,71,58,6)
        self.disc('Gasket','rubber',(0,-1,1606),Z,69,24,3)
        self.b='Helmet'
        self.round('Pressure shell','green',(0,0,0),Z,[(1593,66,72),(1597,80,85),(1612,89,96),
           (1660,98,103),(1700,105,107),(1732,108,110),(1773,99,99),(1804,81,85),(1823,65,71),(1829,52,63)],60,.75)
        self.round('Rear skull band','deep',(0,0,0),Z,[(1672,98,106),(1675,103,109),(1683,103,109),(1687,100,107)],64,.76)
        self.lens('Visor socket','obsidian',(0,-93,1706),104,38,42,.75)
        for s in (-1,1):
            self.b='Optic'+side(s)
            self.lens('Ruby eye rim','line',(s*39,-125,1702),34,11,18,.82)
            self.lens('Ruby lens','ruby',(s*39,-131,1702),29,10,14,.85)
            self.lens('Reflection','glint',(s*40-7,-140,1706),3,1.1,1.9)
            self.b='Helmet'
            self.disc('Audio cup','deep',(s*96,0,1703),X,56,43,5)
            self.disc('Ear fairing','green',(s*111,0,1703),X,49,21,4)
            self.disc('Axial seal','dark',(s*122,0,1703),X,16,5,2)
            cheek=[(34,1665),(39,1682),(69,1685),(97,1695),(105,1621),(94,1599),(50,1608)]
            self.plate('Cheek guard','green',cheek,-68,113,7,s)
            self.plate('Cheek inset','deep',[(50,1674),(90,1685),(94,1616),(71,1624),(64,1649)],-125,4,2,s)
            self.tube('Lining','silver',[(s*u,-128,h) for u,h in [(54,1663),(53,1674),(86,1680),(90,1634),(74,1640),(69,1621)]],2.05)
        # Faceted silver respirator. The ridge projects beyond the eye band.
        self.round('Mask surround','dark',(0,-111,0),Z,[(1576,24,14),(1588,48,26),(1621,61,39),(1660,48,32),(1696,12,15)],36,.73)
        rows=[(1577,20,131,5),(1584,33,142,6),(1598,43,150,7),(1623,53,159,11),
              (1654,48,160,9),(1677,35,154,6),(1694,13,140,3)]
        rings=[]
        for z,w,face,ridge in rows:
            rings.append([(u*w,y,z) for u,y in [(-1,-105),(-1,-face+22),(-.73,-face+8),(-.15,-face),
                   (0,-face-ridge*.22),(.15,-face),(.73,-face+8),(1,-face+22),(1,-105),(.52,-95),(-.52,-95)]])
        self.stack('Faceted muzzle','silver',rings,2.8)
        self.box('Breather','line',(0,-153,1601),(16,9,10),2,2)
        self.box('Chin guard','chrome',(0,-153,1594),(22,9,7),2,2)
        for s in (-1,1):
            self.tube('Jaw outline','line',[(s*u,v,h) for u,v,h in [(6,-152,1597),(17,-152,1597),(27,-152,1610),(43,-146,1613)]],2.35)
            self.tube('Jaw ridge','chrome',[(s*u,v,h) for u,v,h in [(8,-148,1593),(20,-148,1594),(31,-149,1606),(43,-144,1608)]],1.7)
        # Flared brow, inset circlet and sapphire pentagonal crown.
        self.round('Helmet cap','green',(0,-14,0),Z,[(1719,105,115),(1722,112,122),(1728,113,125),(1737,108,121),
                    (1762,97,108),(1802,75,86),(1828,61,72),(1832,55,65)],64,.77)
        self.round('Visor shade','dark',(0,-16,0),Z,[(1717,103,112),(1720,109,120),(1725,111,122)],56,.75)
        for s in (-1,1):
            self.tube('Cap fillet','silver',[(s*33,-82,1831),(s*35,-102,1797),(s*36,-111,1783),(s*15,-115,1783)],2)
        def jewel(name,mat,coords,dy,t,r):
            self.stack(name,mat,[[(x,-136+(z-1749)*.55+dy+k,z) for x,z in coords] for k in [0,t]],r)
        jewel('Gem bezel','line',[(-12,1744),(-23,1760),(-15,1824),(15,1824),(23,1760),(12,1744)],-3,20,3)
        jewel('Sapphire','cyan',[(-9,1750),(-18,1764),(-12,1819),(12,1819),(18,1764),(9,1750)],-7,12,2.4)
        self.tube('Blue glint','ice',[(-10,-131,1772),(-7,-111,1806)],1.2)

def build(hero,M,animated=False):
    g=Skin(M,hero)
    g.hull();g.frame();g.hatch();g.horns()
    if hero:
        g.crest();g.head()
    else:
        g.eyes()
        if animated:g.glare()

