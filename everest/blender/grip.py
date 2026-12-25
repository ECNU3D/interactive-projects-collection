# Right hand, metres, grip centre at origin. Mirror in the first person rig.
leather='202937';shell='303c49';trim='ef8821';stitch='98a6a9'
def cord(points,r,color,n=8):
    for a,b in zip(points,points[1:]):tube(a,b,r,color,n)
def sweep(rows,color,wrinkle=0):
    # Parallel transport a section along a bent digit or the forearm.
    pts=[];n=24
    for j,(x,y,z,w,h) in enumerate(rows):
        axis=(V(rows[min(j+1,len(rows)-1)][:3])-V(rows[max(j-1,0)][:3])).normalized()
        if j==0:up=V((0,0,1))
        u=axis.cross(up).normalized();up=u.cross(axis).normalized()
        for i in range(n):
            a=i*2*pi/n
            k=1+wrinkle*(sin(4*a+.36*j)+.75*cos(7*a-.66*j)+sin(1.7*j+2*a))
            pts.append(V((x,y,z))+k*(u*cos(a)*w+up*sin(a)*h))
    faces=[]
    for j in range(len(rows)-1):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n
            faces.append((a,a+n,b+n,b))
    faces.extend([tuple(range(n)),tuple(reversed(range(len(pts)-n,len(pts))))])
    add(pts,faces,color)
    return [pts[i:i+24] for i in range(0,len(pts),24)]
def sleeve(start,end,r,color,amount=0):
    rows=[]
    for i in range(1+max(2,round((end-start)*180))):
        t=start+i*(end-start)/max(2,round((end-start)*180))
        radius=r+amount*(.006*sin(123*t)+.004*cos(211*t)+.053*t)
        rows.append((.033+.44*t,-.041-.80*t,-.022-.44*t,radius,radius*.91))
    sweep(rows,color,.034*amount)
# Insulated shell. A separate forearm pivots inside the gauntlet.
def seam(points,r,color,thread):
    cord(points,r,color)
    for start,end in zip(points,points[1:]):
        a,b=V(start),V(end)
        n=max(1,round((a-b).length/.0044))
        for i in range(n):
            tube(a.lerp(b,i/n),a.lerp(b,(i+.59)/n),r*1.17,thread,5)

def section(t,a):
    # Bias folds inwards along diagonal compressions near the draw cord.
    k=.074+.033*min(t/.27,1)
    for j,b in enumerate([.047,.084,.119,.18,.24,.35,.44]):
        e=(t-b-.018*sin(2*a+j*1.7)-.007*cos(a*3+j*2.1))/.012
        k+=.005*math.exp(-(e-1.3)**2)-.012*math.exp(-e*e)
    k+=.004*sin(7*a+13*t)+.0025*sin(11*a-43*t)+.0017*cos(83*t+5*a)
    if t<=.095:
        k=.067+.012*min(t/.088,1)+.002*cos(a*6+t*50)
        if t>.082:k+=.004
    return V((k*cos(a),-t,k*sin(a)*.94))
for j in range(94):
    for i in range(44):
        a=i*2*pi/44;b=(i+1)*2*pi/44;t=j*.005
        col='d44a19' if i<31 else 'b73914'
        if 17<=i<=21:col='bf3910'
        if i==22:col='732917'
        if j<19:col='28333c' if j<17 else '131e21'
        add([section(t,a),section(t,b),section(t+.005,b),section(t+.005,a)],[(0,1,2,3)],col)
for i in [17,22,31]:
    seam([section(j*.005,i*2*pi/44) for j in range(19,61)],.00076,'763021','f07438')
for lo,hi,r,col in [(0,.013,.068,'24303b'),(.021,.05,.077,'11181c'),(.05,.054,.076,'b18a52'),(.083,.096,.085,'101a23')]:
    tube((0,-lo,0),(0,-hi,0),r,col,48)
for z in [-.031,.031]:
    tube((-.074,-.036,z),(-.083,-.036,z),.004,'12181e')
box(-.078,-.036,0,.011,.034,.061,'161c24')
box(-.085,-.036,0,.004,.026,.044,'41505a')
for i in range(6):box(-.087,-.036,.017-i*.007,.002,.026,.002,'111a21')
for j in [12,16]:
    seam([section(.005*j,i*pi/22) for i in range(45)],.00094,'142126','8a949b')
finish('Sleeve')
sleeve(.019,.081,.065,leather,.34)
sleeve(.005,.054,.061,shell,.72)
# Sculpted thenar pad, palm and knuckles
sweep([(.045,-.068,-.035,.042,.044),(.038,-.042,-.012,.053,.053),(.031,-.017,.005,.04,.059),(.037,.011,.007,.026,.057),(.035,.035,.007,.016,.04)],leather,.028)
def cushions(rows):
    # Centred tangents keep the rolled tips rounded and avoid a faceted silhouette.
    smooth=[]
    for j in range(len(rows)-1):
        a,b,c,d=[rows[max(0,min(len(rows)-1,i))] for i in range(j-1,j+3)]
        smooth.extend((b,tuple((-x+9*y+9*z-w)/16 for x,y,z,w in zip(a,b,c,d))))
    return smooth+[rows[-1]]
digit_ranges=[]
for i in range(4):
    first=len(P)
    z=.045-i*.029
    k=1-.029*i
    rows=[(.04,-.013,z-.011,.012,.012),(.048,.012,z,.017,.016),(.038,.038,z+.003,.018,.017),(.015,.049,z+.002,.017,.016),(-.012,.05,z,.016,.016),(-.031,.036,z-.002,.016,.016),(-.037,.014,z-.003,.015,.015),(-.034,.001,z,.012,.012),(-.03,-.006,z,.004,.004)]
    # A single watertight skin per digit. Assign panels at ring boundaries.
    finger=sweep(cushions([(x*k,y*k,z,w,h) for x,y,z,w,h in rows]),'986439',.031)
    start=len(C)-386
    for j in range(10*24):C[start+j]='303c44'
    for edge in [3,10,14,20]:
        seam([row[edge] for row in finger[8:16]],.00061,'35261e','a07850')
    # Binding on the rolled end of each fingertip.
    seam(finger[10][3:21],.00062,'342617','ba8652')
    digit_ranges.append((first,len(P)))
first=len(P)
# Continuous thumb with a double seam along the visible, inner edge.
thumb=sweep(cushions([(.026,-.066,-.01,.032,.035),(.006,-.057,.011,.029,.03),(-.015,-.049,.029,.027,.027),(-.031,-.038,.041,.024,.025),(-.046,-.022,.046,.022,.022),(-.05,-.006,.048,.02,.021),(-.048,.01,.047,.018,.018),(-.044,.021,.046,.012,.012),(-.044,.025,.046,.005,.005)]),'ae713b',.034)
start=len(C)-386
for j in range(384):
    if j<48 or j>=192 or j%24<8 or j%24>=16:C[start+j]='303a43'
for i in [8,9,15]:
    seam([row[i] for row in thumb[:15]],.00069,'131d22','cda675')
seam(thumb[8][5:18],.00074,'221b17','cda675')
digit_ranges.append((first,len(P)))
def shape_grip(obj):
    # The key at zero is the loaded grip. Each target opens one digit,
    # including its thread and binding, about the anatomical bend centres.
    from mathutils import Matrix
    def smooth(t):
        t=max(0,min(1,t))
        return t*t*(3-2*t)
    mesh=obj.data
    tag=[e.value for e in mesh.attributes['grip_tag'].data]
    mesh.attributes.remove(mesh.attributes['grip_tag'])
    def clear_grip(v):
        x,y,z=v
        radius=.021 if z<.04 else .021+.004*smooth((z-.04)/.018)
        off=-.002*smooth((z-.04)/.018)
        distance=math.hypot(x,(y-off)/1.17)
        if distance<radius and distance>0:
            v.x*=radius/distance
            v.y=off+(y-off)*radius/distance
        return v
    for j,t in enumerate(tag):
        if t:mesh.vertices[j].co=clear_grip(mesh.vertices[j].co.copy())
    obj.shape_key_add(name='Load')
    for digit,key in enumerate(['Index','Middle','Ring','Little','Thumb'],1):
        morph=obj.shape_key_add(name=key,from_mix=False)
        morph.value=0
        for j,t in enumerate(tag):
            if digit!=t:continue
            p=mesh.vertices[j].co.copy()
            x,y,z=p
            if t==5:
                w=smooth((.022-x)/.069)
                pivot=V((.009,-.058,.014))
                p=pivot+Matrix.Rotation(.148*w,3,'Z')@(p-pivot)
                p.z+=.009*w
                p.y-=.004*w
            else:
                s=1-.029*(t-1)
                distal=smooth((-.006*s-x)/.023)
                middle=smooth((.032*s-x)/.041)
                knuckle=smooth((y+.011)/.045) if x>.025 else 1
                for a,b,angle in [(-.031,.036,-.25*distal),(-.006,.05,-.24*middle),(.037,.034,-.14*knuckle)]:
                    pivot=V((a*s,b*s,z))
                    p=pivot+Matrix.Rotation(angle,3,'Z')@(p-pivot)
                p.z+=(.0029-.0019*(t-1))*middle
            morph.data[j].co=clear_grip(p)
hand=(list(P),list(F),list(C))
finish('Mitten')
P.extend(hand[0]);F.extend(hand[1]);C.extend(hand[2])
# Asymmetric moulded EVA grip with a flared palm stop and recessed crown.
def lathe(profile,n=48):
    for (z,r,off,c),(h,b,v,_) in zip(profile,profile[1:]):
        def pt(i,z,r,off):
            a=i*pi*2/n
            return (r*cos(a),off+r*1.17*sin(a),z)
        add([pt(i,z,r,off) for i in range(n)]+[pt(i,h,b,v) for i in range(n)],[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],c)
lathe([(-.169,.013,0,'1c2021'),(-.16,.021,0,'161d24'),(-.097,.019,0,'202329'),(-.087,.025,0,'252d30'),(-.081,.027,0,'191f22'),(-.06,.021,0,'353838'),(.04,.021,0,'181f24'),(.058,.024,-.002,'171d21'),(.066,.028,-.005,trim),(.069,.029,-.006,'1c252b'),(.073,.03,-.007,'303d46'),(.078,.029,-.008,'2e3435'),(.081,.025,-.008,'1a1d1c'),(.082,.022,-.008,'12171a'),(.080,.021,-.008,'3d4549'),(.081,.019,-.008,'252d31'),(.082,0,-.008,'121921')])
for i in range(11):
    z=-.156+i*.0055
    lathe([(z,.021,0,'30363a'),(z+.001,.022,0,'20262a'),(z+.003,.021,0,'12181d')],32)
for j in range(12):
    def tick(i):return (.019*cos(i),-.008+.022*sin(i),.0818)
    tube(tick(j*pi/6),tick(j*pi/6+.31),.00072,trim if j in [2,3,4] else '758089',6)
for a in [-1,1]:
    cord([(.011*a,-.016,.082),(0,.004,.082),(0,-.005,.082),(.011*a,-.016,.082)],.001,'d1dedf')
# Flattened wrist loop with bound edges
path=[(.009,-.027,.064),(.015,-.056,.061),(.028,-.089,.035),(.032,-.129,.008),(.04,-.153,-.04),(.001,-.148,-.089),(-.024,-.123,-.079),(-.032,-.086,-.038),(-.023,-.05,.01),(-.014,-.027,.061)]
sweep([(*pt,.004,.012) for pt in path],'121919',.025)
seam(path,.0014,'202126','b37b43')
for z,h,r,c in [(-.18,.019,.017,trim),(-.5,.32,.010,'202830'),(-.56,.06,.013,'d37219'),(-1.17,.61,.008,'96a4a9'),(-1.18,.015,.021,'121923'),(-1.235,.055,.006,steel)]:
    tube((0,0,z),(0,0,z+h),r,c,24)
tube((0,0,-1.255),(0,0,-1.235),.0025,'81868b',10,.006)
for j in range(10):
    a=j*pi/5;b=a+pi/5
    tube((0,0,-1.164),(.054*cos(a),.054*sin(a),-1.175),.003,black)
    tube((.054*cos(a),.054*sin(a),-1.175),(.054*cos(b),.054*sin(b),-1.175),.004,black)
for j in range(18):
    z=-.6-j*.013
    box(-.005,0,z,.006,.008 if not j%4 else .013,.0014,'c6cfc9')
box(.012,0,-.524,.014,.04,.031,leather)
tube((-.019,0,-.525),(.021,0,-.525),.005,steel,8)
for z in [-.19,-.194,-.433,-.44,-.447]:
    tube((0,0,z),(0,0,z+.003),.0113,'e3b45c',24)
for z in [-.502,-.553,-1.146]:
    tube((0,0,z),(0,0,z+.007),.014,'171d22',32)
for i in range(6):
    z=-.27-i*.015
    for a in [-1,1]:
        tube((a*.007,-.0068,z),(0,-.0101,z-.008),.0014,trim if i<3 else '85939b',6)
tube((.016,0,-.521),(.025,0,-.571),.006,'1d2427',10,.004)
tube((-.022,0,-.525),(-.019,0,-.525),.003,'37464f',6)
for i in range(10):
    a=i*pi/5
    tube((.054*cos(a),.054*sin(a),-1.175),(.054*cos(a),.054*sin(a),-1.184),.003,black,6,.001)
finish('Pole')
P.extend(hand[0]);F.extend(hand[1]);C.extend(hand[2])
tube((0,0,-.31),(0,0,.29),.017,steel,24)
tube((0,0,-.21),(0,0,.09),.022,black,24)
tube((0,0,.09),(0,0,.285),.018,'de4911',24)

