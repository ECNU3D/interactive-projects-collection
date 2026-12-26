"""A page of frames: python film/sheet.py out.jpg clip:time clip:time ..."""
import sys,subprocess,io
from PIL import Image,ImageDraw
FF='C:/Users/shang/zheyu/视频克隆/tools/ffmpeg/bin/ffmpeg.exe';L=sys.argv[2:];W,H=640,360;C=3
s=Image.new('RGB',(C*W,-(-len(L)//C)*H))
for i,a in enumerate(L):
    c,t=a.rsplit(':',1);f=c if c.endswith('.mp4') else f'.cache/film/{c}.mp4'
    im=Image.open(io.BytesIO(subprocess.run([FF,'-v','error','-ss',t,'-i',f,'-frames:v','1','-f','image2pipe','-c:v','png','-'],capture_output=True).stdout)).convert('RGB');im.thumbnail((W,H));s.paste(im,(i%C*W,i//C*H));ImageDraw.Draw(s).text((i%C*W+6,i//C*H+4),a,fill=(255,220,0))
s.save(sys.argv[1],quality=88)
