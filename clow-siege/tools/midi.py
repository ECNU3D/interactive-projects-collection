"""Convert the local fan MIDI library into timing data for the offline player.
Python 3.10+, standard library only. Does not read or write audio recordings.
"""
from pathlib import Path
from collections import Counter, defaultdict, deque
from itertools import combinations
from bisect import bisect_right
from base64 import b64encode
import csv, json, struct, sys

source = Path.home() / 'Desktop/百变小樱魔法卡/arrangements'
root = Path(__file__).resolve().parents[1]
catalogue='B04 B01 B14 B22 B26 B27 B28 B30 B32 B41 B42 B43 B48 B16'.split()


def vlq(buf, i):
    n=0
    while True:
        byte=buf[i]
        i+=1
        n=(n<<7)|(byte&127)
        if byte<128: return n,i


def read(path):
    data=path.read_bytes()
    tag,length,fmt,ntracks,division=struct.unpack_from('>4sIHHH',data)
    assert tag==b'MThd' and fmt in (0,1) and not division&32768
    pos=length+8
    events=[]
    tags=[]
    for track in range(ntracks):
        tag,length=struct.unpack_from('>4sI',data,pos)
        assert tag==b'MTrk'
        pos+=8
        end=pos+length
        ticks=port=running=0
        while pos<end:
            delta,pos=vlq(data,pos)
            ticks+=delta
            if data[pos]&128:
                running=data[pos]
                pos+=1
            status=running
            if status in (255,240,247):
                kind=-1
                if status==255:
                    kind=data[pos]
                    pos+=1
                n,pos=vlq(data,pos)
                content=data[pos:pos+n]
                pos+=n
                if kind==47: break
                if kind==33: port=content[0]
                if kind in (1,2,3,6):
                    text=content.decode('cp932','replace').strip(' \t\r\n\x00')
                    if text: tags.append((track,kind,text))
                if kind==81:
                    events.append((ticks,-1,0,int.from_bytes(content,'big'),0))
                continue
            if not 128<=status<240: raise ValueError((path,track,pos,status))
            high=status>>4
            ch=port*16+(status&15)
            n=1 if high in (12,13) else 2
            events.append((ticks,ch,high,data[pos],data[pos+1] if n==2 else 0))
            pos+=n
        pos=end
    events.sort(key=lambda e:e[0])
    return division,events,tags


def play(path):
    division,events,tags=read(path)
    tempo=500000
    last=elapsed=0
    program,vol,pan,expr=[defaultdict(lambda v=v:v) for v in (0,100,64,127)]
    pedal=defaultdict(bool)
    ringing=defaultdict(deque)
    sustained=defaultdict(list)
    notes=[]
    tempos=[]
    swells=defaultdict(lambda:[(-1,127)])
    for tick,ch,kind,n,v in events:
        elapsed+=(tick-last)*tempo
        last=tick
        ms=round(elapsed/(division*1000))
        if kind==0:
            tempo=n
            tempos.append((tick,tempo))
        elif kind==12: program[ch]=n
        elif kind==11:
            if n==7: vol[ch]=v
            if n==10: pan[ch]=v
            if n==11:
                expr[ch]=v
                swells[ch].append((ms,v))
            if n==64:
                pedal[ch]=v>=64
                if v<64:
                    for note in sustained[ch]: note[1]=ms
                    sustained[ch].clear()
        elif kind==9 and v:
            note=[ms,None,ch,program[ch],n,v,vol[ch],expr[ch],pan[ch],tick/ division]
            ringing[ch,n].append(note)
            notes.append(note)
        elif (kind==8 or kind==9 and not v) and ringing[ch,n]:
            note=ringing[ch,n].popleft()
            if pedal[ch] and ch%16!=9: sustained[ch].append(note)
            else: note[1]=ms
    for note in notes:
        if note[1] is None: note[1]=min(ms+120,note[0]+3200)
        # Retain crescendos whose CC11 is initially zero. Sample the written
        # expression during the note's attack instead of dropping the chord.
        points=swells[note[2]]
        if len(points)>1:
            t=note[0]+min(220,(note[1]-note[0])*.4)
            target=points[bisect_right(points,(t,128))-1][1]
            note[7]=.36*note[7]+.64*target
    return notes,tags,tempos


def sequences(notes):
    # Compare transposition-independent interval phrases independently by part.
    groups=defaultdict(dict)
    for t,_,ch,patch,n,*_ in notes:
        if ch%16!=9:groups[(ch,patch)][t]=max(n,groups[(ch,patch)].get(t,0))
    out=set()
    for g in groups.values():
        p=list(g.values())
        diffs=[q-p for p,q in zip(p,p[1:])]
        for j in range(len(diffs)-10):
            token=tuple(diffs[j:j+11])
            if len(set(token))>=4: out.add(token)
    return out


def inspect(ids):
    signatures={}
    for id in ids:
        notes,tags,tempos=play(next((source/'midi').glob(id+'_*.mid')))
        ch=defaultdict(Counter)
        for t,end,port,patch,n,v,vol,expr,pan,beat in notes:
            ch[port][patch]+=1
        print(id,len(notes),notes[0][0],notes[-1][1],len(tempos),
              ' '.join(f'{n}:{p.most_common()[0][0]}×{sum(p.values())}' for n,p in ch.items()))
        print(' ',str([t for _,_,t in tags if not t.isascii() or len(t)>14])[:250])
        signatures[id]=sequences(notes)
    for a,b in combinations(signatures,2):
        x,y=signatures[a],signatures[b]
        common=len(x&y)
        if common>=4: print(a,b,common,'matches in',len(x),len(y))


def instrument(id,ch,gm,n):
    # SC-88 maps B16's second drum track to part 11; B42 uses SysEx patch
    # selection, so use the instrument names written on each track instead.
    if ch%16==9 or (id=='B16' and ch==10):
        if n in (33,35,36): return 15
        if n in (34,38,39,40): return 16
        if n in (42,44): return 17
        if n in (46,49,51,52,53,55,57,59): return 18
        if n in (54,69,70,85): return 19
        if n in (41,43,45,47,48,50,60,61,62,63,64): return 20
        if n in (80,81): return 22
        return 21
    if id=='B42':
        return {1:11,2:11,3:7,4:11,5:14,6:8,7:9,8:10,10:8,11:2,12:21,13:13}.get(ch,0)
    if (id,ch) in [('B04',0),('B16',0)]: return 12
    if id=='B48' and ch==13:return 2
    if gm<=3: return 0
    if gm<=7: return 1
    if gm<=11: return 2
    if gm<=15: return 3
    if gm<=23: return 9
    if gm<=31: return 5
    if gm<=39: return 6
    if gm<=41: return 8
    if gm<=43: return 7
    if gm<=46: return 4
    if gm==47 or gm==116: return 14
    if gm<=51: return 8
    if gm<=55: return 13
    if gm<=63: return 7 if gm==58 else 11
    if gm<=71: return 9
    if gm<=79: return 10
    if gm<=87: return 12
    if gm<=103: return 13
    return 21


def write_int(out,n):
    while n>=128:
        out.append((n&127)|128)
        n>>=7
    out.append(n)


def encode(id,notes):
    start=last=notes[0][0]
    end=last
    buf=bytearray()
    for t,off,ch,patch,n,v,vol,expr,pan,beat in notes:
        voice=instrument(id,ch,patch,n)
        # The written pedal may run for over thirty seconds. Let plucked
        # instruments decay naturally rather than holding a silent sample.
        length=max(22,min(off-t, {0:4900,1:3000,2:2100,3:950,4:2300,5:1540,14:630}.get(voice,12500)))
        amp=(v/100)**1.38*(vol/110)**1.12*(expr/127)
        if ch==0 and id in ('B04','B16','B22'): amp*=1.28
        if id=='B16' and ch in (5,6): amp*=.78
        if id=='B28' and ch==9: amp*=.51
        if id=='B26' and ch in (4,5,6):amp*=.78
        if id=='B04' and ch==11:amp*=.78
        velocity=min(255,round(amp*100))
        if not velocity: continue
        zone=max(0,min(6,round(pan/21)))
        if zone==3 and voice in (0,1,4,5,8):
            zone=2 if n<53 else 4 if n>70 else 3
        write_int(buf,t-last)
        write_int(buf,length)
        buf.extend([n,velocity,(voice<<3)|zone])
        last=t
        end=max(end,t+length)
    tail=720 if id in ('B01','B14','B22') else 340
    return [end-start+tail,b64encode(buf).decode('ascii')]


def generate():
    rows={r['编号']:r for r in csv.DictReader((source/'midi.csv').read_text(encoding='utf-8-sig').splitlines())}
    packed,titles,credits={},{},{}
    documentation=['# 离线 MIDI 试听曲目','','仅用于个人离线试听。原曲、编曲与记谱权利归各自权利人。未核实公开发行或商业授权。','',
                   '数据来自本机 arrangements/midi.csv 和对应的 B 系列 MIDI。曲名沿用资料库标注，未署名表示未查到记谱人。','',
                   '|编号|曲名|MIDI 记谱署名|原站条目|来源页|时长|备注|','|---|---|---|---|---|---|---|']
    for id in catalogue:
        row=rows[id]
        notes,_,tempos=play(source/row['MIDI文件'])
        packed[id]=encode(id,notes)
        titles[id]=row['显示曲名']
        credits[id]=row['署名线索'] or '未署名'
        seconds=round(packed[id][0]/1000)
        duration=f'{seconds//60}:{seconds%60:02d}'
        documentation.append(f"|{id}|{titles[id]}|{credits[id]}|{row['来源曲名']}|[{row['来源']}]({row['来源URL']})|{duration}|{row['说明']}|")
        print(id,duration,len(notes),len(tempos))
    documentation.extend(['','运行 `python tools/midi.py` 可从默认桌面目录重建曲谱，Python 标准库即可。传入曲号可检查各声部和移调无关的音程片段重合情况，例如 `python tools/midi.py B22 B46`。','',
        '播放器沿用 MIDI 的节拍、变速和力度，以毫秒记录起奏位置。略过开头的设备初始化静音，踏板长音按乐器自然衰减收尾。音色由浏览器实时合成，不含录音或外部音色库。专用音源的系统设置、连续弯音与控制器变化没有完整仿真。'])
    lines=['// Generated by tools/midi.py from the local MIDI collection. See tools/midi-credits.md.']
    for name,records in [('arrangements',titles),('arrangementCredits',credits),('scores',packed)]:
        lines+=['export const '+name+' = {']+[f'  {id}: '+json.dumps(value,ensure_ascii=False)+',' for id,value in records.items()]+['}']
    (root/'src/notes.js').write_text('\n'.join(lines)+'\n',encoding='utf8')
    (root/'tools/midi-credits.md').write_text('\n'.join(documentation)+'\n',encoding='utf8')


if __name__=='__main__':
    if sys.argv[1:]: inspect(sys.argv[1:])
    else: generate()
