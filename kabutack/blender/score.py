"""Build the offline 10 s music cue and the MP4 mix. Run with Python and FFmpeg.

With --source pass the instrumental recording that starts with 480 ms of lead-in.
Without it, reuse the included short music stem. --remux keeps the video bitstream.
"""
import argparse
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / 'review'
WORK = ROOT / 'blender' / 'work'
MUSIC = WEB / 'bgm.m4a'
FOLEY = WEB / 'foley.m4a'
MOVIE = WEB / 'motion.mp4'
MIX = WORK / 'mix.m4a'
MUSIC_GAIN = 0.80
FOLEY_GAIN = 0.58
DURATION = 10


def ffmpeg(*args):
    subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-loglevel', 'error',
                    '-y', *map(str, args)], check=True)


def cue(source):
    # The opening brass hits the launch latch. The downbeat at 9.13 s
    # meets ground contact at 9.165 s, without time stretching the recording.
    filt = (
        'aresample=48000,adelay=35:all=1,atrim=duration=10,'
        "volume='1.15-0.29*clip((t-5.15)/0.42,0,1)':eval=frame,"
        'afade=t=in:st=0:d=0.12,afade=t=out:st=9.23:d=0.67:curve=hsin'
    )
    ffmpeg('-i', source, '-vn', '-map_metadata', '-1', '-af', filt, '-ac', '2',
           '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart',
           '-metadata', 'title=清く 正しく カブタック（器乐版）· 变形片段',
           '-metadata', 'comment=https://www.bilibili.com/video/BV1Zx41127ts?p=45', MUSIC)


def kuwagiro_cue(source):
    # The drum fill resolves on the last stance. Preserve the original tempo.
    ffmpeg('-ss', '279.40', '-i', source, '-t', DURATION, '-vn', '-map_metadata', '-1',
           '-af', 'aresample=48000,volume=-1.6dB,afade=t=in:st=0:d=0.13,afade=t=out:st=9.73:d=0.27',
           '-ac', '2', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart',
           '-metadata', 'title=クワジーロ · 金龟次郎',
           '-metadata', 'comment=https://www.bilibili.com/video/BV1Zx41127ts?p=36&t=279', MUSIC)


def ganiran_cue(source):
    # The TV phrase starts near 11.16 s. Shift to 11.30 s at the original
    # rate so both steps and the two punches meet the drums.
    ffmpeg('-ss','11.30','-i',source,'-t',DURATION,'-vn','-map_metadata','-1',
           '-af','aresample=48000,volume=-1.6dB,afade=t=in:st=0:d=0.09,'
                 'afade=t=out:st=9.59:d=0.41:curve=hsin',
           '-ac','2','-c:a','aac','-b:a','256k','-movflags','+faststart',
           '-metadata','title=ビーロボの一番星!! · 蝎子莱莱',
           '-metadata','comment=https://www.bilibili.com/video/BV1Zx41127ts?p=28&t=11',MUSIC)


def spydon_cue(source):
    # Shift the TV phrase by 85 ms so the drum at 22.60 lands with both boots.
    ffmpeg('-ss','14.745','-i',source,'-t',DURATION,'-vn','-map_metadata','-1',
           '-af','aresample=48000,volume=-1.8dB,afade=t=in:st=0:d=0.08,'
                 'afade=t=out:st=9.70:d=0.30:curve=hsin',
           '-ac','2','-c:a','aac','-b:a','256k','-movflags','+faststart',
           '-metadata','title=ビーロボの一番星!! · 蜘蛛侦探',
           '-metadata','comment=https://www.bilibili.com/video/BV1Zx41127ts?p=28&t=14',MUSIC)


def cobrander_cue(source):
    # The same phrase is audible under the two leg extensions in the TV edit.
    ffmpeg('-ss','134.05','-i',source,'-t',DURATION,'-vn','-map_metadata','-1',
           '-af',"aresample=48000,volume='1.20-0.20*clip((t-8.16)/0.36,0,1)':eval=frame,"
           "afade=t=in:st=0:d=0.045,afade=t=out:st=9.53:d=0.47:curve=hsin",
           '-ac','2','-c:a','aac','-b:a','256k','-movflags','+faststart',
           '-metadata','title=悪ロボ,スーパーチェンジ · 蟑螂恶霸',
           '-metadata','comment=https://www.bilibili.com/video/BV1Zx41127ts?p=42&t=134',MUSIC)


def prepare_mix():
    # Match the two independent browser/Blender gains, with headroom for the landing.
    filt = (f"[0:a][1:a]amix=inputs=2:weights='{MUSIC_GAIN} {FOLEY_GAIN}':normalize=0,"
            'alimiter=limit=0.85:level=0:attack=4:release=70:latency=1')
    ffmpeg('-i', MUSIC, '-i', FOLEY, '-filter_complex', filt, '-t', DURATION,
           '-map_metadata', '-1', '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', MIX)


def remux():
    output = WORK / 'motion-scored.mp4'
    ffmpeg('-i', MOVIE, '-i', MIX, '-map', '0:v:0', '-map', '1:a:0',
           '-c', 'copy', '-movflags', '+faststart', '-t', DURATION, output)
    output.replace(MOVIE)


def attach(scene, web=WEB):
    """Called from the Blender builder on a new scene. Pack only the two short cues."""
    music=web/'bgm.m4a'
    foley=web/'foley.m4a'
    if not all(f.is_file() for f in (music,foley)):
        print('Audio not built yet. Run foley.py and score.py before rebuilding with audio.')
        return
    editor = scene.sequence_editor_create()
    title = None
    if (ROOT/'blender/cast'/(web.name+'.py')).exists():
        title=subprocess.check_output(['ffprobe','-v','error','-show_entries','format_tags=title',
                                       '-of','default=nw=1:nk=1',str(music)]).decode('utf8').strip()
    for channel, (name, path, gain) in enumerate([
        ('音乐 | '+title if title else '音乐 | ビーロボの一番星!!' if web.name in ('b04','b05') else '音乐 | 悪ロボ,スーパーチェンジ' if web.name=='b08' else '音乐 | クワジーロ' if web.name=='b02' else '音乐 | 清く 正しく カブタック · 器乐版', music, MUSIC_GAIN),
        ('音效 | 机械变形', foley, FOLEY_GAIN),
    ], start=1):
        strip = editor.strips.new_sound(name, str(path), channel, scene.frame_start)
        strip.volume = gain
        strip.sound.pack()
        assert strip.sound.packed_file
    scene.use_audio = True
    scene.sync_mode = 'AUDIO_SYNC'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path)
    parser.add_argument('--remux', action='store_true')
    ids=parser.add_mutually_exclusive_group()
    ids.add_argument('--b02', action='store_true')
    ids.add_argument('--b04', action='store_true')
    ids.add_argument('--b05', action='store_true')
    ids.add_argument('--b08', action='store_true')
    args = parser.parse_args()
    if args.b02 or args.b04 or args.b05 or args.b08:
        folder='b05' if args.b05 else 'b04' if args.b04 else 'b08' if args.b08 else 'b02'
        WEB=WEB/folder
        WORK=WORK/folder
        MUSIC=WEB/'bgm.m4a'
        FOLEY=WEB/'foley.m4a'
        MIX=WORK/'mix.m4a'
        MOVIE=WEB/'motion.mp4'
    WORK.mkdir(exist_ok=True,parents=True)
    if args.source:
        (spydon_cue if args.b05 else ganiran_cue if args.b04 else cobrander_cue if args.b08 else kuwagiro_cue if args.b02 else cue)(args.source)
    prepare_mix()
    if args.remux:
        remux()
