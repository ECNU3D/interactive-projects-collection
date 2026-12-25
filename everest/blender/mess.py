"""Dining tent at base camp, path traced from the player's chair.

blender -b --factory-startup --python blender/mess.py -- [model | preview | layers | food]
Z up, the table is ahead (+Y). Two light layers: daylight through the cloth, and
the lamps. `food` renders the player's own bowl as crops of the same panorama.
"""
import bpy,math,random,sys
from math import sin,cos,pi,sqrt,exp
from mathutils import Vector as V,noise
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
K={'__name__':'tent','__file__':str(ROOT/'blender/tent.py')};exec(compile((ROOT/'blender/tent.py').read_text(encoding='utf8'),'tent.py','exec'),K)
class Q:pass
k=Q();k.__dict__.update(K);N,mesh,tube,lathe,box,plain,lin,link,knit,nylon=k.N,k.mesh,k.tube,k.lathe,k.box,k.plain,k.lin,k.link,k.knit,k.nylon
rng=random.Random(5364);R=rng.uniform
EYE=V((0,-.02,1.20));CY,HW,LX,WALL,TOP=.80,2.10,3.30,1.72,2.72;TZ=.72
OUT=ROOT/'.cache/mess'
def step(a,b,x):t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def wrinkle(p,s=1.):return .010*noise.noise(p*2.1)+.006*abs(noise.noise(p*5.3))-.0035*(1-abs(noise.noise(V((p.x*9,p.y*3,p.z*3)))))**6*s
# ---- tent ------------------------------------------------------------------
def canvas(name,color,thin=.6):
    n=N(name);ob=n.coord();a=n.noise(ob,3.1,5,.6);f=n.noise(ob,260,2);c=n.noise(ob,9,8,.62,1.2)
    base=n.mix(n.a('MapRange',{'Value':n.math('ADD',n.math('MULTIPLY',a,.6),n.math('MULTIPLY',c,.4)),1:.38,2:.66,3:0.,4:.55}).outputs[0],lin(color),tuple(x*.50 for x in lin(color)))
    b=n.bump(n.math('ADD',n.math('MULTIPLY',f,.2),c),.42,.02)
    p=n.a('BsdfPrincipled',{'Base Color':base,'Roughness':.62,'Specular IOR Level':.3,'Normal':b});t=n.a('BsdfTranslucent',{'Color':base,'Normal':b})
    return n.end(n.a('MixShader',{0:thin,1:p,2:t}))
def shell():
    yellow=canvas('Roof','E2A81E',.66);white=canvas('Wall white','DCE1E4',.62);blue=canvas('Wall blue','2C55A8',.55);black=plain('Webbing','15161A',.8,bump=.3);steel=plain('Frame','AEB3B8',.36,.9)
    n=N('Pane');pane=n.end(n.a('BsdfTranslucent',{'Color':(.86,.92,.97,1)}));bays=[-3.3,-1.1,1.1,3.3]
    def bay(x):return min(abs(x-b) for b in bays)
    nx,ny=300,90
    for s in (-1,1):   # roof halves
        v=[];f=[]
        for i in range(ny+1):
            t=i/ny
            for j in range(nx+1):
                x=(j/nx*2-1)*LX;y=CY+s*HW*1.05*t;z=TOP-(TOP-WALL)*t;sag=.075*sin(pi*min(1,t*1.02))*(1-exp(-(bay(x)/.5)**2));p=V((x,y,z))
                v.append((x,y,z-sag+wrinkle(p+V((s*7,0,0)),1.6)))
                if i and j:q=i*(nx+1)+j;f.append((q-nx-2,q-nx-1,q,q-1))
        mesh('Canopy',v,f,yellow)
    for s in (-1,1):   # side walls, white above and blue below, three windows each
        v=[];f=[];mt=[];ny2=70
        for i in range(ny2+1):
            z=WALL-(WALL+.06)*i/ny2
            for j in range(nx+1):
                x=(j/nx*2-1)*LX;p=V((x,s*3,z));out=(.05*sin(pi*i/ny2)*(1-exp(-(bay(x)/.45)**2)))+wrinkle(p,1.8)+.012*sin(x*17+noise.noise(p*1.2)*4)*(1-i/ny2)**2
                v.append((x,CY+s*(HW+out),z))
                if i and j:
                    cx=(j-.5)/nx*2*LX-LX;cz=WALL-(WALL+.06)*(i-.5)/ny2;w=any(abs(cx-c)<.30 and .92<cz<1.42 for c in(-2.2,0.12,2.2))
                    q=i*(nx+1)+j;f.append((q-nx-2,q-nx-1,q,q-1));mt.append(2 if w else 1 if cz<.90 else 0)
        o=mesh('Wall',v,f,white);o.data.materials.append(blue);o.data.materials.append(pane)
        for q,m in zip(o.data.polygons,mt):q.material_index=m
        for c in (-2.2,.12,2.2):   # black binding, cross bars and the rolled cover with its ties
            y=CY+s*(HW-.012);r=[(c-.31,y,.91),(c+.31,y,.91),(c+.31,y,1.43),(c-.31,y,1.43),(c-.31,y,.91)]
            for a,b in zip(r,r[1:]):tube('Bind',[V(a),V(b)],.013,black,6,smooth=False)
            tube('Bar',[V((c,y,.91)),V((c,y,1.43))],.006,black,6,smooth=False);tube('Bar',[V((c-.31,y,1.17)),V((c+.31,y,1.17))],.006,black,6,smooth=False)
            tube('Cover',[V((c-.36+.72*t/8,y-s*.03,1.50-.02*sin(pi*t/8)+.006*sin(t*2.3))) for t in range(9)],.030,white if c else blue,12)
            for d in(-.2,.2):tube('Tie',[V((c+d,y-s*.055,1.53)),V((c+d+.01,y-s*.07,1.47)),V((c+d-.02,y-s*.05,1.36)),V((c+d+.03,y-s*.045,1.27))],.005,black,6)
    for s in (-1,1):   # gable ends
        v=[];f=[];n1,n2=90,70;mt=[]
        for i in range(n2+1):
            t=i/n2
            for j in range(n1+1):
                u=j/n1*2-1;h=TOP-(TOP-WALL)*abs(u);y=CY+u*HW;zz=t/.40*.96-.06 if t<.40 else .90+(t-.40)/.60*(h-.90);z=zz;p=V((s*5,y,z));v.append((s*(LX+.03*sin(pi*t)+wrinkle(p,1.8)+(.03*sin(y*15) if s<0 and abs(u)<.35 else 0)*(1-t)),y,z))
                if i and j:q=i*(n1+1)+j;f.append((q-n1-2,q-n1-1,q,q-1));mt.append(1 if (i-.5)/n2<.40 else 0)
        o=mesh('Wall',v,f,white);o.data.materials.append(blue)
        for q,m in zip(o.data.polygons,mt):q.material_index=m
        if s<0:
            for d in(-.52,0,.52):tube('Zip',[V((s*(LX-.02),CY+d,.02)),V((s*(LX-.02),CY+d*.96,1.95))],.009,black,6,smooth=False)
            tube('Zip',[V((s*(LX-.02),CY+.5*cos(a*pi/10),1.95+.12*sin(a*pi/10))) for a in range(11)],.009,black,6)
    for s in(-1,1):tube('Seam',[V((-LX,CY+s*(HW-.004),.90)),V((LX,CY+s*(HW-.004),.90))],.006,blue,6,smooth=False);tube('Seam',[V((s*(LX-.01),CY-HW,.90)),V((s*(LX-.01),CY+HW,.90))],.006,blue,6,smooth=False)
    for x in bays:
        for s in(-1,1):
            tube('Frame',[V((x,CY+s*(HW-.05),.02)),V((x,CY+s*(HW-.05),WALL-.06))],.019,steel,10,smooth=False);tube('Frame',[V((x,CY+s*(HW-.05),WALL-.06)),V((x,CY,TOP-.12))],.019,steel,10,smooth=False)
    for y,z in((CY,TOP-.12),(CY-HW+.05,WALL-.06),(CY+HW-.05,WALL-.06)):tube('Frame',[V((-LX,y,z)),V((LX,y,z))],.017,steel,10,smooth=False)
def turf():
    n=N('Turf');ob=n.coord();a=n.noise(ob,2.4,5,.6);n1=n.noise(ob,420,2,.7);g=n.mix(n.a('MapRange',{'Value':a,1:.42,2:.75,3:0.,4:.75}).outputs[0],lin('4A9044'),(.17,.14,.09))
    m=n.end(n.a('BsdfPrincipled',{'Base Color':n.mix(n1,g,tuple(x*.30 for x in lin('3F7F3A'))),'Roughness':.95,'Specular IOR Level':.15,'Normal':n.bump(n1,1.,.03)}))
    v=[];f=[];w=120
    for j in range(w+1):
        for i in range(w+1):
            x=(i/w*2-1)*LX;y=CY+(j/w*2-1)*HW;v.append((x,y,.03*noise.noise(V((x*1.1,y*1.1,3)))))
            if i and j:q=j*(w+1)+i;f.append((q-w-2,q-w-1,q,q-1))
    mesh('Turf',v,f,m)
def flags():
    black=plain('String','303030',.8);cols=['1E4FA8','E9E6DC','C5281F','1C7C44','E2B422'];mats=[]
    for c in cols:
        n=N('Flag '+c);uv=n.coord('UV');a=n.noise(uv,34,4,.8);s=n.a('SeparateXYZ',{0:uv});ln=n.math('GREATER_THAN',n.math('SINE',n.math('MULTIPLY',s.outputs[1],75.)),.1);inner=n.math('MULTIPLY',n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',s.outputs[0],.5)),.38),n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',s.outputs[1],.5)),.40))
        ink=n.math('MULTIPLY',n.math('MULTIPLY',ln,inner),n.math('GREATER_THAN',a,.47));col=n.mix(n.math('MULTIPLY',ink,.72),lin(c),(.02,.02,.03));p=n.a('BsdfPrincipled',{'Base Color':col,'Roughness':.9});mats.append(n.end(n.a('MixShader',{0:.45,1:p,2:n.a('BsdfTranslucent',{'Color':col})})))
    def run(a,b,sag,count):
        at=lambda t:a.lerp(b,t)-V((0,0,sag*4*t*(1-t)));tube('Line',[at(i/16) for i in range(17)],.003,black,4);d=(b-a).normalized();side=V((-d.y,d.x,0))
        for i in range(count):
            t0,t1=(i+.14)/count,(i+.86)/count;p,q=at(t0),at(t1);h=(q-p).length*1.12;v=[];f=[];uv=[];s=rng.random()*9
            for r in range(9):
                for c in range(9):u,w=c/8,r/8;z=p.lerp(q,u)-V((0,0,h*w))+side*(.012*w*sin(u*5+s)+.02*w*w*sin(s*3));v.append(z);uv.append((u,1-w));(r and c) and f.append(((r-1)*9+c-1,(r-1)*9+c,r*9+c,r*9+c-1))
            mesh('Flag',v,f,mats[i%5],uv=uv)
    y=CY+HW-.09
    for s in range(3):run(V((-3.25+s*2.17,y,1.66)),V((-3.25+(s+1)*2.17,y,1.66)),.05,15)
    y=CY-HW+.09
    for s in range(3):run(V((3.25-s*2.17,y,1.66)),V((3.25-(s+1)*2.17,y,1.66)),.05,15)
    for s in(-1,1):
        x=s*(LX-.1);run(V((x,CY-HW+.1,1.68)),V((x,CY,1.95)),.05,14);run(V((x,CY,1.95)),V((x,CY+HW-.1,1.68)),.05,14)
# ---- furniture -------------------------------------------------------------
X0,X1,Y0,Y1=-2.05,2.05,.34,1.30
def table():
    n=N('Runner');ob=n.coord('UV');s=n.a('SeparateXYZ',{0:ob});u=s.outputs[1];stripe=n.math('FRACT',n.math('MULTIPLY',u,4.1))
    cols=[(0,'8E1D22'),(.10,'D9A23A'),(.15,'17306E'),(.30,'E6DFCC'),(.34,'1C6B4B'),(.46,'C44A1E'),(.55,'15161C'),(.62,'D9A23A'),(.66,'7B2A6A'),(.80,'E6DFCC'),(.84,'8E1D22')]
    r=n.a('ValToRGB',{0:stripe});e=r.color_ramp;e.interpolation='CONSTANT'
    while len(e.elements)>1:e.elements.remove(e.elements[-1])
    e.elements[0].color=(*lin(cols[0][1]),1)
    for p,c in cols[1:]:e.elements.new(p).color=(*lin(c),1)
    zig=n.math('ABSOLUTE',n.math('SUBTRACT',n.math('FRACT',n.math('MULTIPLY',s.outputs[0],22.)),.5));mot=n.math('GREATER_THAN',n.math('ADD',zig,n.math('MULTIPLY',n.math('SINE',n.math('MULTIPLY',u,320.)),.2)),.36)
    th=n.math('MULTIPLY',n.math('ADD',n.math('SINE',n.math('MULTIPLY',s.outputs[0],4200.)),n.math('SINE',n.math('MULTIPLY',u,4200.))),.25);col=n.mix(n.math('MULTIPLY',mot,.38),r.outputs[0],lin('E6DFCC'))
    cloth=n.end(n.a('BsdfPrincipled',{'Base Color':n.mix(n.noise(ob,6,4),col,tuple([.02]*3),'MIX') if False else col,'Roughness':.9,'Specular IOR Level':.2,'Sheen Weight':.3,'Normal':n.bump(th,.6,.0015)}))
    legs=plain('Table steel','6F757B',.4,.8);v=[];f=[];uvs=[];nx,ny=260,90
    for j in range(ny+1):
        for i in range(nx+1):
            s=i/nx;t=(j/ny)*1.0;ax=X0-.03+s*(X1-X0+.06);ov=.20;L=(Y1-Y0)+2*ov;d=t*L-ov;y=Y0+d;z=TZ
            fold=.018*sin(ax*13+2*sin(ax*3.1))+.01*sin(ax*31)
            if d<0:y=Y0-.006-abs(fold)*(-d/ov)-.012*(-d/ov);z=TZ+d*.99
            elif d>Y1-Y0:e=d-(Y1-Y0);y=Y1+.006+abs(fold)*e/ov+.012*e/ov;z=TZ-e*.99
            else:z=TZ+.0012*noise.noise(V((ax*3,y*3,0)))
            v.append((ax,y,z));uvs.append((ax,d))
            if i and j:q=j*(nx+1)+i;f.append((q-nx-2,q-nx-1,q,q-1))
    mesh('Fore cloth',v,f,cloth,uv=uvs)
    for x in(-1.9,0,1.9):
        for y in(Y0+.08,Y1-.08):tube('Leg',[V((x,y,TZ-.02)),V((x,y,.02))],.016,legs,8,smooth=False)
    n=N('Placemat');ob=n.coord();w=n.a('TexWave',{'Vector':ob,'Scale':95.,'Distortion':0.},bands_direction='X').outputs[1];w2=n.a('TexWave',{'Vector':ob,'Scale':95.,'Distortion':0.},bands_direction='Y').outputs[1];ck=n.a('TexChecker',{'Vector':ob,'Scale':24.,'Color1':(*lin('2A2E36'),1),'Color2':(*lin('454B57'),1)}).outputs[0]
    mat=n.end(n.a('BsdfPrincipled',{'Base Color':n.mix(n.math('MULTIPLY',w,.55),ck,(.01,.011,.014)),'Roughness':.55,'Normal':n.bump(n.math('MAXIMUM',w,w2),.7,.0015)}))
    for x,y in SEATS:box('Fore mat',(.42,.29,.003),(x+R(-.01,.01),y,TZ+.004),mat,(0,0,R(-.04,.04)),.001)
SEATS=[(0,.515),(-1.05,.515),(1.1,.515),(-.62,1.13),(.52,1.13),(1.50,1.13),(-1.62,1.13)]
def chair(x,y,face,fabric,steel):
    s=face;P=lambda a,b,c:V((x+a,y+s*b,c));out=[]
    for a in(-.24,.24):
        out+=[tube('Chair',[P(a,-.20,.02),P(a,.20,.43)],.011,steel,8,smooth=False),tube('Chair',[P(a,.20,.02),P(a,-.22,.44),P(a,-.27,.88)],.011,steel,8,smooth=False),tube('Chair',[P(a,.18,.62),P(a,-.24,.62)],.015,steel,8,smooth=False)]
    v=[];f=[]
    for j in range(25):
        for i in range(17):
            u=i/16*2-1;t=j/24
            if t<.5:q=t*2;p=P(u*.24,.20-.41*q,.43-.045*(1-u*u)*sin(pi*q)-.01*q)
            else:q=(t-.5)*2;p=P(u*.24,-.215-.055*q-.04*(1-u*u),.44+.44*q)
            v.append(p+V((0,0,.003*noise.noise(p*9))))
            if i and j:z=j*17+i;f.append((z-18,z-17,z,z-1))
    o=mesh('Chair cloth',v,f,fabric);o.modifiers.new('S','SOLIDIFY').thickness=.006
def seating():
    steel=plain('Chair steel','23262A',.4,.6);red=nylon('Chair red','9E1F22',0,.6,.004);green=nylon('Chair green','34452F',0,.6,.004)
    for i,(x,y) in enumerate(SEATS[1:3]):chair(x,-.05,1,[red,green][i%2],steel)
    for i,(x,y) in enumerate(SEATS[3:]):chair(x,1.74,-1,[green,red][i%2],steel)
# ---- food ------------------------------------------------------------------
def soft(name,color,rough=.35,sss=.25,bump=.2,scale=60,var=None,coat=.35):
    n=N(name);ob=n.coord();a=n.noise(ob,scale,5,.6);b=n.noise(ob,scale*.22,4,.6);c=n.mix(n.a('MapRange',{'Value':b,1:.35,2:.7}).outputs[0],lin(color),lin(var or color))
    return n.end(n.a('BsdfPrincipled',{'Base Color':c,'Roughness':rough,'Subsurface Weight':sss,'Subsurface Radius':(.006,.003,.0015),'Coat Weight':coat,'Coat Roughness':.12,'Normal':n.bump(a,bump,.0025)}))
def lump(r,mat,loc,sq=(1,1,1),rough=.25,cube=0.,rot=None,parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=22,ring_count=14,radius=1) if cube<=0 else bpy.ops.mesh.primitive_cube_add(size=1.5)
    o=bpy.context.object;o.name='Food'
    if cube>0:s=o.modifiers.new('S','SUBSURF');s.levels=s.render_levels=3;m=o.modifiers.new('B','BEVEL');m.width=.3;bpy.ops.object.modifier_move_to_index(modifier='B',index=0);k.bake(o)
    s=R(0,99)
    for q in o.data.vertices:p=q.co;d=1+rough*noise.noise(p*1.5+V((s,0,0)))+rough*.4*noise.noise(p*4+V((0,s,0)));q.co=V((p.x*sq[0],p.y*sq[1],p.z*sq[2]))*d*r
    o.location=loc;o.rotation_euler=rot or (R(0,6),R(0,6),R(0,6));o.data.materials.append(mat);o.data.shade_smooth();return o
def ceramic():
    return bpy.data.materials.get('Ceramic') or plain('Ceramic','F0EFEA',.12,wear=.03,bump=.01,spec=.6,coat=.5)
def bowl(x,y,z=TZ+.006,r=.074,h=.062):
    a=[(0,.004),(r*.42,.004),(r*.44,0),(r*.50,0),(r*.52,.008),(r*.74,h*.38),(r*.92,h*.75),(r,h),(r*.985,h+.0015),(r*.96,h),(r*.88,h*.75),(r*.70,h*.40),(r*.46,.014),(0,.012)]
    return lathe('Fore bowl',a,ceramic(),96,(x,y,z))
def plate(x,y,r=.125,z=TZ+.004):
    return lathe('Fore plate',[(0,.004),(r*.55,.004),(r*.57,0),(r*.62,0),(r*.64,.005),(r*.97,.022),(r,.026),(r*.99,.028),(r*.95,.026),(r*.66,.010),(0,.008)],ceramic(),96,(x,y,z))
def noodle(cx,cy,z,r,count,mat,seed):
    g=random.Random(seed)
    for i in range(count):
        a=g.uniform(0,6.3);q=r*sqrt(g.random())*.72;p=V((cx+q*cos(a),cy+q*sin(a),z));d=g.uniform(0,6.3);pts=[]
        for s in range(18):
            d+=g.uniform(-.75,.75);p=p+V((cos(d),sin(d),0))*.0095;o=V((p.x-cx,p.y-cy,0))
            if o.length>r*.86:d+=1.8;p=V((cx,cy,0))+o.normalized()*r*.86+V((0,0,p.z))
            pts.append(V((p.x,p.y,z+.012*(1-(o.length/r)**2)+g.uniform(-.004,.005)+.004*sin(s*1.1+i))))
        tube('Food',pts,g.uniform(.0021,.0026),mat,8)
def rice(cx,cy,z,r,count,mat):
    import numpy as np
    base=lump(1,mat,(cx,cy,z-.012),(r*.9,r*.9,.030),.05,0,(0,0,0));bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=6,radius=1);g=bpy.context.object;me=g.data
    for q in me.vertices:q.co=V((q.co.x*.0031,q.co.y*.00115,q.co.z*.00110))
    me.shade_smooth();me.materials.append(mat);bpy.data.objects.remove(g)
    for i in range(count):
        a=R(0,6.3);q=r*.90*sqrt(rng.random());o=link(bpy.data.objects.new('Food',me));o.location=(cx+q*cos(a),cy+q*sin(a),z-.012+.031*sqrt(max(0,1-(q/(r*.93))**2))+R(-.001,.0022)+.004*noise.noise(V((q*30*cos(a),q*30*sin(a),2))));o.rotation_euler=(R(-.5,.5),R(-.6,.6),R(0,6.3))
def mats():
    g=globals()
    g['M']={'potato':soft('Potato','E0B24A',.38,.35,.25,90,'C98F2C'),'chicken':soft('Chicken','8A4A20',.33,.2,.6,70,'B97A3E'),'pepper':soft('Pepper','2F7A1E',.22,.15,.12,40,'4E9A2C',.6),'tomato':soft('Tomato','C22A12',.18,.4,.12,45,'DE5A20',.7),'egg':soft('Egg','EFC04A',.42,.4,.5,70,'F6DA8A',.2),'noodle':soft('Noodle','E9D49A',.32,.5,.1,120,'DCC07A',.4),'rice':soft('Rice','F1EDE0',.4,.55,.08,200,'E8E2CF',.2),'chili':soft('Chili','6A1108',.25,.1,.5,160,'2A0704',.7),'soup':soft('Broth','A8621C',.08,.1,.03,20,'C07C2A',1.),'lentil':soft('Lentil','C98A1E',.16,.35,.25,60,'DDA93A',.8),'green':soft('Greens','1F5A20',.35,.2,.7,50,'3C8230',.4),'momo':soft('Dough','EDE3CC',.36,.5,.12,60,'E0D3B4',.35),'beef':soft('Beef','4A2414',.35,.1,.6,70,'6B3A20',.4),'scallion':soft('Scallion','4F9E2F',.3,.3,.1,60,'BFD98A',.4)}
def _keep():
    for m in M.values():m.use_fake_user=True
def strip(p,mat,l=.045,w=.009,bend=.35,rot=None):
    v=[];f=[];a0=R(0,6.3) if rot is None else rot;tilt=R(-.35,.35)
    for i in range(15):
        t=i/14-.5
        for j in range(5):
            u=j/4-.5;c=V((t*l,u*w,-(u*2)**2*w*.18+bend*l*(.25-t*t)*.8));c.rotate(k.Euler((tilt,0,a0)));v.append(V(p)+c)
            if i and j:q=i*5+j;f.append((q-6,q-5,q,q-1))
    o=mesh('Food',v,f,mat);s=o.modifiers.new('S','SOLIDIFY');s.thickness=.0028;b=o.modifiers.new('B','SUBSURF');b.render_levels=1;return o
def spread(r):a=R(0,6.3);q=r*sqrt(rng.random());return q*cos(a),q*sin(a),1-(q/r)**2
def dish(kind,cx,cy,z,r,n=1.,dome=.02):
    """Loose pieces of one dish piled over a radius r."""
    at=lambda h=0:(lambda s:(cx+s[0],cy+s[1],z+s[2]*dome+h))(spread(r))
    if kind=='chicken':
        for i in range(int(13*n)):lump(R(.011,.016),M['potato'],at(R(0,.008)),(1,.8,.7),.16,.8)
        for i in range(int(12*n)):lump(R(.013,.018),M['chicken'],at(R(.002,.012)),(1.2,.85,.7),.5)
        for i in range(int(13*n)):strip(at(.014),M['pepper'],R(.03,.045),.010,R(.2,.6))
        for i in range(int(12*n)):lump(R(.003,.006),M['chili'],at(.016),(1.4,1,.4),.6)
    if kind=='tomato':
        for i in range(int(20*n)):lump(R(.012,.019),M['egg'],at(R(0,.010)),(1.2,1,.55),.75)
        for i in range(int(11*n)):lump(R(.013,.018),M['tomato'],at(R(.004,.012)),(1.35,.7,.6),.25)
        for i in range(int(10*n)):strip(at(.014),M['pepper'],R(.026,.04),.009,R(.2,.5))
        for i in range(int(12*n)):lathe('Food',[(.0022,0),(.0032,0),(.0032,.004),(.0022,.004),(.0022,0)],M['scallion'],14,at(.018),(R(0,3),R(0,3),0),0)
    if kind=='greens':
        for i in range(int(34*n)):strip(at(R(0,.012)),M['green'],R(.05,.085),R(.013,.022),R(-.3,.5))
        for i in range(int(8*n)):lump(R(.004,.007),M['egg'],at(.014),(1.3,1,.5),.4)
    if kind=='beef':
        for i in range(int(30*n)):strip(at(R(0,.012)),M['beef'],R(.028,.045),R(.010,.015),R(-.2,.4))
        for i in range(int(16*n)):strip(at(.015),M['scallion'],R(.02,.035),.005,.1)
        for i in range(int(16*n)):lump(R(.003,.005),M['chili'],at(.016),(1.4,1,.4),.5)
def momo(x,y,z,turn=0):
    v=[];f=[];m=48
    for j in range(17):
        t=j/16;r=.025*(sin(pi*min(1,.10+t*.90))**.62)*(1-.10*t);h=.029*t
        for i in range(m):a=2*pi*i/m+t*t*.9;rr=r*(1+.13*step(.30,.9,t)*sin(12*a));v.append((rr*cos(a),rr*sin(a),h))
        if j:
            for i in range(m):q=(j-1)*m;f.append((q+i,q+(i+1)%m,q+m+(i+1)%m,q+m+i))
    f.append(tuple(range(16*m,17*m)));o=mesh('Food',v,f,M['momo']);o.location=(x,y,z);o.rotation_euler=(R(-.1,.1),R(-.1,.1),turn);o.scale=(R(.94,1.06),)*3;return o
def jar(x,y,label='B3201A'):
    glass=N('Glass');g=glass.end(glass.a('BsdfPrincipled',{'Base Color':(.95,.97,.97,1),'Roughness':.03,'Transmission Weight':1.,'IOR':1.45}))
    oil=soft('Chili oil','7A1206',.12,.1,.6,120,'B0300C',.9);z=TZ+.005
    lathe('Fore jar',[(0,.002),(.030,.002),(.033,.006),(.033,.070),(.028,.082),(.027,.094),(.0255,.094),(.0265,.082),(.031,.069),(.031,.008),(0,.006)],g,64,(x,y,z));lathe('Fore oil',[(0,.008),(.0303,.009),(.0303,.050),(0,.052)],oil,48,(x,y,z))
    n=N('Label');uv=n.coord('Generated');s=n.a('SeparateXYZ',{0:uv});p=n.math('GREATER_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',s.outputs[2],.5)),.32);m=n.end(n.a('BsdfPrincipled',{'Base Color':n.mix(p,lin('E8C22A'),lin(label)),'Roughness':.4}));lathe('Fore label',[(.0334,.022),(.0334,.060)],m,64,(x,y,z))
def setting():
    """Everything on the table except the player's own bowl."""
    steel=plain('Steel','C4C7CA',.18,1.,wear=.08,bump=.05);wood=plain('Chopstick','6B2E17',.35,wear=.1,coat=.4);red=k.scuffed('Flask red','A81E22','B9BCC0');blue=k.scuffed('Flask blue','1F4E8C','B9BCC0');tin=plain('Tin','D8A92C',.35,.3);paper=plain('Tissue','F2F2F0',.95);cork=plain('Cap','1A1B1E',.5)
    def sticks(x,y,a=.1,lay=0):
        for d in(0,.011):p=V((x+d,y-.11,TZ+.012+lay));q=V((x+d*1.3+a*.23,y+.12,TZ+.012+lay));tube('Fore stick',[p,q],.0033,wood,8,smooth=False)
    def flask(x,y,m,h=.30):
        lathe('Fore flask',[(0,0),(.052,0),(.054,.004),(.054,h*.72),(.050,h*.78),(.036,h*.86),(.034,h*.88)],m,72,(x,y,TZ+.004));lathe('Fore flask',[(.036,h*.86),(.037,h*.98),(.030,h),(0,h)],steel,64,(x,y,TZ+.004));tube('Fore flask',[V((x+.052,y,TZ+h*.68)),V((x+.095,y,TZ+h*.62)),V((x+.095,y,TZ+h*.28)),V((x+.053,y,TZ+h*.22))],.007,cork,8)
    for i,(kind,x,y) in enumerate((('tomato',-.30,.83),('chicken',.27,.86),('greens',-.02,.95),('beef',.92,.80),('tomato',1.35,.90),('greens',-1.12,.86))):
        plate(x,y);dish(kind,x,y,TZ+.018,.082,1.6,.022)
    for x,y in SEATS[1:]:
        bowl(x+.02,y,r=.066,h=.056);sticks(x+.13,y,R(-.1,.1));rice(x+.02,y,TZ+.045,.055,500,M['rice'])
    flask(.60,.79,red);flask(-.66,.86,blue,.27);flask(1.12,.93,red,.28);jar(.40,.70);jar(-.47,.70,'1F5A2A');jar(.47,.725,'C96A12')
    for x,y in((-.21,.66),(.86,.60),(-.36,1.02),(.27,1.10)):
        lathe('Fore mug',[(0,.003),(.034,.003),(.037,.006),(.039,.080),(.041,.083),(.037,.082),(.035,.010),(0,.008)],steel,56,(x,y,TZ+.004));lathe('Fore tea',[(0,.066),(.0365,.066)],M['soup'],32,(x,y,TZ+.004),bevel=0);tube('Fore mug',[V((x-.038,y,TZ+.072)),V((x-.066,y,TZ+.066)),V((x-.064,y,TZ+.030)),V((x-.038,y,TZ+.022))],.0038,steel,8)
    box('Fore tissue',(.22,.115,.075),(-.86,.70,TZ+.042),plain('Tissue box','3B7FA5',.6),(0,0,.2),.006);k.mesh('Fore tissue',[(-.90,.68,TZ+.08),(-.82,.70,TZ+.08),(-.83,.72,TZ+.135),(-.88,.69,TZ+.15)],[(0,1,2,3)],paper)
    for i in range(5):lathe('Fore bowl',[(0,.004),(.028,.004),(.030,0),(.034,0),(.052,.030),(.066,.056),(.0645,.057),(.049,.030),(0,.012)],ceramic(),64,(-1.40,.70,TZ+.006+i*.014))
    lathe('Fore holder',[(0,.002),(.036,.002),(.038,.115),(.036,.115),(.034,.006),(0,.006)],tin,48,(.74,.93,TZ+.004))
    for i in range(14):a=R(0,6.3);tube('Fore stick',[V((.74+.012*cos(a),.93+.012*sin(a),TZ+.012)),V((.74+.040*cos(a),.93+.040*sin(a),TZ+R(.22,.245)))],.0032,wood,8,smooth=False)
def hall():
    """Heater, side table, boxes, lamps and clothes along the walls."""
    grey=plain('Heater','8E9499',.45,.5);dark=plain('Grill','17181A',.6,.4);steel=plain('Shelf steel','9AA0A5',.35,.8);x,y=2.15,2.42;box('Heater',(.42,.34,.72),(x,y,.38),grey,(0,0,-.25),.02);box('Heater',(.34,.03,.36),(x-.045,y-.172,.40),dark,(0,0,-.25),.01)
    hot=k.glow('Coil',(1.,.23,.05),0.)
    for i in range(4):tube('Coil',[V((x-.20,y-.150-.0,.28+i*.075)),V((x+.115,y-.235,.28+i*.075))],.010,hot,8,smooth=False)
    for i in range(9):tube('Heater',[V((x-.19+i*.038,y-.168-.0098*i,.235)),V((x-.19+i*.038,y-.168-.0098*i,.57))],.003,steel,6,smooth=False)
    wood=plain('Ply','B08A55',.7,bump=.3);box('Shelf',(1.9,.45,.03),(-1.55,2.60,.74),wood,bevel=.004)
    for a in(-2.4,-.7):
        for b in(2.42,2.78):tube('Shelf',[V((a,b,.02)),V((a,b,.73))],.014,steel,8,smooth=False)
    pots=plain('Pot','B7BABD',.25,.95,wear=.15)
    for px,r,h in((-2.15,.15,.17),(-1.75,.12,.14),(-1.42,.17,.12)):lathe('Pot',[(0,.0),(r,.0),(r+.004,.008),(r+.004,h),(r+.012,h+.004),(r-.003,h),(r-.004,.01),(0,.008)],pots,64,(px,2.6,.757));lathe('Pot',[(0,h+.04),(.015,h+.038),(.016,h+.022),(r*.8,h+.014),(r+.008,h+.003)],pots,64,(px,2.6,.757))
    for i in range(11):
        c=['C23B1E','2B6A3A','D9A527','2C4E8F','8A3B6A','E3DBC8'][i%6];box('Goods',(R(.07,.13),R(.07,.12),R(.10,.22)),(-1.15+.115*i*.55,2.62+R(-.05,.05),.84),plain('Goods %d'%i,c,.5,wear=.1),(0,0,R(-.3,.3)),.006)
    for i in range(7):
        c=['1E5FA8','1E5FA8','D06A1C','3A3F45'][i%4];lathe('Barrel',[(0,0),(.20,0),(.22,.02),(.225,.30),(.235,.31),(.225,.32),(.22,.60),(.235,.62),(.235,.67),(.21,.69),(0,.70)],plain('Barrel %d'%i,c,.45,wear=.3),64,(-2.95+R(-.03,.03),-.9+i*.5 if i<4 else 2.4,.02)) if i<5 else None
    with bpy.data.libraries.load(str(ROOT/'.cache/tent/camp.blend')) as (src,dst):dst.objects=['DuffelA','DuffelB','CoilA','Oxygen']
    a,b,c,d=[link(o) for o in dst.objects]
    for o,loc,turn in((a,(2.75,1.75,.04),1.2),(b,(2.72,-.25,.04),1.7),(c,(2.70,-.75,.05),.6),(d,(2.98,.75,.08),0)):o.location=loc;o.rotation_euler=(0,0,turn)
    d.rotation_euler=(pi/2,0,.2)
    board=plain('Board','F3F4F2',.25,wear=.04,bump=.02);rim=plain('Board rim','A7ACB1',.3,.8);bx,by,bz=1.10,CY+HW-.13,1.17;box('Board',(.86,.014,.60),(bx,by,bz),board,bevel=.003)
    for e in((.88,.02,.02,0,.30),(.88,.02,.02,0,-.30),(.02,.02,.62,.43,0),(.02,.02,.62,-.43,0)):box('Rim',e[:3],(bx+e[3],by-.004,bz+e[4]),rim,bevel=.003)
    font=bpy.data.fonts.load('C:/Windows/Fonts/simkai.ttf')
    for i,(t,col) in enumerate((('早饭 7:30','1B2C66'),('午饭 12:30','1B2C66'),('晚饭 18:30','1B2C66'),('每人每天喝 4 升水','A31D18'))):
        q=bpy.data.curves.new('Ink','FONT');q.body=t;q.font=font;q.size=.085 if i<3 else .078;q.extrude=.0004;o=link(bpy.data.objects.new('Ink',q));o.location=(bx-.37,by-.009,bz+.17-i*.125);o.rotation_euler=(pi/2,.01*(i%2),0);q.materials.append(plain('Ink %d'%i,col,.6))
    cable=plain('Cable','20211F',.6);tube('Cable',[V((-3+i*.5,CY,2.52-.05*sin(i*1.57))) for i in range(13)],.004,cable,6);bulb=k.glow('Bulb',(1.,.70,.40),0.)
    for bx in(-1.6,.35,2.1):
        tube('Cable',[V((bx,CY,2.50)),V((bx,CY,2.20))],.003,cable,6);lathe('Lamp',[(.012,.07),(.016,.06),(.016,.03),(.013,.028)],cable,32,(bx,CY,2.13));bpy.ops.mesh.primitive_uv_sphere_add(radius=.032,location=(bx,CY,2.125));o=bpy.context.object;o.name='Bulb';o.data.materials.append(bulb);o.data.shade_smooth()
def outside():
    n=N('Snowfield');mesh('Ground out',[(-60,-60,-.05),(60,-60,-.05),(60,60,-.05),(-60,60,-.05)],[(0,1,2,3)],n.end(n.a('BsdfPrincipled',{'Base Color':(.42,.41,.40,1),'Roughness':1.})))
def model():
    K['reset']();mats();_keep();shell();turf();flags();table();seating();setting();hall();outside();k.FINE=True
# ---- the player's own meal ---------------------------------------------------
MEALS=['noodle','dal','fried','momo'];BX,BY=0.,.55
def meal(kind,level):
    """level 0 full, 1 half eaten, 2 nearly empty. Everything is named Meal."""
    rng.seed(kind+str(level));before=set(bpy.data.objects);left=[1,.55,.16][level];z=TZ+.006
    if kind in('noodle','fried'):
        r,h=.088,.072;bowl(BX,BY,r=r,h=h);top=z+h*[.80,.56,.30][level];rr=r*[.88,.76,.60][level]
        if kind=='noodle':
            lathe('Food',[(0,top-z-.004),(rr*1.02,top-z-.004)],M['soup'],48,(BX,BY,z),bevel=0);noodle(BX,BY,top-.004,rr*.98,int([95,60,12][level]),M['noodle'],level);dish('tomato',BX+.01,BY+.012,top+.004,rr*.62,.9*left,.012);dish('chicken',BX-.02,BY-.02,top+.002,rr*.6,.35*left,.010)
        else:
            rice(BX,BY,top,rr,int([5200,3200,500][level]),M['rice']);at=lambda:(lambda s:(BX+s[0],BY+s[1],top+.018*s[2]*left+.002))(spread(rr*.85))
            for i in range(int(46*left)):lump(R(.004,.008),M['egg'],at(),(1.3,1,.6),.6)
            for i in range(int(30*left)):lump(R(.004,.006),M['beef'],at(),(1.2,1,.7),.5)
            for i in range(int(34*left)):lathe('Food',[(.0022,0),(.0032,0),(.0032,.004),(.0022,.004),(.0022,0)],M['scallion'],14,at(),(R(0,3),R(0,3),0),0)
            for i in range(int(12*left)):lump(R(.003,.005),M['chili'],at(),(1.4,1,.4),.5)
    if kind=='dal':   # rice in the middle of a steel tray, small bowls round it
        steel=bpy.data.materials['Steel'];r=.150;lathe('Fore tray',[(0,.003),(r*.95,.003),(r,.008),(r+.003,.024),(r,.025),(r*.965,.010),(0,.007)],steel,96,(BX,BY,z));rr=.066*[1,.80,.42][level];rice(BX,BY-.018,z+.030,rr,int([4200,2300,420][level]),M['rice'])
        for i,(m,a) in enumerate((('lentil',2.45),('chicken',1.57),('greens',.70))):
            px,py=BX+.098*cos(a),BY+.090*sin(a)
            if m=='greens':dish('greens',px,py,z+.010,.030,.55*max(.2,left),.012);continue
            lathe('Fore cup',[(0,.002),(.030,.002),(.034,.006),(.037,.034),(.0355,.034),(.032,.008),(0,.006)],steel,56,(px,py,z+.006));lathe('Food',[(0,.012+.016*left),(.0345,.012+.016*left)],M['lentil'] if m=='lentil' else M['soup'],40,(px,py,z+.006),bevel=0)
            if m=='chicken':dish('chicken',px,py,z+.016+.012*left,.022,.35*max(.3,left),.006)
        for i in range(int(3*left+.9)):lump(.012,M['chili'],(BX-.10+.012*i,BY-.07,z+.012),(1.5,1,.5),.6)
    if kind=='momo':
        plate(BX,BY,.128);n=[8,4,1][level]
        for i in range(n):
            a=i*2*pi/7+.3;q=.066 if i<7 else 0;momo(BX+.012+q*cos(a),BY+q*sin(a),z+.007,a)
        lathe('Fore cup',[(0,.002),(.026,.002),(.030,.024),(.0285,.024),(.024,.005),(0,.004)],ceramic(),48,(BX-.085,BY+.055,z+.016));lathe('Food',[(0,.018),(.027,.018)],M['chili'],32,(BX-.085,BY+.055,z+.016),bevel=0)
    new=[o for o in bpy.data.objects if o not in before]
    for o in new:o['meal']=1
    return new
def sticks_with(kind):
    """Chopsticks with one bite, seen by the player. Rendered alone, transparent."""
    wood=bpy.data.materials['Chopstick'];p=V((.0,.40,1.02));back=V((.20,-.20,.03));c=V((0,.012,0))
    for d in(-1,1):a=p+V((-.003,.008*d*.9,.004*d));tube('Fore stick',[a+V((-.030,.026,-.002)),p+back+V((.004,.022*d,.012*d))],.0036,wood,10,smooth=False)
    if kind=='noodle':
        for i in range(16):
            s=R(-.012,.012);pts=[p+V((s-.012+R(-.004,.004),R(-.010,.014),.006))]
            for j in range(1,12):t=j/11;pts.append(p+V((s-.012+.010*sin(t*4+i),R(-.002,.002)+.010*cos(i*1.7),.006-.095*t*(1-.25*(i%4)/3))))
            tube('Food',pts,.0023,M['noodle'],8)
        lump(.010,M['egg'],p+V((-.014,-.004,-.030)),(1.2,1,.6),.6)
    elif kind=='momo':momo(p.x-.020,p.y+.002,p.z-.014,.4)
    elif kind=='dal':lump(.013,M['chicken'],p+V((-.018,0,.002)),(1.2,.9,.8),.5);lump(.009,M['potato'],p+V((-.010,-.006,-.010)),(1,1,.8),.2,.8)
    else:
        lump(.011,M['rice'],p+V((-.016,0,0)),(1.3,1,.8),.5)
        for i in range(110):o=lump(.0016,M['rice'],p+V((-.016+R(-.015,.015),R(-.012,.012),R(-.008,.011))),(2,.8,.7),0.)
        lump(.006,M['egg'],p+V((-.014,-.006,.009)),(1.3,1,.6),.6)
# ---- render ------------------------------------------------------------------
def setup(layer,w,h,samples):
    k.setup(layer,w,h,samples,True);s=bpy.context.scene;c=s.camera;c.location=EYE;s.render.film_transparent=False;bg=s.world.node_tree.nodes['Background'];bg.inputs[1].default_value=1.6 if layer=='sky' else 0
    sun=bpy.data.objects['Sun'];sun.data.energy=5.4 if layer=='sky' else 0;sun.rotation_euler=V((-.45,-.30,.60)).to_track_quat('Z','Y').to_euler()
    for m,p in(('Bulb',150.),('Coil',16.)):
        for n in bpy.data.materials[m].node_tree.nodes:
            if n.type=='EMISSION':n.inputs['Strength'].default_value=p if layer=='lamp' else 0
def shot(path,exr=True):
    s=bpy.context.scene;s.render.image_settings.file_format='OPEN_EXR' if exr else 'PNG';s.render.image_settings.color_mode='RGBA'
    if exr:s.render.image_settings.color_depth='16'
    s.render.filepath=str(path);bpy.ops.render.render(write_still=True)
CROP=(-24,24,-68,-22)   # lon, lat window of the player's place setting
def main():
    a=sys.argv[sys.argv.index('--')+1:];mode=a[0];OUT.mkdir(parents=True,exist_ok=True);blend=ROOT/'blender/mess.blend'
    if mode=='model':model();bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True);return
    bpy.ops.wm.open_mainfile(filepath=str(blend));g=globals();names={'potato':'Potato','chicken':'Chicken','pepper':'Pepper','tomato':'Tomato','egg':'Egg','noodle':'Noodle','rice':'Rice','chili':'Chili','soup':'Broth','lentil':'Lentil','green':'Greens','momo':'Dough','beef':'Beef','scallion':'Scallion'};g['M']={q:bpy.data.materials[v] for q,v in names.items()}
    s=bpy.context.scene
    if mode=='preview':
        meal(a[1] if len(a)>1 else 'noodle',0);w=int(a[2]) if len(a)>2 else 1600
        for l in a[3:] or('sky','lamp'):setup(l,w,w//2,70);s.view_settings.exposure=.4;shot(OUT/('preview_%s.png'%l),False)
    if mode=='layer':setup(a[1],6144,3072,300) if a[1]=='sky' else setup(a[1],4096,2048,300);shot(OUT/(a[1]+'.exr'))
    if mode=='food':
        for level in(0,1,2):
            new=meal(a[1],level)
            for l in('sky','lamp'):
                setup(l,7680,3840,220);x0,x1,y0,y1=CROP;s.render.use_border=s.render.use_crop_to_border=True;s.render.border_min_x,s.render.border_max_x=(x0+180)/360,(x1+180)/360;s.render.border_min_y,s.render.border_max_y=(y0+90)/180,(y1+90)/180;shot(OUT/('%s%d_%s.exr'%(a[1],level,l)))
            for o in new:bpy.data.objects.remove(o,do_unlink=True)
    if mode=='bite':
        for o in bpy.data.objects:
            if o.type in('MESH','CURVE','FONT'):o.visible_camera=False
        old=set(bpy.data.objects);sticks_with(a[1]);setup('sky',1024,1024,200);s.render.film_transparent=True;c=s.camera;c.data.type='PERSP';c.data.sensor_fit='VERTICAL';c.data.angle=math.radians(50);c.rotation_euler=(pi/2-.42,0,0);shot(OUT/('bite_%s.exr'%a[1]))
    if mode=='mask':
        m={}
        for tag,col in(('fore',(0,0,1)),('cloth',(0,1,0)),('rest',(0,0,0))):n=N('Mask '+tag);m[tag]=n.end(n.a('Emission',{'Color':(*col,1.)}))
        for o in bpy.data.objects:
            if o.type not in('MESH','CURVE'):continue
            t='fore' if o.name.startswith(('Fore','Food')) else 'cloth' if o.name.startswith(('Canopy','Flag')) else 'rest'
            for i in range(len(o.data.materials)):o.data.materials[i]=m[t]
        setup('none',3072,1536,16)
        for q in m.values():
            for e in q.node_tree.nodes:
                if e.type=='EMISSION':e.inputs['Strength'].default_value=1
        shot(OUT/'mask.png',False)
main()
