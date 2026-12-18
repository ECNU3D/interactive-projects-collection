"""Create the 23 silent local H.264 film variants for the single Toy."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from hashlib import sha256
from tempfile import TemporaryDirectory
import subprocess


def build_films(root: Path, rate=575) -> dict[str, bytes]:
    cache = root/'.cache/toy-films'
    cache.mkdir(parents=True, exist_ok=True)
    def film(i):
        name = f'films/{i:02}.mp4'
        src = root/'season'/name
        key = sha256(src.read_bytes()).hexdigest()[:12]
        dest = cache/f'{i:02}-{rate}-{key}.mp4'
        if not dest.exists():
            with TemporaryDirectory(dir=cache) as temp:
                tmp = Path(temp)/'movie.mp4'
                subprocess.run(['ffmpeg','-v','error','-nostdin','-threads','2','-i',str(src),
                                '-an','-map_metadata','-1','-vf','fps=24,scale=768:432:flags=lanczos',
                                '-c:v','libx264','-threads','2','-pix_fmt','yuv420p','-preset','medium',
                                '-profile:v','main','-level','3.1','-g','48','-b:v',f'{rate}k',
                                '-maxrate',f'{int(rate*1.25)}k','-bufsize',f'{rate}k',
                                '-movflags','+faststart',str(tmp)],check=True)
                tmp.replace(dest)
        return name, dest.read_bytes()
    with ThreadPoolExecutor(3) as w:
        return dict(w.map(film, range(1,24)))


if __name__ == '__main__':
    out = build_films(Path(__file__).resolve().parents[1])
    print(len(out),'films,',sum(map(len,out.values())),'bytes')