# 珠峰攀登模拟器宣传片

- 成片：`preview/everest-promo.mp4`，1920×1080，30 帧，5 分 22 秒，字幕已经压在画面上
- 单独的字幕文件：`film/everest-promo.srt`
- 解说词：`film/script.json`；每个镜头的顺序、长度和配乐：`film/timeline.py`

## 发布时必须写在简介里的音乐署名

五首曲子都来自 Scott Buckley 的官网，授权是 CC BY 4.0，可以免费使用和商用，条件是在视频简介里署名：

    音乐：
    'Titan' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au
    'Freedom' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au
    'Legionnaire (Original)' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au
    'Ascension' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au
    'Clarion' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au
    曲子经过剪辑和音量调整。

作者还要求：不能把曲子单独转卖或者上传到音乐平台，也不能登记到 YouTube Content ID 这类音频识别系统。

## 重新制作

下面的命令在 everest 目录运行，中间文件都在 `.cache/film`。

    node film/cine.mjs .cache/film/cine 镜头名          # 没有界面的风景镜头，镜头写在 film/shots.mjs
    node film/play.mjs .cache/film/play 场景名          # 带界面的游玩画面，场景写在 film/scenes.mjs
    node film/sound.mjs .cache/film/sfx 片段的json或镜头名   # 用游戏的声音引擎生成脚步、风声和操作声
    python film/cut.py                                  # 合成，加 --plan 只检查时间表

游玩场景从准备好的存档开始，这样需要的情况会马上出现，画面和规则都由游戏本身运行。

## 第二批介绍视频（2026 年 12 月 24 日）

三条都是写给第一次看到这个游戏的人，开头都会先说明这是什么游戏、怎么打开。

| 视频 | 内容 | 解说词 | 镜头顺序 |
|---|---|---|---|
| `preview/everest-guide.mp4` | 一局怎么玩 | `film/series/guide.json` | `film/series/t_guide.py` |
| `preview/everest-real.mp4` | 游戏画面和真实照片对比 | `film/series/real.json` | `film/series/t_real.py` |
| `preview/everest-live.mp4` | 北坡实机演示 | `film/series/live.json` | `film/series/t_live.py` |

封面和投稿信息在 `film/series/bilibili`，字幕是 `film/series/everest-*.srt`。发布时简介里要保留音乐、照片和地形数据的署名，投稿信息里已经写好。

### 照片对比的做法

- 照片来自 `research/photos.csv`，只用了公有领域、CC BY 和 CC BY-SA 的照片。
- `python film/horizon.py 照片编号` 先找出照片里的山脊线，再用游戏的地形反推拍摄位置、方向和焦距。被云挡住的山脊不参加计算。
- 照片宽 960 像素。山脊线的平均误差：卡拉帕塔（058）4.2 像素，绒布河谷（049）3.8 像素，西冰斗（036）6.4 像素。
- 程序需要的 `.cache/film/match/h.bin` 是从游戏里导出的地形高度。

### 重新制作

    FILM=raw node film/play.mjs .cache/film/live 场景名              # 北坡场景，保留游戏原本的走路晃动
    FILM=raw node film/play.mjs .cache/film/guide 场景名             # 玩法片的场景
    MUSIC='[0.82,0.54]' node film/sound.mjs .cache/film/series/sfx-game 片段的json   # 带游戏配乐的声音
    python film/series/narr.py                                       # 整理配音
    python film/cut.py guide                                         # 合成，也可以写 real 或 live
    python film/series/covers.py                                     # 封面
    python film/series/publish.py                                    # 投稿信息

## 单人挑战介绍视频（2026 年 12 月 26 日）

- 成片：`preview/everest-solo.mp4`，1920×1080，30 帧，4 分钟，字幕已经压在画面上。单独的字幕是 `film/series/everest-solo.srt`
- 解说词：`film/series/solo.json`；镜头顺序：`film/series/t_solo.py`；录制的场景：`film/solo-scenes.mjs`
- 画面都来自第 235 号登山季。程序先把这一局从适应玩到返回，沿途存档，再从存档开始逐帧录制。雪层开裂和全程快走两段是同样天气下的另外两局
- 发布前要先更新线上的 Toy，因为片尾会让观众在首页点单人挑战
- 简介里要保留配乐署名：Freedom、Ascension、Legionnaire (Original)、Clarion by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au，曲子经过剪辑和音量调整

重新制作：

    node film/solo-saves.mjs keep 235; node film/solo-saves.mjs keep 235 hasty; node film/solo-saves.mjs keep 235 force
    FILM=raw WIDE=1024 node film/play.mjs .cache/film/solo 场景名      # WIDE 是网页宽度，数字越小，界面的字越大
    node film/sound.mjs .cache/film/series/sfx .cache/film/solo/场景名.json
    python film/series/narr.py 配音文件夹
    python film/cut.py solo
