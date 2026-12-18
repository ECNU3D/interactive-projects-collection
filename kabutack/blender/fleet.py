"""Rigid assemblies for the archive. Geometry & local pivots in mm, -Y faces camera."""
from math import *
from mathutils import Matrix as Mat,Vector as V
from b02.shell02 import Skin,X,Y,Z,side,signpow
I=Mat.Identity(3)
O=V((0,0,0))
def rx(a):return Mat.Rotation(radians(a),3,'X')
def ry(a):return Mat.Rotation(radians(a),3,'Y')
def rz(a):return Mat.Rotation(radians(a),3,'Z')
def mix(a,b,u):return a+(b-a)*u
def e(t,a,b):
    u=min(1,max(0,(t-a)/(b-a)))
    return u*u*(3-2*u)
def bump(t,a,b):return sin(pi*e(t,a,b))
class Paint(dict):
    def __missing__(self,key):
        import build_kabutack as kit
        if not key.startswith('#'):raise KeyError(key)
        rgb=[int(key[i:i+2],16)/255 for i in (1,3,5)]
        color=[x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in rgb]
        self[key]=kit.mat('Enamel '+key,color,.29,.255,.39)
        return self[key]
class Machine(Skin):
    def __init__(self,code):
        import build_kabutack as kit
        materials=Paint(kit.M)
        for k,c in dict(onyx='121722',green='0a9c5e',sun='ffc211',amber='fa8808',orange='ff6813',
                        pink='f47791',purple='804999',navy='162a5e',sky='59bded',ruby='ea0714',aqua='05e0de').items():
            materials[k]=materials['#'+c]
        materials['nickel']=kit.mat('Satin metal',(.67,.695,.735),.73,.29,.18)
        for k,p in [('ruby',.33),('aqua',.24),('glint',.34)]:
            bs=materials[k].node_tree.nodes.get('Principled BSDF')
            bs.inputs['Emission Color'].default_value=materials[k].diffuse_color
            bs.inputs['Emission Strength'].default_value=p
        super().__init__(materials,False)
        self.prefix=code.upper()+'.'
        self.piv={};self.bones={}
        self.bone('Master',None,O,200*Z)
    def bone(self,k,parent,pivot,tip=None,hidden=False):
        assert k not in self.piv and (parent is None or parent in self.piv),(k,parent)
        p=V(pivot);self.piv[k]=p
        q=V(tip) if tip is not None else p+Z*82
        if (q-p).length<.01:q=p+50*Z
        self.bones[k]=(parent,p*.001,q*.001,hidden)
        self.b=k
        return k
    def move(self,k,delta=O,rot=I,scale=1.):
        assert k in self.piv,k
        self.local[k]=(V(delta),rot,max(.001,float(scale)))
    def place(self,k,p,rot=I,scale=1.):
        assert k in self.piv,k
        self.world[k]=(V(p),rot,max(.001,float(scale)))
    def sample(self,script,t):
        self.lift=0;self.local={};self.world={}
        script.pose(self,t)
        for name,(parent,*_) in self.bones.items():
            if name in self.world:continue
            d,r,k=self.local.get(name,(O,I,1.))
            if parent:
                p,a,s=self.world[parent]
                self.world[name]=(p+a@((self.piv[name]-self.piv[parent]+d)*s),a@r,k*s)
            else:self.world[name]=(self.piv[name]+d,r,k)
        return {k:(p*.001,r,s) for k,(p,r,s) in self.world.items()}
    def ball(self,label,key,p,r,rot=I):
        p=V(p)
        if isinstance(r,(int,float)):r=(r,r,r)
        a,b,c=r
        rows=[]
        for j in range(23):
            t=(j/22-.5)*pi*.998
            rows.append([p+rot@V((a*cos(t)*cos(i*pi/18),b*cos(t)*sin(i*pi/18),c*sin(t))) for i in range(36)])
        return self.stack(label,key,rows,smooth=True)
    def block(self,label,key,p,dims,r=5,rot=I):
        w,d,h=V(dims)*.5
        return self.stack(label,key,[[V(p)+rot@V((a*w,b*d,z)) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]] for z in (-h,h)],min(r,w*.97,d*.97,h*.97))
    def rod(self,label,key,p,q,r,edge=2):
        p,q=V(p),V(q)
        if (q-p).length>.001:self.disc(label,key,(p+q)*.5,q-p,r,(q-p).length,edge)
    def link(self,label,key,p,q,r0,r1):
        p,q=V(p),V(q)
        d=(q-p).length
        if d<.001:return
        self.round(label,key,p,q-p,[(f*d,max(.2,mix(r0,r1,f)*k),max(.2,mix(r0,r1,f)*k)) for f,k in [(0,.93),(.026,.996),(.075,1),(.925,1),(.974,.996),(1,.93)]],40)
    def ring(self,label,key,p,axis,radius,tube):
        p=V(p);n=V(axis).normalized()
        x=n.orthogonal().normalized();y=n.cross(x)
        rows=[]
        for i in range(57):
            radial=cos(i*pi/28)*x+sin(i*pi/28)*y
            rows.append([p+(radius+tube*cos(j*pi/7))*radial+n*(tube*sin(j*pi/7)) for j in range(14)])
        self.stack(label,key,rows,smooth=True)

