"""Lays shots out under the narration. A block is a few lines of speech and the shots that carry them."""
import os,wave
def length(i):
    p=f'.cache/film/series/narr/{i}.wav'
    if not os.path.exists(p):return 5.
    with wave.open(p) as w:return w.getnframes()/w.getframerate()
def s(clip,len=None,at=0.,**k):return dict(clip=clip,len=len,at=at,**k)
def m(make,len=None,**k):return dict(make=make,clip=None,len=len,at=k.pop('at',0.),**k)
def block(says,shots,lead=.35,gap=.4,tail=.45,least=0.):
    """Shots without a length share what the speech leaves over; `share` weighs them."""
    t=lead;marks=[]
    for i in says:marks.append((i,t));t+=length(i)+gap
    total=max(least,t-gap+tail);fixed=sum(q['len'] or 0 for q in shots);free=[q for q in shots if not q['len']];w=sum(q.get('share',1) for q in free)
    for q in free:q['len']=round((total-fixed)/w*q.get('share',1),3)
    if free and min(q['len'] for q in free)<1.2:print('TIGHT',says,round(total,1))
    # Each line starts inside the shot that is on screen then.
    for i,at in marks:
        u=0.
        for q in shots:
            if at<u+q['len'] or q is shots[-1]:q.setdefault('say',[]).append((i,at-u));break
            u+=q['len']
    return shots
