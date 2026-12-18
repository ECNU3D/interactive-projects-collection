"""Swept shells and match points on the three special-episode suits."""
from fleet import *

def blade(m,label,key,points,edge=3):
    # Convex perimeter in front view. sculpted ridge, curved seat.
    rim=points[:-1];ridge=V(points[-1])
    rows=[[V(p)+Y*20 for p in rim],[V(p) for p in rim],
          [V(p).lerp(ridge,.96) for p in rim]]
    m.stack(label,key,rows,edge)

def claw(m,c,n,key='gold',w=1.,hook=.32):
    axis=n.normalized()
    u=X if abs(axis.x)<.95 else Y
    u=(u-axis*u.dot(axis)).normalized()
    v=axis.cross(u)
    rows=[]
    for t,r in [(0,22),(.11,28),(.48,21),(.75,15),(.93,8),(1,2)]:
        pt=c+n*t+Y*(hook*n.length*(t**2-t))
        rows.append([pt+w*r*(u*cos(a*pi/6)+v*sin(a*pi/6)) for a in range(12)])
    m.stack('Hook | claw',key,rows,smooth=True)

def gem(m,x,y,z,r,key='ruby'):
    for a,k,w,h in [(0,'black',1.28,.26),(6,'gold',1.16,.26),(12,key,.92,.42)]:
        m.lens('Gem | '+k,k,(x,y-a,z),w*r,h*r,w*r)
    m.lens('Gem | spark','glint',(x-.26*r,y-12-r*.37,z+.28*r),.135*r,.08*r,.105*r)

def wing(m,s,x,y,z,q=1):
    # Hawk feathers. The short hook and blue rim repeat on the combined suit.
    def plate(label,k,pts,d,th=23,r=5):
        m.plate(label,k,[(x+s*q*u,z+q*v) for u,v in pts],y+d*q,th*q,r*q)
    plate('Wing | tapered chassis','navy',[(-25,-44),(98,146),(223,251),(311,146),(747,-536),
           (766,-634),(743,-650),(398,-369),(148,-378),(-36,-155)],0,84,10)
    plate('Wing | honey edge','sun',[(-27,-47),(93,146),(220,263),(331,128),(760,-530),
          (768,-657),(396,-363),(100,-328),(-65,-170)],-13,64,9)
    plate('Wing | diagonal panel','#113571',[(58,-64),(222,107),(477,-195),(371,-344),
           (298,-284),(221,-193),(122,-145)],-40,37)
    plate('Wing | pinion','white',[(469,-192),(748,-537),(755,-634),(386,-342)],-45,41)
    plate('Wing | silver facet','ice',[(478,-217),(737,-551),(731,-584),(449,-284)],-67,9,2)
    plate('Wing | leading edge','gold',[(221,245),(707,-460),(450,-126),(235,143)],-47,17)
    plate('Wing | underside','#1c468c',[(41,-56),(227,154),(456,-194),(364,-299),(68,-191)],42,16)
    plate('Wing | feather','white',[(469,-192),(748,-537),(755,-634),(386,-342)],44,22)
    for i in range(3):
        m.disc('Wing | latch','nickel',(x+s*(91+42*i)*q,y-61*q,z+q*(89*i-35)),Y,12*q,9*q)
    m.disc('Wing | bearing','black',(x,y,z),Y,91*q,199*q,7)
    m.disc('Wing | pin','gold',(x,y+100*q,z),Y,62*q,16*q,7)
    m.disc('Wing | bolt','nickel',(x,y+111*q,z),Y,32*q,13*q,4)

def tentacle(m,s,p,k,depth):
    # Tapering links, each actuated about the end of the previous segment.
    m.link('Tendril | pearl',k,p,p-depth*Z,20,16)
    m.ball('Tendril | pivot','chrome',p,(20,20,21))
    m.disc('Tendril | dot','gold',p-Y*18,Y,8,6)

