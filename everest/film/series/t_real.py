"""游戏里的珠峰有多像: the game's mountain next to photographs, from the same places."""
from lay import s,m,block,length
TITLE=('游戏里的珠峰有多像','珠峰攀登模拟器')
SUMMIT=(1114,1838)
def ridge(photo,says,first=.6,lead=.4,slide=6.,**k):
    """Red line, game, yellow line and slider, spread over the narration."""
    T=lead+sum(length(i)+.4 for i in says);return k
A=length('b07');B=length('b08');C=length('b09');D=length('b10');E=length('b11')
SEGMENTS=[
('open',block(['b01','b02'],[m('pair',photo='058',game='m058',same=1,fadein=.5)],lead=.8,tail=.5)+
 block(['b03'],[s('n_camp',at=9.2),s('bridge',at=3.8,fx=.7),s('n_step',at=8.),s('n_top',at=9.)])+
 block(['b04'],[s('title',at=1,mix=.6,cards=[('title',.3,5.6)],fx=.5)],lead=.8,tail=1.)),
('data',block(['b05'],[m('ground',map='relief',zoom=(.8,9.),path=((900,1300),(1114,1838)),dots=1,note='哥白尼 30 米高程数据，经过上色')],tail=.6)+
 block(['b06'],[m('ground',map='satellite',zoom=(1.15,1.7),path=((900,900),(1050,1700)),note='哨兵二号卫星影像，2025 年 4 月 21 日',mix=.6,share=.6),s('khumbu',at=2.,mix=.6,fx=.45,share=.4)])),
('kala',block(['b07','b08','b09'],[m('ridge',photo='058',game='m058',when=(1.2,A*.62,A+.9,A+B+1.4),mix=.5)],lead=.5,tail=1.6)),
('north',block(['b10','b11'],[m('ridge',photo='049',game='m049',when=(1.,D*.75,D+.6,D+E*.45),mix=.5)],lead=.5,tail=1.)+
 block([],[s('rongbuk',2.8,3.,mix=.5,fx=.45)],lead=0,tail=0)),
('cwm',block(['b12','b13'],[m('ridge',photo='036',game='m036',when=(1.,length('b12')*.6,length('b12')+.5,length('b12')+length('b13')*.4),mix=.5)],lead=.5,tail=1.)),
('near',block(['b14'],[m('pair',photo='106',game='bridge',at=2.3,sound='bridge')],tail=.6)+
 block(['b15'],[m('pair',photo='080',game='r_tents',sound='r_tents',mix=.3)],lead=.4,tail=1.4)+
 block(['b16'],[m('pair',photo='063',game='r_ridge',sound='r_ridge',mix=.3)],tail=.8)+
 block(['b17'],[s('camp1',at=1,mix=.5,fx=.5,share=.8),s('dawn1',at=1.,mix=.6,share=1.1)])),
('limit',block(['b18'],[s('crown',at=1.6,mix=.6,fx=.5)])+
 block(['b19'],[s('north',at=.6,mix=.6,fx=.5,share=.45),s('n_wall',at=9.8,share=.3),s('n_night',at=14,share=.35)])),
('end',block(['b20'],[s('r_tents',at=.5,mix=.6,fx=.6,share=.9),s('top1',at=1.5,mix=.6,share=1.1)])+
 block(['b21'],[s('dusk',at=0,mix=.8,cards=[('end',.7,12.),('credits',5.,12.)],fadeout=1.4,fx=.6)],lead=1.,least=12.)),
]
MUSIC=[dict(song='ascension',**{'from':52.},seg='open',until='limit',past=-.2,db=4,fi=1.5,fo=2.5),
 dict(song='clarion',**{'from':52.},seg='limit',off=-.6,until='end',past=0,db=1,fi=1.5,fo=1.6)]
CREDITS=['对比画面按照片调整了机位和阳光方向，游玩画面从准备好的存档开始录制，解说使用语音合成','照片来自维基共享资源，作者和授权标在照片下方','地形：Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018','卫星影像：含经修改的 Copernicus Sentinel 数据 2025','音乐：Ascension、Clarion by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au']
