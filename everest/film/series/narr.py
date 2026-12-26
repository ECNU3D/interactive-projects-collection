"""Trims, levels and files the narration: .cache/film/series/voice/clone -> .cache/film/series/narr (48 kHz stereo)."""
import sys,glob,os,subprocess,wave,numpy as np
FF='C:/Users/shang/zheyu/视频克隆/tools/ffmpeg/bin/ffmpeg.exe';A=sys.argv[1]+'/' if len(sys.argv)>1 else '.cache/film/series/voice/clone/';B='.cache/film/series/narr/';os.makedirs(B,exist_ok=True)
for p in sorted(glob.glob(A+'*.wav')):
    a=np.frombuffer(subprocess.run([FF,'-v','error','-i',p,'-ac','1','-ar','48000','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy();k=480;e=np.sqrt((a[:len(a)//k*k].reshape(-1,k)**2).mean(1));on=np.where(e>max(.006,e.max()*.03))[0]
    a=a[max(0,on[0]*k-2400):on[-1]*k+k+5760];loud=e[e>e.max()*.1];a*=10**(-20/20)/np.sqrt((loud**2).mean())*1.12;a=np.tanh(a*1.05)/1.05;n=600;a[:n]*=np.linspace(0,1,n);a[-n:]*=np.linspace(1,0,n)
    q=(np.repeat(a[:,None],2,1)*32767).astype(np.int16)
    # The longest silence inside tells whether a line has a hole in it.
    m=np.sqrt((a[:len(a)//k*k].reshape(-1,k)**2).mean(1))<.004;run=best=0
    for v in m[8:-14]:run=run+1 if v else 0;best=max(best,run)
    with wave.open(B+os.path.basename(p),'wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(48000);w.writeframes(q.tobytes())
    print(os.path.basename(p)[:-4],round(len(a)/48000,2),'pause',round(best/100,2),end=' | ')
