"""Camp equipment for the route: modelled, draped, baked and exported.

blender -b --factory-startup --python blender/camp.py -- [fresh]
Writes assets/camp.glb plus two texture sets (colour, normal, roughness).
"""
import bpy,bmesh,math,sys,importlib.util
from math import sin,cos,pi,sqrt,atan2
from mathutils import Vector as V,Matrix,noise
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('tent',ROOT/'blender/tent.py');K=importlib.util.module_from_spec(spec);spec.loader.exec_module(K)
K.FINE=False;exp_=K.exp_;HOLD=ROOT/'.cache/tent/camp.blend';FRESH='fresh' in sys.argv
OUT=ROOT/'.cache/tent/camp';OUT.mkdir(parents=True,exist_ok=True)
def join(name,objs):
    bpy.ops.object.select_all(action='DESELECT');dg=bpy.context.evaluated_depsgraph_get();made=[]
    for o in objs:
        if o.type not in('MESH','CURVE','FONT'):continue
        w=o.matrix_world.copy();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg);me.transform(w)
        if not me.uv_layers:
            l=me.uv_layers.new(name='UV')
            for lp in me.loops:c=me.vertices[lp.vertex_index].co;l.data[lp.index].uv=(c.x+c.y*.3,c.z+c.y*.7)
        me.uv_layers[0].name='UV'
        while len(me.uv_layers)>1:me.uv_layers.remove(me.uv_layers[-1])
        n=bpy.data.objects.new('part',me);bpy.context.scene.collection.objects.link(n);made.append(n)
    for o in objs:bpy.data.objects.remove(o,do_unlink=True)
    for n in made:n.select_set(True)
    bpy.context.view_layer.objects.active=made[0];bpy.ops.object.join();o=bpy.context.object;o.name=o.data.name=name;return o
def since(f,*a):
    """Run a builder and return the objects it added."""
    old=set(bpy.data.objects);f(*a);bpy.context.view_layer.update();return [o for o in bpy.data.objects if o not in old]
def dusty(name,color,rough=.5,metal=0,dirt=.55,scale=9,streak=.4,bump=.2,top=.0):
    """Painted or moulded surface: dust from the ground up, rain streaks, scratches."""
    n=K.N(name);ob=n.coord();z=n.a('SeparateXYZ',{0:ob}).outputs[2];a=n.noise(ob,scale,8,.65);b=n.noise(ob,scale*9,4,.6);st=n.noise(n.a('Mapping',{0:ob,'Scale':(scale*5,scale*5,scale*.35)}).outputs[0],1.6,5,.6)
    low=n.a('MapRange',{'Value':z,1:.0,2:.30,3:1.,4:0.}).outputs[0]
    m=n.math('MULTIPLY',n.a('MapRange',{'Value':n.math('ADD',a,n.math('MULTIPLY',low,.35)),1:.48,2:.88,3:.06,4:1.}).outputs[0],dirt)
    c=n.mix(n.a('MapRange',{'Value':st,1:.45,2:.75,3:0.,4:streak}).outputs[0],K.lin(color),tuple(x*.5+.02 for x in K.lin(color)))
    c=n.mix(n.a('MapRange',{'Value':b,1:.60,2:.72,3:0.,4:.22}).outputs[0],c,tuple(min(1,x*1.6+.05) for x in K.lin(color)))
    c=n.mix(m,c,(.30,.255,.205))
    return n.end(n.a('BsdfPrincipled',{'Base Color':c,'Roughness':n.math('ADD',n.math('MULTIPLY',m,.35),n.math('ADD',n.math('MULTIPLY',b,.2),rough-.1)),'Metallic':metal,'Normal':n.bump(n.math('ADD',a,n.math('MULTIPLY',b,.5)),bump,.006)}))
def cloth(name,color,seam=0,dirt=.35,pitch=.05):
    n=K.N(name);ob=n.coord();z=n.a('SeparateXYZ',{0:ob}).outputs[2];a=n.noise(ob,1.8,6,.62);c1=n.noise(ob,7,7,.62,1.1);c2=n.noise(ob,31,5,.6,.7)
    low=n.a('MapRange',{'Value':z,1:.0,2:.38,3:1.,4:0.}).outputs[0]
    m=n.math('MULTIPLY',n.a('MapRange',{'Value':n.math('ADD',a,n.math('MULTIPLY',low,.30)),1:.46,2:.92,3:.04,4:1.}).outputs[0],dirt)
    base=K.lin(color);fade=tuple(min(1,x*.86+.075) for x in base)
    c=n.mix(n.a('MapRange',{'Value':a,1:.35,2:.7}).outputs[0],base,fade);c=n.mix(n.a('MapRange',{'Value':c1,1:.55,2:.8,3:0.,4:.10}).outputs[0],c,tuple(x*.55 for x in base));c=n.mix(m,c,(.31,.265,.215))
    b=n.bump(c1,.55,.03,n.bump(c2,.35,.006));return n.end(n.a('BsdfPrincipled',{'Base Color':c,'Roughness':n.a('MapRange',{'Value':c2,1:.3,2:.7,3:.46,4:.70}).outputs[0],'Normal':b}))
# ---- expedition dome ---------------------------------------------------------
A,B,H=1.40,1.44,1.32
def fly(az,e):
    q=lambda x:math.copysign(abs(x)**.92,x);k=max(0,cos(e))**.72
    d=(az+pi/2+pi)%(2*pi)-pi;vest=.50*exp_(d/.62)*cos(e)**1.5           # vestibule towards -Y
    k*=1-.05*abs(sin(2*(az-pi/4)))*sin(2*e);return V((A*q(cos(az))*k,B*q(sin(az))*k-vest*(1-.15*abs(d)),H*max(0,sin(e))**.92))
def draped(name,v,f,uv,pin,sh,frames=36,tension=26,bend=.010):
    o=K.mesh(name,v,f,uv=uv);g=o.vertex_groups.new(name='pin')
    for i,w in enumerate(pin):
        if w>0:g.add([i],min(1,w),'REPLACE')
    K.cloth(o,'pin',mass=.0012,tension=tension,bend=bend,shrink=sh,gravity=1.1,damp=4);K.simulate([o],frames);return o
def dome():
    N,E=176,46;v=[];uv=[];f=[];pin=[]
    for j in range(E+1):
        e=j/E*pi/2
        for i in range(N):
            az=2*pi*i/N;p=fly(az,e);v.append(p);uv.append((az*1.4,e*1.5))
            r=sqrt(p.x**2+p.y**2);d=abs((az-pi/4+pi/4)%(pi/2)-pi/4)*r;w=max(0,1-d/.03)
            hoop=abs(p.y+.62+.12*p.z);w=max(w,max(0,1-hoop/.03) if p.y<0 else 0)
            if j<3 or j>E-2:w=1
            pin.append(w)
    for j in range(E):
        for i in range(N):f.append((j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i))
    s=draped('Fly',v,f,uv,pin,-.034)
    ms=[cloth('Fly gold','DE9A1E'),cloth('Fly red','C2461B'),cloth('Fly grey','4A5058',dirt=.55),cloth('Fly door','D2791C')]
    for m in ms:s.data.materials.append(m)
    for q in s.data.polygons:
        i=q.index%N;j=q.index//N;az=2*pi*(i+.5)/N;d=abs((az+pi/2+pi)%(2*pi)-pi)
        q.material_index=2 if j<5 else 3 if d<.44 and j<27 else (0 if abs(sin(az))>.707 else 1)
    pts=s.data.vertices;P=lambda i,j:pts[min(E,j)*N+i%N].co.copy()
    black=dusty('Webbing','191B1F',.7,dirt=.3);pole=K.nylon('Sleeve','2A2C31',0,.6,.01,.3);zipm=dusty('Zip','15161A',.5,dirt=.2);cord=dusty('Guy','C9B23A',.7,dirt=.2,scale=30);steel=dusty('Peg','A5A9AD',.35,.8,.3)
    out=[s]
    for a in (pi/4,3*pi/4,5*pi/4,7*pi/4):
        i=round(a/(2*pi)*N);out.append(K.tube('Pole',[P(i,j)*1.006+P(i,j).normalized()*.006 for j in range(0,E+1,2)],.0125,pole,6))
    hoop=[]
    for i in range(N//2,N+1):
        for j in range(E):
            a,b=P(i,j),P(i,j+1);ga=a.y+.62+.12*a.z;gb=b.y+.62+.12*b.z
            if ga*gb<=0 and a.z>.02:hoop.append(a.lerp(b,abs(ga)/(abs(ga)+abs(gb)+1e-9)));break
    if len(hoop)>4:hoop.sort(key=lambda p:p.x);out.append(K.tube('Hoop',[p*1.006+V((0,-.004,.004)) for p in hoop],.0115,pole,8))
    # Door zip, rain flap above it, vents and logo patch.
    c=round(.75*N);door=[P(c-12,j) for j in range(3,26)]+[P(c-12+k,26) for k in range(1,24)]+[P(c+12,j) for j in range(26,2,-1)]
    out.append(K.tube('DoorZip',[p*1.004+V((0,-.006,0)) for p in door],.0062,zipm,6));out.append(K.tube('DoorZip',[P(c,j)*1.004+V((0,-.006,0)) for j in range(3,26)],.0055,zipm,6))
    for k,(i0,j0) in enumerate([(c,33),(round(.25*N),33)]):
        vv=[];ff=[]
        for a in range(13):
            for b in range(7):
                p=P(i0-9+round(a*1.5),j0+b-3);n=p.normalized();vv.append(p+n*(.012+.085*sin(pi*a/12)*sin(pi*min(1,(6-b)/6*.5+.0))))
                if a and b:q=a*7+b;ff.append((q-8,q-7,q,q-1))
        h=K.mesh('Vent',vv,ff,ms[2]);h.modifiers.new('S','SOLIDIFY').thickness=.006;out.append(h)
    # Guy lines with loops, tensioners and pegs; stones on the skirt.
    for k in range(8):
        i=round((k+.5)/8*N)
        if abs(k-5.5)<.1:pass
        p=P(i,24);d=V((p.x,p.y,0)).normalized();e=V((p.x,p.y,0))+d*1.05;e.z=.015
        out.append(K.tube('Guy',[p+d*.004,p.lerp(e,.35)-V((0,0,.012)),p.lerp(e,.7)-V((0,0,.012)),e],.0032,cord,4));m=p.lerp(e,.62);out.append(K.box('Slider',(.010,.012,.045),m,black,(0,-.7,atan2(d.y,d.x)),.002))
        out.append(K.box('Tab',(.05,.012,.03),p+d*.004,black,(0,0,atan2(d.y,d.x)+pi/2),.002));out.append(K.tube('Peg',[e+V((0,0,.02))+d*.008,e-V((0,0,.05))-d*.02],.004,steel,6,smooth=False))
    for k in range(16):
        i=round((k+.2)/16*N);p=P(i,0);d=V((p.x,p.y,0)).normalized();out.append(K.box('Loop',(.055,.014,.026),p+d*.012+V((0,0,.012)),black,(0,.3,atan2(d.y,d.x)),.002))
    # Skirt lying on the ground.
    vv=[];ff=[]
    for i in range(N):
        p=P(i,1);d=V((p.x,p.y,0)).normalized();
        for t in range(4):vv.append(V((p.x,p.y,0))+d*(.045*t-.004)+V((0,0,.030*(1-t/3)**2+.006+.010*noise.noise(V((i*.35,t*.8,0))))))
    for i in range(N):
        for t in range(3):a=i*4+t;b=((i+1)%N)*4+t;ff.append((a,b,b+1,a+1))
    out.append(K.mesh('Skirt',vv,ff,ms[2]))
    return join('CampTent',out)
def mess():
    W,L,HW,HR=1.75,2.9,1.55,2.35;nu,nv=74,72;v=[];f=[];uv=[];pin=[]
    prof=[(-W-.10,0),(-W,HW),(0,HR),(W,HW),(W+.10,0)];seg=[sqrt((b[0]-a[0])**2+(b[1]-a[1])**2) for a,b in zip(prof,prof[1:])];tot=sum(seg)
    def along(s):
        s*=tot
        for (a,b),l in zip(zip(prof,prof[1:]),seg):
            if s<=l+1e-6:return a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l
            s-=l
        return prof[-1]
    edges=[0,seg[0]/tot,(seg[0]+seg[1])/tot,(seg[0]+seg[1]+seg[2])/tot,1]
    for j in range(nv+1):
        y=(j/nv-.5)*2*L
        for i in range(nu+1):
            s=i/nu;near=min(edges,key=lambda e:abs(e-s));s=near if abs(near-s)<.5/nu else s;x,z=along(s);v.append(V((x,y,z)));uv.append((s*tot,y))
            bay=min(abs(y+L),abs(y),abs(y-L));pin.append(1 if near==s and (near in(0,1) or bay<.2 or near==edges[2]) or bay<.02 else 0)
            if i and j:k=j*(nu+1)+i;f.append((k-nu-2,k-nu-1,k,k-1))
    o=draped('Roof',v,f,uv,pin,-.022,34);can=cloth('Canvas','C9BC9C',dirt=.45);blue=cloth('Canvas trim','2D4A73',dirt=.4);o.data.materials.append(can);o.data.materials.append(blue)
    for q in o.data.polygons:
        if (q.index%nu)/nu<.028 or (q.index%nu)/nu>.965:q.material_index=1
    out=[o];wood=dusty('Pole wood','8C6B45',.75,dirt=.3,scale=20);rope=dusty('Hemp','A9966B',.9,dirt=.2,scale=40)
    for y in (-L,L):   # gable walls, one with the door flaps tied back
        n=40;vv=[];ff=[]
        for j in range(n+1):
            for i in range(n+1):
                x=(i/n*2-1);t=j/n;top=HR-(HR-HW)*abs(x);X=x*(W+.10*(1-t));Z=t*top;vv.append(V((X,y+math.copysign(.012*sin(x*26+t*3)*(1-t*.6)+.02*noise.noise(V((x*3,t*3,y))),y),Z)))
                if i and j:
                    k=j*(n+1)+i;cx=(i-.5)/n*2-1;cz=(j-.5)/n
                    if y<0 and abs(cx)<.27*(1-.25*max(0,cz-.5)) and cz<.82:continue
                    ff.append((k-n-2,k-n-1,k,k-1) if y<0 else (k-1,k,k-n-1,k-n-2))
        out.append(K.mesh('Gable',vv,ff,can))
    for s in (-1,1):   # rolled door halves
        vv=[];ff=[]
        for i in range(41):
            t=i/40;z=.05+1.75*t;r=.075*(1+.25*sin(t*9+s))*(1-.35*exp_((t-.55)/.05))
            for k in range(16):a=k*pi/8;vv.append(V((s*(.50-.10*t)+r*cos(a)*(1+.12*sin(5*a+t*9)),-L-.05+r*.8*sin(a),z)))
            if i:
                for k in range(16):q=(i-1)*16;ff.append((q+k,q+(k+1)%16,q+16+(k+1)%16,q+16+k))
        out.append(K.mesh('DoorRoll',vv,ff,can))
    dark=K.plain('Inside','14110D',.95,wear=.1);out.append(K.mesh('Inside',[V((-W,-L+.55,0)),V((W,-L+.55,0)),V((W,-L+.55,HW)),V((0,-L+.55,HR)),V((-W,-L+.55,HW))],[(0,1,2,3,4)],dark))
    for y in (-L,0,L):
        for s in (-1,1):
            a=V((s*W,y,HW));e=V((s*(W+1.25),y*1.05,.02));out.append(K.tube('Rope',[a,a.lerp(e,.5)-V((0,0,.03)),e],.007,rope,6));out.append(K.tube('Stake',[e+V((s*.03,0,.12)),e-V((s*.03,0,.10))],.016,wood,6,smooth=False))
    return join('MessTent',out)
# ---- loose equipment ---------------------------------------------------------
def barrel():
    blue=dusty('HDPE','2A5C9C',.42,dirt=.5);blk=dusty('Lid','17181B',.5,dirt=.55);st=dusty('Ring','9EA3A7',.35,.85,.35);tape=dusty('Tape','D8D2C2',.6,dirt=.4);ink=K.plain('Marker','1A1A1E',.7,wear=.05)
    r=[(0,.012),(.235,.012),(.252,0),(.262,.006),(.268,.03),(.270,.20),(.280,.212),(.280,.236),(.270,.248),(.270,.52),(.280,.532),(.280,.556),(.270,.568),(.268,.70),(.255,.735),(.255,.765)]
    p=[K.lathe('Drum',r,blue,64,bevel=.003),K.lathe('Lid',[(.262,.755),(.276,.757),(.276,.795),(.262,.803),(.225,.800),(.215,.788),(.12,.786),(0,.790)],blk,64,bevel=.002),K.lathe('Ring',[(.276,.762),(.283,.765),(.283,.785),(.276,.788)],st,64,bevel=.001),K.lathe('Tape',[(.2705,.32),(.2716,.321),(.2716,.44),(.2705,.441)],tape,64,bevel=0),K.wrap_text('EVEREST 2026',.052,.2718,.392,ink),K.wrap_text('KITCHEN  28 KG',.026,.2718,.345,ink)]
    p.append(K.box('Latch',(.018,.10,.022),(.286,.02,.776),st,(0,0,.06),.003))
    for s in (-1,1):p.append(K.tube('Handle',[(s*.268,-.07,.64),(s*.295,-.065,.655),(s*.300,0,.660),(s*.295,.065,.655),(s*.268,.07,.64)],.0095,blk,8))
    return join('Barrel',p)
def duffel(name,color,seed):
    n,m=110,84;R,Ln=.185,.74;v=[];uv=[];f=[];hold=[]
    for j in range(n+1):
        t=j/n;x=(t-.5)*Ln;r=R*min(1,(max(0,1-abs(2*t-1)**7))**.5+.0) if 0<t<1 else .002
        for i in range(m):a=2*pi*i/m;v.append(V((x,r*cos(a),r*sin(a)+R+.01)));uv.append((x,a*R));hold.append(0)
        if j:
            for i in range(m):k=(j-1)*m;f.append((k+i,k+(i+1)%m,k+m+(i+1)%m,k+m+i))
    o=K.mesh('Body',v,f,uv=uv);bpy.ops.mesh.primitive_plane_add(size=4);g=bpy.context.object;K.collide(g,.004)
    noise.seed_set(seed)
    for w in o.data.vertices:w.co+=V((w.co.x,w.co.y,w.co.z-R)).normalized()*.030*noise.noise(w.co*6)
    K.cloth(o,None,mass=.004,tension=20,bend=.05,shrink=-.02,pressure=.34,gravity=1.2,damp=6);K.simulate([o],40);bpy.data.objects.remove(g,do_unlink=True)
    fab=cloth(name+' shell',color,dirt=.4);o.data.materials.append(fab);web=dusty('Strap','17191D',.75,dirt=.3,scale=40);st=dusty('Buckle','8F9498',.35,.8,.2);out=[o]
    P=lambda i,j:o.data.vertices[max(0,min(n,j))*m+i%m].co.copy();c=sum((w.co for w in o.data.vertices),V())/len(o.data.vertices)
    def strip(line,w,mat,lift=.004):
        vv=[];ff=[]
        for q,(p,s) in enumerate(line):
            nrm=(p-V((p.x,c.y,c.z))).normalized()
            for k,u in enumerate((-w,-w*.8,w*.8,w)):vv.append(p+s*u+nrm*(lift if 0<k<3 else 0))
            if q:
                for k in range(3):a=q*4+k;ff.append((a-4,a-3,a+1,a))
        return K.mesh('Strip',vv,ff,mat)
    for j in (34,76):out.append(strip([(P(i,j),V((1,0,0))) for i in range(m+1)],.019,web))
    out.append(strip([(P(21,j),V((0,1,0))) for j in range(12,n-11)],.013,web,.003));out.append(K.tube('Zip',[P(21,j)+V((0,0,.004)) for j in range(12,n-11,3)],.0035,st,6))
    top=P(21,55)
    for s in (-1,1):out.append(K.tube('Grab',[P(21+s*9,34)+V((0,0,.004)),P(21+s*8,42)+V((0,s*.01,.03)),top+V((-.05,s*.03,.055)),top+V((.05,s*.03,.055)),P(21+s*8,68)+V((0,s*.01,.03)),P(21+s*9,76)+V((0,0,.004))],.009,web,8))
    for s,j in ((-1,3),(1,n-3)):e=c+V((s*Ln*.49,0,0));out.append(K.tube('End',[e+V((0,-.07,.02)),e+V((s*.035,-.05,.03)),e+V((s*.04,.05,.03)),e+V((0,.07,.02))],.009,web,8))
    return join(name,out)
def case():
    b=dusty('Case','6F7C64',.6,dirt=.55);blk=dusty('Latch','131417',.45,dirt=.35);p=[K.box('Low',(.70,.44,.24),(0,0,.13),b,bevel=.022),K.box('Top',(.70,.44,.12),(0,0,.318),b,bevel=.022),K.box('Seal',(.69,.43,.012),(0,0,.254),blk,bevel=.002)]
    for x in (-.24,-.08,.08,.24):
        for y in (-.222,.222):p.append(K.box('Rib',(.034,.016,.18),(x,y,.125),b,bevel=.005))
        p.append(K.box('RibTop',(.05,.36,.012),(x,0,.381),b,bevel=.004))
    for x in (-.20,.20):p.append(K.box('Hasp',(.062,.018,.080),(x,-.232,.262),blk,bevel=.006));p.append(K.box('Hinge',(.05,.012,.05),(x,.228,.256),blk,bevel=.004))
    p.append(K.tube('CaseHandle',[(-.085,-.226,.20),(-.085,-.262,.19),(.085,-.262,.19),(.085,-.226,.20)],.011,blk,8,smooth=False));p.append(K.box('Label',(.20,.002,.09),(0,-.2215,.12),dusty('Sticker','D9D4C4',.5,dirt=.35),bevel=.0006));p.append(K.text('CaseText','MEDICAL',.034,(0,-.2230,.12),(pi/2,0,0),K.plain('Red print','A3201A',.5,wear=.1)))
    for x in (-.33,.33):
        for y in (-.20,.20):p.append(K.box('Foot',(.05,.05,.02),(x,y,.008),blk,bevel=.004))
    return join('Case',p)
def oxygen():
    made=since(K.cylinders);first=[o for o in made if o.name.startswith('O2') and o.type=='EMPTY'][0];kids=list(first.children);keep=set(kids)|{first}
    for o in made:
        if o not in keep:bpy.data.objects.remove(o,do_unlink=True)
    first.location=(0,-.23,.056);first.rotation_euler=(-pi/2,2.2,0);bpy.context.view_layer.update();o=join('Oxygen',kids);bpy.data.objects.remove(first,do_unlink=True);return o
def coil(name,c1,c2):
    n=K.N(name);uv=n.coord('UV');s=n.a('SeparateXYZ',{0:uv});tw=n.math('SINE',n.math('ADD',n.math('MULTIPLY',s.outputs[1],620),n.math('MULTIPLY',s.outputs[0],12.566)));t2=n.math('SINE',n.math('SUBTRACT',n.math('MULTIPLY',s.outputs[1],620),n.math('MULTIPLY',s.outputs[0],12.566)));k=n.math('MULTIPLY',tw,t2)
    c=n.mix(n.math('GREATER_THAN',k,.35),K.lin(c1),K.lin(c2));c=n.mix(n.a('MapRange',{'Value':n.noise(n.coord(),12,5),1:.45,2:.8,3:0.,4:.4}).outputs[0],c,(.22,.19,.16));m=n.end(n.a('BsdfPrincipled',{'Base Color':c,'Roughness':.85,'Normal':n.bump(k,.6,.002)}))
    vv=[];ff=[];uvs=[];T=17;S=40;last=None;Ln=0;ring=7
    path=[]
    for q in range(T*S+1):
        a=2*pi*q/S;t=q/(T*S);lay=q/S;path.append(V((cos(a)*(.165+.020*sin(lay*2.4)+.012*sin(a*2+lay)),sin(a)*(.150+.018*cos(lay*1.9)),.012+.098*abs(((t*3.0)%2)-1)+.010*sin(a*3+lay*1.7))))
    for q,p in enumerate(path):
        d=(path[min(q+1,len(path)-1)]-path[max(q-1,0)]).normalized();x=d.cross(V((0,0,1))).normalized();y=x.cross(d);Ln+=(p-last).length if last else 0;last=p
        for r in range(ring+1):b=2*pi*r/ring;vv.append(p+(x*cos(b)+y*sin(b))*.0062);uvs.append((r/ring,Ln*.5))
        if q:
            for r in range(ring):k=(q-1)*(ring+1)+r;ff.append((k,k+1,k+ring+2,k+ring+1))
    o=K.mesh('Rope',vv,ff,m,uv=uvs);out=[o]
    wrap=[];z0=.055
    for q in range(8*14):a=2*pi*q/14;wrap.append(V((.165+.040*cos(a),-.02+.0065*q/14*2,z0+.062*sin(a))))
    out.append(K.tube('Wrap',wrap,.0062,m,6));return join(name.replace(' ',''),out)
def can():
    y=dusty('Jerry','C79A1B',.45,dirt=.55);blk=dusty('Cap','16171A',.5,dirt=.3);p=[K.box('CanBody',(.17,.34,.40),(0,0,.205),y,bevel=.045)]
    for s in (-1,1):
        for a in (.86,-.86):
            o=K.box('Cross',(.012,.36,.030),(s*.083,0,.195),y,(a,0,0),.006);p.append(o)
    for y_ in (-.05,0,.05):p.append(K.box('Grip',(.026 if y_ else .03,.0,.0),(0,0,0),y)) if False else None
    p=[o for o in p if o];p.append(K.tube('CanHandle',[(0,-.12,.40),(0,-.11,.448),(0,.03,.448),(0,.04,.40)],.013,y,8,smooth=False));p.append(K.lathe('Spout',[(0,0),(.032,0),(.032,.012),(.036,.014),(.036,.044),(.030,.048),(0,.048)],blk,28,(0,.115,.395),(-.25,0,0)));return join('Jerrycan',p)
def solar():
    n=K.N('Cells');uv=n.coord('UV');s=n.a('SeparateXYZ',{0:uv});g=[n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',n.math('FRACT',n.math('DIVIDE',s.outputs[k],w)),.5)),t) for k,w,t in ((0,.125,.475),(1,.125,.475))];cell=n.math('MULTIPLY',*g);bus=n.math('GREATER_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',n.math('FRACT',n.math('DIVIDE',s.outputs[0],.0417)),.5)),.47)
    c=n.mix(cell,(.32,.33,.35),n.mix(n.noise(n.coord(),9,4),(.008,.014,.045),(.018,.030,.085)));c=n.mix(n.math('MULTIPLY',bus,.7),c,(.45,.46,.48));pv=n.end(n.a('BsdfPrincipled',{'Base Color':c,'Roughness':.16,'Specular IOR Level':.6}))
    al=dusty('Frame','AEB2B6',.35,.85,.35);fab=cloth('Panel cloth','2A2C30',dirt=.4);p=[];t=-.75
    for k in range(3):
        a=.05*(-1)**k;x=(k-1)*.52;M=Matrix.Translation((x,0,.34))@Matrix.Rotation(-t,4,'X')@Matrix.Rotation(a,4,'Y')
        o=K.mesh('Panel',[V((-.235,-.36,.012)),V((.235,-.36,.012)),V((.235,.36,.012)),V((-.235,.36,.012))],[(0,1,2,3)],pv,uv=[(0,0),(.5,0),(.5,.75),(0,.75)]);o.matrix_world=M;p.append(o)
        for (w,h,d),l in (((.52,.03,.02),(0,-.37,0)),((.52,.03,.02),(0,.37,0)),((.03,.76,.02),(-.245,0,0)),((.03,.76,.02),(.245,0,0)),((.48,.73,.006),(0,0,-.002))):o=K.box('Bar',(w,h,d),(0,0,0),al if d>.01 else fab,bevel=.003);o.matrix_world=M@Matrix.Translation(l);p.append(o)
    for x in (-.6,.6):p.append(K.tube('Leg',[(x,.24,.56),(x*1.06,.52,0)],.009,al,8,smooth=False))
    p.append(K.box('Power',(.24,.16,.15),(.9,.18,.077),dusty('Battery','25282C',.5,dirt=.35),(0,0,.3),.016));p.append(K.tube('Lead',[(.78,.15,.05),(.70,.10,.012),(.6,.14,.010),(.55,.05,.012),(.52,.03,.20)],.005,dusty('Lead m','111214',.6),6));return join('Solar',p)
def bake(objs,size,tag):
    s=bpy.context.scene;s.render.engine='CYCLES';pr=bpy.context.preferences.addons['cycles'].preferences;pr.compute_device_type='OPTIX';pr.get_devices()
    for d in pr.devices:d.use=d.type=='OPTIX'
    s.cycles.device='GPU';s.render.bake.margin=10;s.render.bake.use_pass_direct=s.render.bake.use_pass_indirect=False;s.render.bake.use_pass_color=True
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        l=o.data.uv_layers.new(name='Bake');o.data.uv_layers.active=l;o.data.uv_layers['UV'].active_render=True;o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.0015,area_weight=.6);bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.uv.pack_islands(margin=.0025,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
    mats={m for o in objs for m in o.data.materials};ims={}
    for k in ('color','ao','normal','rough'):
        im=bpy.data.images.new(tag+k,size,size,alpha=False,float_buffer=False);im.colorspace_settings.name='sRGB' if k=='color' else 'Non-Color';ims[k]=im
    nodes=[]
    for m in mats:n=m.node_tree.nodes.new('ShaderNodeTexImage');m.node_tree.nodes.active=n;nodes.append(n)
    for k,typ,sm in (('normal','NORMAL',8),('rough','ROUGHNESS',8),('ao','AO',160),('color','DIFFUSE',16)):
        for n in nodes:n.image=ims[k]
        if k=='color':
            for m in mats:
                for n in m.node_tree.nodes:
                    if n.type=='BSDF_PRINCIPLED':
                        for l in list(n.inputs['Metallic'].links):m.node_tree.links.remove(l)
                        n.inputs['Metallic'].default_value=0
        s.cycles.samples=sm
        for i,o in enumerate(objs):
            for q in objs:q.hide_render=q is not o
            bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;s.render.bake.use_clear=i==0;bpy.ops.object.bake(type=typ,use_clear=i==0)
    get=lambda k:np.array(ims[k].pixels[:],np.float32).reshape(size,size,4)
    c=get('color');a=get('ao')[...,:1];c[...,:3]*=.42+.58*a;ims['color'].pixels.foreach_set(c.ravel())
    for k in ('color','normal','rough'):
        s.render.image_settings.file_format='WEBP';ims[k].file_format='WEBP';p=ROOT/'assets'/('camp-%s-%s.webp'%(tag,k));ims[k].save(filepath=str(p),quality=88 if k!='rough' else 75);print('BAKED',p.name,p.stat().st_size)
if FRESH or not HOLD.exists():
    K.reset();cl=[dome(),mess()];gear=[barrel(),duffel('DuffelA','C08A17',3),duffel('DuffelB','8E231C',11),case(),oxygen(),coil('Coil A','D5521B','1E2A44'),coil('Coil B','E4DCC4','2F6FB0'),can(),solar()]
    bpy.ops.wm.save_as_mainfile(filepath=str(HOLD),compress=True)
else:
    bpy.ops.wm.open_mainfile(filepath=str(HOLD));cl=[bpy.data.objects[n] for n in ('CampTent','MessTent')];gear=[o for o in bpy.data.objects if o.type=='MESH' and o not in cl]
for o in cl+gear:print('MESH',o.name,len(o.data.polygons),[round(x,2) for x in o.dimensions])
bake(cl,3072,'tent');bake(gear,2048,'gear')
for o in cl+gear:
    o.hide_render=False;o.data.uv_layers.remove(o.data.uv_layers['UV']);o.data.materials.clear()
bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=str(ROOT/'assets/camp.glb'),export_format='GLB',export_yup=True,export_materials='NONE',export_apply=True,use_selection=True)
print('GLB',(ROOT/'assets/camp.glb').stat().st_size)
