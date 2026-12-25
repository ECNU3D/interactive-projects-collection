"""Retarget the handle lift in KIN-MUS UJI (CC BY 4.0) to a partial re-grip."""
import numpy as np, scipy.io, json,hashlib
from pathlib import Path
from scipy.ndimage import gaussian_filter1d
p=Path('.cache/survey/KIN_MUS_UJI.mat')
assert hashlib.md5(p.read_bytes()).hexdigest()=='4fc49241d6a887f6f1e9dbbcfc6aef12'
a=scipy.io.loadmat(p,simplify_cells=True)['EMG_KIN_v4']
def envelope(subject):
    trials=[s for s in a if s['ADL']==5 and s['Subject']==subject]
    assert [s['Phase'] for s in trials]==[1,2,3]
    approach,carry,release=[s['Kinematic_data'] for s in trials]
    joint=np.vstack((approach,carry,release))
    # MCP + PIP for fingers, MCP + IP for thumb, order follows paper Table 3.
    curl=gaussian_filter1d(joint[:,[5,7,10,14,2]]+joint[:,[6,8,11,15,3]],1.6,axis=0)
    centre=len(approach)+len(carry)//2
    open_pose=np.percentile(curl,10,axis=0)
    closed=np.percentile(curl,90,axis=0)
    angle=np.clip((closed-curl)/np.maximum(6,closed-open_pose),0,1)
    avg=angle[:,:4].mean(axis=1)
    def transition(segment):
        y=avg[segment]
        i=np.where(y<.13)[0][0]
        j=np.where(y[:i]>.72)[0][-1]
        t=np.linspace(max(0,j-7),min(len(y)-1,i+7),33)
        return np.array([np.interp(t,np.arange(len(y)),z) for z in angle[segment].T]).T
    opening=transition(slice(None,centre-1,-1))[::-1]
    closing=transition(slice(0,centre))
    return np.vstack([opening,closing[1:]])
values=np.stack([envelope(s) for s in [1,2,3,4]])
avg=gaussian_filter1d(np.median(values,axis=0),1.25,axis=0)
# Preserve measured delays. Rescale travel to the thickness of the glove and
# close the curve at both ends to guarantee firm contact through stance.
avg-=np.linspace(avg[0],avg[-1],len(avg))
avg=np.clip(avg/avg.max(axis=0),0,1)
print(avg[::8].round(2))
Path('assets/handle.json').write_text(json.dumps(avg.round(4).tolist(),separators=(',',':')))

