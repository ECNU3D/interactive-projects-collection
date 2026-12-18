"""AP717. Articulated parade salute extrapolated from the three-quarter portrait."""
from .b10 import assemble,act
from fleet import e,bump
CHAPTERS=[(0,'待命'),(.46,'转头'),(1.23,'举臂'),(2.24,'敬礼'),(3.48,'礼毕'),
          (5.35,'侧向引导'),(6.18,'点头'),(8.15,'收势'),(9.65,'立定')]
def build(m):assemble(m,True)
def pose(m,t):act(m,t,True)
def camera_angles(t):return -24+30*e(t,0,3.63)+329*e(t,3.8,9.85),4+8*bump(t,4,9.8)

