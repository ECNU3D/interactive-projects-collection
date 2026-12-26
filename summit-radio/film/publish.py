"""Title, description with chapter times and credits for Bilibili -> film/bilibili/投稿信息.json"""
import sys,os,json
sys.path.insert(0,'film');sys.argv=['x','--plan'];out='film/bilibili/投稿信息.json'
sys.stdout=open(os.devnull,'w')
try:import cut
finally:sys.stdout=sys.__stdout__
ch='\n'.join('%02d:%02d %s'%(q['t']//60,q['t']%60,q['part']) for q in cut.SHOTS if q.get('part'))
desc=f'''有个人被困在暴风雪的山脊上，你看不见他，只能用一台电台和一张地图带他下山。电台那头的人由 AI 实时扮演，没有固定台词，你说什么，他就按什么回应，而且会记住。

《八千米来电》是我用 AI 编程做的网页游戏，手机和电脑都能玩，不用下载。点视频下方的 Toy 卡片就能开始。

{ch}

每天免费 2 局，关注以后每天多 1 局，给这条视频点赞、投币、收藏以后每天多 2 局。局数用完了，也可以不用 AI 继续玩。

接通以后，你的第一句话会说什么？

画面来自真实的 AI 通话录像，等待的部分有剪短，部分画面从准备好的局面开始录制。解说为 AI 语音合成，游戏里的图片由 AI 生成。人物、山和营地都是虚构的，不能当作登山或救援指南。

音乐（有剪辑）：The Long Dark / Permafrost / Descent / First Snow / Snowfall by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au'''
old=json.load(open(out,encoding='utf8')) if os.path.exists(out) else {}
new=dict(video='preview/summit-radio.mp4',covers=['film/bilibili/封面-16x9.jpg','film/bilibili/封面-4x3.jpg'],title='电台那头是 AI，你要用说话把他从暴风雪里带下山｜八千米来电',desc=desc,tags=['AI编程','自制游戏','AI游戏','网页游戏','独立游戏','登山','DeepSeek','游戏开发'],statement='含AI生成内容',status='未投稿')
json.dump(new|{k:old[k] for k in('status','account','bvid','url','submitted','toy_bound') if k in old},open(out,'w',encoding='utf8'),ensure_ascii=False,indent=1);print(len(new['title']),len(desc));print(desc)
