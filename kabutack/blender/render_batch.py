"""Prepare the approved models, Cycles movies and the stereo review copies."""
from pathlib import Path
import sys,subprocess,os,argparse,shutil
here=Path(__file__).resolve().parent
root=here.parent
blender=os.environ.get('BLENDER') or shutil.which('blender') or r'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe'
def bake(code,action,params):
    log=here/'work'/f'{code}-{action}.log'
    with log.open('w',encoding='utf8') as stream:
        proc=subprocess.run([blender,'-b','--factory-startup','--python-exit-code','1',*map(str,params)],stdout=stream,stderr=subprocess.STDOUT)
    if proc.returncode:
        print(log.read_text('utf8',errors='replace')[-1200:],flush=True)
        raise RuntimeError(code+' '+action)
def encode(code,work,web):
    assert all((work/'motion'/('move_%04d.png'%i)).exists() for i in range(1,301))
    outfile=work/'complete.mp4'
    exe=['ffmpeg','-nostdin','-y','-v','error']
    subprocess.run([*exe,'-framerate','30','-start_number','1','-i',work/'motion/move_%04d.png','-i',work/'mix.m4a',
                    '-c:v','libx264','-preset','medium','-crf','15','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
                    '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-c:a','copy','-movflags','+faststart','-t','10',outfile],check=True)
    outfile.replace(web/'motion.mp4')
    subprocess.run([*exe,'-i',web/'motion.mp4','-vf','fps=2,scale=252:189,tile=5x4','-frames:v','1','-q:v','2',work/'check.jpg'],check=True)
def run(code,steps):
    work=here/'work'/code
    work.mkdir(parents=True,exist_ok=True)
    web=root/'review'/code
    project=here/('worker' if code=='work' else code)/(code+'.blend')
    for step in steps:
        print(code,step,flush=True)
        if step in ['build','motion','static']:
            bake(code,'produce',['-P',here/'build_cast.py','--',code]+(['--only',step] if step!='build' else []))
        if step=='render':
            bake(code,step,[project,'-P',here/'render_motion.py'])
        if step=='encode':encode(code,work,web)
        if step=='sound':bake(code,step,[project,'-P',here/'pack_cast.py'])
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('codes',nargs='+')
    parser.add_argument('--steps',default='build,render,encode')
    args=parser.parse_args()
    problems=[]
    for code in args.codes:
        try:run(code,args.steps.split(','))
        except Exception as err:
            print(code,err,flush=True);problems.append(code)
    if problems:sys.exit('Review '+str(problems))
