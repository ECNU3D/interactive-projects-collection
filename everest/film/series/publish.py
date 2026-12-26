"""Titles, descriptions with chapter times and credits for Bilibili: python film/series/publish.py -> film/series/bilibili/*.json"""
import json,os,sys,subprocess
sys.path[:0]=['film/series']
LINK='https://www.bilibili.com/toy/everest-climb/index.html'
CH={'guide':[('open','6.5 万美元，先买什么'),('buy','第一件事：花钱买装备、请向导'),('camp','第二件事：适应高度'),('day','第三件事：选冲顶的日子'),('walk','第四件事：走上去'),('down','最后一件事：下山'),('end','第一次玩的建议')],
 'real':[('open','左边是照片，右边是游戏'),('data','游戏里的山是怎么来的'),('kala','卡拉帕塔看珠峰'),('north','绒布河谷看北壁'),('cwm','西冰斗'),('near','横梯、营地和山脊'),('limit','和真实情况不一样的地方'),('end','去里面走一走')],
 'solo':[('open','单人挑战和普通模式的区别'),('base','出发之前：适应高度、看天气、挖雪坑'),('up','上升：检查身体、扎营融雪'),('top','冲顶：帐篷要不要留下'),('down','下撤：倒着下、滑倒、找帐篷'),('fail','同样的天气，全程快走'),('ways','不同走法的成功率')],
 'live':[('open','选北坡，准备装备'),('camp','北坡大本营，和队友聊天'),('wall','北坳冰壁'),('wind','大风口'),('night','半夜出发'),('step','第二台阶的梯子'),('top','峰顶'),('phone','手机上的操作'),('end','自己玩要从大本营走起')]}
MUSIC={'guide':'音乐（有剪辑）：Freedom / Legionnaire (Original) / Ascension by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au','real':'音乐（有剪辑）：Ascension / Clarion by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au','live':'音效和音乐都来自游戏本身。','solo':'音乐（有剪辑）：Freedom / Ascension / Legionnaire (Original) / Clarion by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au'}
GEO='地形数据：Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018，由欧盟和 ESA 在哥白尼计划下提供；包含经修改的 Copernicus Sentinel 数据 2025；© OpenStreetMap contributors。'
W='https://commons.wikimedia.org/wiki/File:'
PHOTOS='''照片（来自维基共享资源，画面有缩放和叠加）：
卡拉帕塔看珠峰：Vyacheslav Argenberg，CC BY 4.0
绒布河谷看珠峰：Ocrambo，公有领域
西冰斗：Moving Mountains Trust，CC BY 2.0
昆布冰瀑横梯：Catalina Quesada Castro，CC BY-SA 4.0
北坡大本营帐篷：Gail Morrison，CC BY 2.0
希拉里台阶：Debasish biswas kolkata，CC BY-SA 4.0'''
ABOUT='《珠峰攀登模拟器》是我用 AI 编程做的第一人称网页游戏。你有 6.5 万美元经费，要自己买装备、请夏尔巴向导，在大本营里适应高度、等好天气，登顶以后还要走下来。\n\n点视频下方的 Toy 卡片就能直接玩，不用下载。\n'+LINK
NOTE='游戏是虚构的远征体验，不能作为登山指南。'
T={'guide':dict(title='给你6.5万美元爬珠峰，你会先买什么？珠峰攀登模拟器一局怎么玩',cover='玩法',intro='这条视频按顺序讲一局要做哪几件事：花钱、适应高度、选日子、走上去、走下来。',note='画面由游戏本身渲染，风景镜头使用了自由机位，游玩画面从准备好的存档开始录制，部分界面有放大和减速。解说为 AI 语音合成。',ask='如果只能请一位夏尔巴向导，你会选会看天气的、力气大的、教攀冰的，还是会做饭的？'),
 'real':dict(title='左边是真实照片，右边是网页游戏，这座珠峰有多像？',cover='还原度',intro='我把游戏镜头放到真实照片的拍摄位置，一张一张对比山脊线，也说一说哪些地方和真实情况不一样。',note='对比画面按照片调整了机位和阳光方向。像素误差只统计了照片里没有被云挡住的山脊。游玩画面从准备好的存档开始录制。解说为 AI 语音合成。',ask='去过珠峰大本营或者卡拉帕塔的朋友，欢迎说说游戏里哪里像，哪里不像。'),
 'solo':dict(title='一个人爬珠峰，没有氧气瓶也没有路绳，登顶以后还能走下来吗？',cover='单人挑战',intro='有玩家希望珠峰攀登模拟器能单独出一个阿式攀登，现在做好了，叫单人挑战。你一个人从北坡出发，东西全部自己背，水要自己融雪，登顶以后还要自己走回营地。这条视频从头到尾演示一局。',note='画面取自程序完整打过的同一个登山季，从沿途的存档开始逐帧录制，不代表各种设备上的实际帧率。雪层开裂和全程快走两段是同样天气下的另外两局。成功率来自程序模拟，每种走法 400 个登山季。风景镜头使用了自由机位。解说为 AI 语音合成。',ask='冲顶的时候，你会把帐篷留在原地，还是全部背上去？',about='单人挑战的入口在游戏首页。'),
 'live':dict(title='在浏览器里爬珠峰北坡，从大本营到峰顶，4分钟实机演示',cover='实机',intro='北坡路线的实机画面：大本营、北坳冰壁、大风口、第二台阶，一直到峰顶，最后还有手机上的操作。',note='画面按固定 30 帧逐帧录制，从准备好的存档开始，不代表各种设备上的实际帧率。手机画面是在电脑上模拟的。片尾的风景镜头使用了自由机位。解说和人物对白为 AI 语音合成。',ask='北坡和南坡，你会先选哪一条？')}
def marks(f):
    r=subprocess.run([sys.executable,'-c',f"import sys;sys.argv=['cut.py','{f}'];sys.path.insert(0,'film');import cut,json;print('@'+json.dumps([[n,cut.shots[0]['t'] if 0 else sum(q['len'] for m,l in cut.SEGMENTS[:i] for q in l)] for i,(n,_) in enumerate(cut.SEGMENTS)]))"],capture_output=True,text=True,encoding='utf8');return dict(json.loads(r.stdout.split('@')[1]))
for f,x in T.items():
    if len(sys.argv)>1 and f not in sys.argv[1:]:continue
    m=marks(f);ch='\n'.join('%02d:%02d %s'%(int(m[k])//60,int(m[k])%60,t) for k,t in CH[f])
    d='\n\n'.join([x['intro'],ABOUT.replace('不用下载。','不用下载。'+x.get('about','')),ch,x['ask'],x['note']+NOTE,*([PHOTOS] if f=='real' else []),GEO,MUSIC[f]])
    # What Bilibili gave back after the upload (number, state, planned time) stays.
    out=f"film/series/bilibili/{x['cover']}-投稿信息.json";old=json.load(open(out,encoding='utf8')) if os.path.exists(out) else {}
    json.dump(dict(video=f'preview/everest-{f}.mp4',covers=[f"film/series/bilibili/{x['cover']}-16x9.jpg",f"film/series/bilibili/{x['cover']}-4x3.jpg"],title=x['title'],desc=d,tags=['AI编程','自制游戏','珠峰','登山','网页游戏','模拟器','独立游戏','游戏开发'],collection='珠峰攀登模拟器',statement='含AI生成内容',toy=LINK,status='未投稿')|{k:old[k] for k in('status','account','bvid','url','submitted','scheduled','toy_bound') if k in old},open(f"film/series/bilibili/{x['cover']}-投稿信息.json",'w',encoding='utf8'),ensure_ascii=False,indent=1)
    print(f,len(x['title']),len(d));print(ch)
