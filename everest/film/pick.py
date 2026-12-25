# python film/pick.py DIR OUT N COLS WIDTH [clip ...]: N evenly spaced stills per clip on one sheet.
import glob,os,re,collections,sys,shutil,subprocess
d,o,n,c,w,*only=sys.argv[1:];n=int(n);g=collections.defaultdict(list)
for p in sorted(glob.glob(d+'/*.jpg')):g[re.sub(r'-\d+\.jpg','',os.path.basename(p))].append(p)
t='.cache/film/pick';shutil.rmtree(t,ignore_errors=True);os.makedirs(t)
for k,l in g.items():
    if only and k not in only:continue
    m=min(n,len(l));[shutil.copy(l[round(i*(len(l)-1)/max(1,m-1))],t) for i in range(m)]
subprocess.run([sys.executable,'film/sheet.py',t,o,c,w])
