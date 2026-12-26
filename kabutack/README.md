# 铁甲小宝 · 和平星大作战与机器人影像档案

## 和平星大作战 · 星光杯与 52 集剧情冒险

用新版 Chrome 或 Edge 打开[单文件离线版](和平星大作战.html)。[开发版](game/index.html)与影像档案顶部的游戏入口指向同一页面。浏览器需要支持 WebGL 2，首次按键或点击后开启声音。

[直接进入 2V2 争夺赛](和平星大作战.html#match)　·　[比赛与同屏操作](#星光杯与同屏对战)　·　[晚霞街景](game/sunset.jpg)　·　[得分回放](game/replay.jpg)

### 哔哩哔哩 Toy

[在 B 站玩《铁甲小宝 · 和平星大作战》](https://www.bilibili.com/toy/mYSTwt3keo4tmm00/index.html)　·　[已绑定的原视频](https://www.bilibili.com/video/BV1FdC9z2EEa/)　·　[发布记录](release/toy/publication.json)

[游戏包](release/toy/kabutack-toy.zip)　·　[封面](release/toy/cover.jpg)　·　[图标](release/toy/icon.jpg)

在 `game` 目录运行 `npm run build:toy`，再运行 `npm run test:toy`。打包使用 Node.js 和 Python 3，测试使用 Playwright 与本机 Chrome。需要重新渲染图标时运行 `node tools/render-toy-icon.cjs`。构建会从视频投稿记录提取 BV 号，将运行所需文件放到 ZIP 根目录或 assets 子目录，生成 SHA-256 校验值，再解包到 `game/test-results/toy` 供测试使用。封面与图标单独上传。

Toy 版读取 B 站容器安全区，暂停菜单提供「回看原视频」。脚本测试在模拟的跨域容器中运行，覆盖手机横竖屏、桌面、双人触控、暂停恢复、音频解码及视频跳转。原视频页的游戏入口需在 B 站后台另行绑定。后续发版从「发布记录」找到本作并选择「更新」，保留作品地址和已有绑定。

### 变身宣传片

[85 秒成片](release/morph/Kabutack-Morph.mp4)　·　[投稿文案](release/morph/publication.json)　·　[封面](release/morph/cover-16.jpg)　·　[B 站视频](https://www.bilibili.com/video/BV1onSLzmEyB/)

画面全部从游戏里录制，脚本在 `game/tools/morph-film`。`shots.cjs` 记录每台机器人的变身进度与镜头，`record.cjs` 和 `play.cjs` 录制画面，`mix.py` 混合旁白、原创配乐与机械音效，`edit.cjs part 0` 至 `part 5` 分段渲染，`edit.cjs join` 合成。片中没有使用原剧画面和原声音乐。

### 星光杯与同屏对战

在街区按 **B** 或点右下角「2V2 争夺赛」。碰到星就能拾取，红队带星回下方红圈，蓝队带星回上方蓝圈。出拳和冲刺能撞落对手的星。看到机械爪的红圈，及时跳起或冲出去。

| 赛制 | 获胜条件 | 可试的打法 |
| --- | --- | --- |
| 经典抢星 | 先得 3 分 | 抢到星后留一次冲刺，等对方追上来再加速进圈 |
| 双人接力 | 每次夺星都要成功传接后才能进圈，先得 3 分 | 切到接应，按金色箭头找队友。传球落地或被拦截后要重新接力 |
| 限时冲分 | 60 秒比赛时间内得分多的一方获胜，平分加时，下一分决胜 | 留意中圈刻度，落后时改用紧逼，领先时多传星摆脱追抢 |

**自由赛** 可以选择轻松、标准、王牌三档对手。**星光杯** 从轻松难度的经典抢星开始，半决赛打标准接力，决赛挑战王牌限时赛。每过一轮自动存档，落败可重试本轮。首次捧杯会解锁商店街的冠军星环，可在画面设置中关闭。赛后可比较持星时间、传接、抢断与命中，点任意比分观看该次得分前最多 4.5 秒的慢动作。回放只保留到本场战报关闭。

**战术**　按 **R** 或点当前战术轮换。均衡时队友会掩护持星人，紧逼时会主动追抢，接应时会提前跑向得分区。自己持星按 **E** 传球，队友持星时按 **E** 要球。按 **Q** 直接接管队友。

**本地双人**　两人各自控制一台机体，各有一个电脑队友。同屏对战用全场镜头，双方即时变身，成绩与个人胜场和杯赛分开。手机竖放时两人面对面操作，横放时各用屏幕一侧。每人有独立摇杆与技能键，点战术名即可切换。

| 席位 | 移动 | 跳跃 | 冲刺 | 出拳 | 传星 / 要星 | 换人 | 变身 | 战术 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 红队 1P | WASD | 空格 | 左 Shift | J | E | Q | F | R |
| 蓝队 2P | 方向键 | 回车 | 右 Shift | K | L | I | O | U |
| 标准手柄 | 左摇杆或方向键 | A | B | X | Y | LB | RB | LT |

同屏接入一只标准手柄时由蓝队使用，接入两只时按识别顺序分配给红蓝两队。手柄适用于街区和争夺赛内的角色操作。菜单仍可用鼠标或触屏选择。

**画面与声音**　从街区或比赛暂停菜单打开。商店街可选晴空、晚霞。自动画质会调节分辨率与实时阴影，设备发热或卡顿时可以手动选择流畅。还可选跟随或广角镜头、关闭震屏、分别调节音乐与音效，在支持的浏览器进入全屏。争夺赛有 32 小节原创配乐，三种赛制各有开场，赛点、限时赛最后 15 秒和加时会改变节奏与配器。

![星光杯](game/cup.jpg)

[查看新版赛场](game/court.jpg)　·　[手机双人界面](game/twins.jpg)　·　[赛后统计](game/report.jpg)

### 剧情冒险

[直接开始剧情冒险](和平星大作战.html#story)，或在商店街点「剧情冒险」或按 **T**。主线有四章，每章 13 集。每集都有故事引子、独立小游戏和结局。用鼠标或触屏操作，按 **H** 看提示、**R** 重玩本集、**Esc** 暂停。进入下一集前自动保存通关和最佳用时，未完成的挑战会从本集开头重来。

**剧情里的角色操作**　每集都使用实时 3D 机器人。40 集由角色在场内接球、挥杆、跨栏或执行其他任务，12 集在题板旁显示会配合操作的搭档。场景、题板和一部分道具沿用二维绘制。变身或还原会保留当前回合和操作规则。

- 点底部闪电按钮或按 **F**。12 台机体能改变形态，其余 8 台会展示换装或招牌动作。接力、传球和换手摔跤会跟随当前上场的角色。
- 近景播放时挑战计时暂停。水平拖动可转动视角，点「跳过」或按 **空格**、**Esc**、**F** 可直接回到挑战。
- 在选集页打开「图鉴」，点任一机器人即可单独查看动作。图鉴中的演示不改变关卡形态或计入变身成就。

| 章节 | 集数 | 挑战举例 |
| --- | --- | --- |
| 时钟里的约定 | 01–13 | 时钟接力、咖喱烹饪、吉他记忆、投篮、接龙 |
| 夏日新伙伴 | 14–26 | 对称星图、石门谜语、百人阵、沙滩排球、钓鱼 |
| 巨人的挑战 | 27–39 | 穿越风场、翻滚骰子、双人摔跤、巨人配重、洋馆调查 |
| 最后的愿望 | 40–52 | 果岭推杆、灭火、风筝赛、冰舞路线、雪地橄榄球 |

第 51 集结束时集齐 13 颗剧情和平星，第 52 集完成最后的雪地达阵。自由探索和天台的奖励单独计算。选集页可以预览之后的任务，通关后可以回到任意一集重玩。

[观看 15 秒无声实机录屏](game/story-3d.mp4)，片段来自第 1、24、35、46 和 52 集。

![剧情选集](game/campaign.jpg)

### 成就与隐藏胶片

点奖杯或按 **C** 打开「我的收藏」。20 项成就覆盖主线、伙伴行动、街区探索、争夺赛、天台解谜和收集。旧存档中可核实的通关、碎片、胜场和步数会自动计入。旧版没有记录的换人、变身、传球和无提示挑战，需要在新版中达成。

在街区走近蓝色胶片盒，或在剧情小游戏中点一下胶片盒，就能立刻收藏。商店街藏了 5 盒，每章另有 2 盒。收藏册先给线索，想补找时可以查看集数，跳回已经解锁的剧集。每一盒对应一张纪念照，收齐全部 13 盒可查看 20 台机器人的合照。

### 街区与自由比赛

- **星光商店街**　从街口出发，碰到第一枚碎片后继续前进。十字路口的西边有弹跳垫，东边有木箱。靠近木箱按 E 或点击提示，普通卡布达会切换成金龟次郎并击碎木箱。金龟次郎和超级形态也可以直接出拳破箱，碎片会自动收取。红色邮筒提供线索，售货机可补充能量。
- **进度**　首次在自由赛或星光杯获胜取得商店街和平星。碎片可选收集，找齐三枚获得「商店街寻星王」称号。碎片、累计胜场和静音设置保存在当前浏览器本地，移动离线文件或切换版本后存档可能分开。主线进度和收藏也保存在同一份本地存档。

| 按键 | 操作 |
| --- | --- |
| WASD 或方向键 | 移动 |
| 鼠标拖动 | 旋转商店街视角 |
| 空格 / Shift | 跳跃 / 冲刺 |
| Q / F | 换人 / 超级变身，按 F 或空格可跳过演出 |
| 鼠标左键或 J | 出拳 |
| E | 街区互动，比赛时传星或要星 |
| B / R | 进入 2V2 争夺赛 / 比赛中切换战术 |
| P | 从商店街进入星光解谜 |
| T / C | 从街口进入剧情冒险 / 打开成就和胶片册 |
| Esc / M | 暂停 / 静音 |

触屏使用左下角摇杆和右下角技能键，点击左上角头像换人。商店街播放 10 秒变身，单人比赛使用约 1.4 秒的短演出，超级形态持续 20 秒。

### 从头开始

在商店街或争夺赛中按 **Esc** 或点击暂停按钮，在解谜中点击左上角的 **？**，在剧情冒险中点右上角菜单。选择「重置整个游戏」后，可以核对进度并选择「取消」或「确认重置」。

确认后，卡布达以普通形态、满能量回到商店街街口，木箱和碎片恢复。重置会清空当前存档的和平星、胜场、杯赛进度、冠军星环、关卡进度、最佳纪录、成就与胶片，保留画面和声音设置。此操作无法撤销。只想重玩一道谜题时，使用棋盘下方的「重置本关」。

### 星光解谜 · 天台和平星

[直接进入星光解谜](和平星大作战.html#puzzle)。在商店街也可以按 **P**、点左上角「星光解谜」，或走到街口右侧的紫色观测站按 **E**。

1. **天台初光**　点击蓝色反光镜让它转动 90°，把光引到星灯上。
2. **两路星光**　紫色分光镜能让光同时直行和转弯。调好两条光路，让两盏星灯同时亮起。
3. **三星共鸣**　光束交叉时互不干扰。石块会挡光，星灯会吸收光。让三盏星灯同时亮起，获得天台和平星。

直接点镜子，或用方向键、WASD 选镜，按空格或 E 旋转。按 **H** 提示下一步、**Z** 撤销、**R** 重置本关、**Esc** 返回。浏览器会保存各关进度和最佳步数，点顶部关卡编号可以重玩已解锁的关卡。

![两路星光](game/puzzle.jpg)

### 超级形态和命中反馈

变身后无需额外按键，跑速提升 50%，冲刺速度提升 30%。对普通形态的拳击击退距离约为普通拳的两倍。超级护甲每 4 秒抵挡一次普通拳或冲撞，抵挡时不会掉星。左上角显示护甲状态。护甲冷却期间再挨普通攻击，仍会掉星，但击退和硬直都较小。超级攻击可以直接穿透护甲。己方以超级形态领先时，对手会提早变身。

玩家参与的普通拳命中停顿 75 毫秒，超级拳 112 毫秒，超级冲撞 125 毫秒。挥空和电脑角色之间的交手不会让画面停顿。打开系统的减少动态效果选项可关闭命中震屏和镜头推进。

![商店街试玩](game/preview.jpg)

[查看 2V2 赛场](game/court.jpg) · [查看卡布达超级形态](game/super.jpg)

### 重新构建游戏

在 `kabutack/game` 下使用 Node.js 22 或以上版本。运行 `npm install` 安装构建依赖，`npm run build` 生成开发页面脚本及单文件版。构建时从既有模型审核目录复制两位主角的变身音轨。若更新了任一角色的 `change.glb`，先运行 `npm run pack-actors` 重新压缩角色模型和骨骼动画。运行 `npm test` 检查抢星、传星、变身、机械爪、胜负、换人、击退、护甲和顿帧，并遍历三关共 2,120 种镜面组合，验证光路和最短解提示。

游戏场景和输入在 `game/src/main.js`，探索与比赛规则分别在 `explore.js` 和 `match.js`。杯赛与战绩由 `league.js` 管理，`highlights.js` 保存得分片段，`devices.js` 处理画质、手柄与触控。天台解谜的交互、光路算法、棋盘和背景分别在 `puzzle.js`、`optics.js`、`lightboard.js` 和 `rooftop.js`。

剧情脚本和小游戏在 `game/src/season/`。选集、挑战、图鉴与结局共用街区的 WebGL 渲染器。游戏包包含 20 套 Blender 模型的简化网格、骨架和每套 301 帧的动作采样。`stage.js` 负责角色位置与镜头，`director.js` 处理变身和动作切换，`equipment.js` 将球具和钓竿接到腕部。`game/src/performance.js` 定义骨骼对应关系和互动姿势。

`npm run render-cast` 只用于更新收藏册的纪念照片，修改模型后可按需重新生成照片，再运行 `npm run build`。生成纪念照和浏览器测试需要安装 Chrome。

- `npm test` 还会以两种帧率模拟 52 关，检查每集动作事件，并测试成就和存档。
- `npm run test:competition` 在独立浏览器内存中构建测试版，设置得分机会和计时，验证杯赛续玩、加时、双人操作、四指触控、回放与重置。
- `npm run test:audio` 检查实际音频输出、分轨、静音、暂停和恢复。
- `npm run test:rigs` 用临时存档检查 20 台机体、52 集实时画面、变身计时、还原和横竖屏布局。
- `npm run test:ui` 用独立 Chrome 测试存档迁移、解锁、刷新续玩和全局重置。
- `npm run test:campaign` 从空白存档走完商店街五处胶片和 52 集，逐一验证剧情胶片和结局。加 `-- phone` 使用触屏模拟。

本作按电视版顺序改编，每集选取一个剧情事件或比赛重新设计互动。四章划分、游戏标题、规则、台词和纪念照为本作设计。分集事件参考 [Plex 分集简介](https://watch.plex.tv/zh/show/b-robo-kabutack/season/1)，比赛与星座顺序交叉参考[日文放送资料表](https://ja.wikipedia.org/wiki/ビーロボカブタック)。首尾集另核对了日本放送图书馆的[第一集](https://www.bpcj.or.jp/program/detail/216181/)和[最终集](https://www.bpcj.or.jp/program/detail/216182/)。

## 五台机器人变身精修

[同步对比上一版和精修版](review/all/compare.html) · [50 秒精修合集](review/all/refined.mp4)

对比页可以按动作名定位，支持半速、四分之一速以及左右方向键逐帧查看。左侧保留上次渲染，右侧是新版，窄屏幕上下排列。精修版仍按 10 秒展示每台机体的连续动作，只播放新版的音乐与机械音效。早期成片保存在 review/all/prior。

| 机体 | 新版核对重点 | B 站片段 |
|---|---|---|
| 丸子龙 | 眼帘压低、卷腿入轮、背甲掀起、双盾上举 | [全员变身合集 3:54](https://www.bilibili.com/video/BV1FZdWYmErp/?t=234) |
| 呱呱蛙 | 空翻、双腿横展、脚蹼翻腕、划水 | [全员变身合集 4:08](https://www.bilibili.com/video/BV1FZdWYmErp/?t=248) |
| 鲨鱼辣椒 | 分腿翻转、臂甲外翻、鲨首沿后颈收起、落地举拳 | [全员变身合集 4:23](https://www.bilibili.com/video/BV1FZdWYmErp/?t=263) |
| 卡布达巨人 | 单侧履带支撑翻转、双臂展开、卡布达入舱 | [全员变身合集 5:20](https://www.bilibili.com/video/BV1FZdWYmErp/?t=320) |
| 鲨鱼巨人 | 鲨首与双鳍分开后回旋，分别在左臂和右拳归位 | [首次亮相 3:19](https://www.bilibili.com/video/BV1A24y1s7DJ/?t=199) |

外形以本地照片为基础，原剧剪辑用来核对动作顺序。镜头切换之间的运动按落点补全，部分内部件采用缩放收纳。各项差异可在逐项审核中查看。

## 全部模型与逐帧审核

[打开模型总览](review/all/index.html) · [查看逐项审核](review/all/audit.html) · [播放本批 15 项合集](review/all/collection.mp4) · [重建与验证](blender/cast/README.md)

本批补齐飞翔机器人、丸子龙、呱呱蛙、鲨鱼辣椒、田德莉娜、蜻蜓队长、卡布达巨人、鲨鱼巨人、车轮滚滚、女警机器人、场地蜻蜓、工程机器人、地龙、Sky High 和 Sea Gaia。总览默认列出本批，选择「全部」可查看档案中的 20 项。游戏角色选择仍按游戏本身的名单。

每项提供 Blender 骨架工程、静态对照工程、离线 GLB 和 10 秒双声道视频。飞翔机器人、丸子龙各有第三种形态。单一形态的条目演示动作，蜻蜓队长演示记分及换装。配乐按动作重新选段。照片未展示的关节和动作通过轮廓推定，具体差异列在逐项审核页。

审核页的「逐帧看」支持左右方向键，按住 Shift 可跳过半秒。每项另有完整的 300 帧连图。总览的「进入 3D 审核」可转动模型，核对原图并切换渲染与骨架。

## 蜘蛛侦探双形态与变形演示

打开[蜘蛛侦探审核页](review/b05/index.html)，点「播放变形」。选择「双形态」可同步旋转两套造型，选择「普通形态」或「超级形态」可打开「原图对照」。[直接看收势](review/b05/index.html#final)时，可从背面检查蛛足和藏在腰后的红脸。

- [双形态同框](review/b05/stills/pair.png)与 [Blender 静态工程](blender/b05/spydon_pair.blend)保留两种形态的高度差。每种形态有七个渲染角度。
- [Blender 动画工程](blender/b05/spydon.blend)用 86 根骨骼驱动 522 个零件，时间轴为第 1 至 301 帧，30 fps。空格键播放，选中骨架按 Ctrl+Tab 可调整姿势。[变身视频](review/b05/motion.mp4)使用前 300 帧，时长 10 秒。
- [普通形态](review/b05/models/normal.glb)、[超级形态](review/b05/models/super.glb)和[变形动画](review/b05/models/change.glb)可单独导入支持 GLB 的工具。目前提供高精度审核模型，游戏试玩阵容保持原样。

### 蜘蛛侦探的变形步骤

| 时间 | 建议机位 | 观察重点 |
|---|---|---|
| 0 至 2.47 秒 | 正面 | 双钳举起，起跳后身体在空中倒转 180° |
| 2.47 至 4.12 秒 | 斜前、侧面 | 双钳合成靴底，原先的银色小腿甲分开，黑色手套伸出 |
| 4.02 至 5.36 秒 | 斜后 | 红脸在腰部转向背面，红银腰徽转到正面，卷轴收放蛛丝 |
| 5.38 至 6.58 秒 | 正面 | 条纹甲沿左右转轴打开，金色头盔升起，红色眼片就位 |
| 6.58 至 10 秒 | 主视角 | 双臂抬起，两脚着地，张掌亮相后收拳 |

[上传的 21 张参考图](archive/B05_蜘蛛侦探/)中，bg-5、sn-4、q-34 和 bf-1 用于核对头身比例与表情。s-4、s-6 和 e30 系列提供背面蛛架、卷轴、护臂和腰徽细节。缺少纯侧面时，审核页标出所用照片的实际方向。按 ss-4 分步图与项目已有的[变身片段约 3 分钟处](https://www.bilibili.com/video/BV1bx411h796/?t=180)编排连续动作，内部转轴、伸缩距离和镜头切换间的过渡按外形推定。

配乐取自项目已有的[《ビーロボの一番星!!》](https://www.bilibili.com/video/BV1Zx41127ts?p=28&t=14)，截取 14.745 至 24.745 秒，保留原速。按落地鼓点调整了起点。[机械音效](blender/b05/foley05.py)按动作合成。两条音轨已打包进动画工程，网页可分别开关。

### 本地重建蜘蛛侦探

在本目录运行。使用 Blender 5.2、Python、NumPy、SciPy 和 FFmpeg，默认复用现有配乐。重新截取时可给 `python blender/score.py --b05` 追加 `--source 音源文件`。如有手动修改过的同名工程，请先另存。

```powershell
$blender="C:\Program Files\Blender Foundation\Blender 5.2\blender.exe"
& $blender --background --factory-startup --python-exit-code 1 --python blender/build_kabutack.py -- --b05 --angles front,quarter,right,back,rear,left,hero
python blender/b05/foley05.py
python blender/score.py --b05
& $blender --background --factory-startup --python-exit-code 1 --python blender/build_motion.py -- --b05
python blender/tests/check_b05_clip.py
& $blender --background --factory-startup blender/b05/spydon.blend --python-exit-code 1 --python blender/render_motion.py
ffmpeg -y -v error -framerate 30 -start_number 1 -i blender/work/b05/motion/move_%04d.png -i blender/work/b05/mix.m4a -c:v libx264 -preset medium -crf 15 -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -color_primaries bt709 -colorspace bt709 -color_trc bt709 -c:a copy -movflags +faststart -t 10 -metadata title="蜘蛛侦探 · 超级变换形态" review/b05/motion.mp4
```

## 蝎子莱莱双形态与变形演示

打开[蝎子莱莱审核页](review/b04/index.html)，选择「播放变形」。拖动旋转，滚轮缩放。选择「普通形态」或「超级形态」后可用「原图对照」检查轮廓，也可以[直接看收势](review/b04/index.html#final)。

- [双形态同框](review/b04/stills/pair.png) 支持在 [Blender 静态工程](blender/b04/ganiran_pair.blend) 中调整。两种造型各有七个渲染角度，工作高度约为 1.66 米和 2.13 米。
- [Blender 动画工程](blender/b04/ganiran.blend) 由 88 根骨骼驱动 543 个零件。共 10 秒，30 fps，时间轴第 1 至 301 帧包含起止姿势。[视频](review/b04/motion.mp4) 包含前 300 帧。
- 可独立使用[普通形态 GLB](review/b04/models/normal.glb)、[超级形态 GLB](review/b04/models/super.glb) 和[带骨骼动画的 GLB](review/b04/models/change.glb)。当前网格面向模型审核，多角色游戏场景还需制作低面数版本。

### 动作与参考

| 时间 | 推荐角度 | 观察重点 |
|---|---|---|
| 0 至 1.32 秒 | 正面 | 双钳蓄力上举，尾节随身体摆动 |
| 1.32 至 2.85 秒 | 正面、斜前 | 黑瞳上卷，眼帘合拢成金色胸甲，银色顶甲随头盔抬起，露出红色面罩 |
| 2.35 至 4.75 秒 | 斜前 | 两瓣红钳绕同一根轴打开，黑色手套向前滑出，肩甲回落 |
| 4.75 至 6.75 秒 | 侧面、斜后 | 右腿先伸、左腿跟进，支撑脚交替着地，尾巴随身体升高调整曲率 |
| 6.75 至 10 秒 | 主视角 | 角色左拳先出、右拳跟进，最后回到对称站姿 |

[上传的 27 张参考图](archive/B04_蝎子莱莱/)中，bg-4、sn-3、bf-0 和 q-23 用来核对头身比例，ss-3 显示眼片和头盔的变化。背甲折线、红钳内壁、腿甲和分节尾参考 b-12 至 b-14、e30 系列与侧背实拍。缺少纯侧视图的角度会显示相近机位并标出实际视角。

参考项目已有的[国配合集约 2 分 56 秒处](https://www.bilibili.com/video/BV1bx411h796/?t=176)，把剪辑中的动作展开成 10 秒连续演示。隐藏转轴、肩甲行程和交替迈步根据外观推定，局部伸缩用于衔接两种造型。配乐采用[原声合集第 28 分 P《ビーロボの一番星!!》](https://www.bilibili.com/video/BV1Zx41127ts?p=28&t=11) 中 11.30 至 21.30 秒的原速片段。[机械音效](blender/b04/foley04.py) 按动作合成。两条音轨已打包进动画工程，网页可单独开关。

### 本地重建蝎子莱莱

在本目录运行以下命令。依赖 Blender 5.2、Python、NumPy、SciPy 和 FFmpeg。默认使用现有配乐，重新剪辑可给 `python blender/score.py --b04` 追加 `--source 音源文件`。如有手动修改过的同名工程，先另存。

```powershell
$blender="C:\Program Files\Blender Foundation\Blender 5.2\blender.exe"
& $blender --background --factory-startup --python-exit-code 1 --python blender/build_kabutack.py -- --b04 --angles front,quarter,right,back,rear,left,hero
python blender/b04/foley04.py
python blender/score.py --b04
& $blender --background --factory-startup --python-exit-code 1 --python blender/build_motion.py -- --b04
python blender/tests/check_b04_clip.py
& $blender --background --factory-startup blender/b04/ganiran.blend --python-exit-code 1 --python blender/render_motion.py
ffmpeg -y -v error -framerate 30 -start_number 1 -i blender/work/b04/motion/move_%04d.png -i blender/work/b04/mix.m4a -c:v libx264 -preset medium -crf 15 -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -color_primaries bt709 -colorspace bt709 -color_trc bt709 -c:a copy -movflags +faststart -t 10 -metadata title="蝎子莱莱 · 超级变换形态" review/b04/motion.mp4
```

## 蟑螂恶霸双形态与变形演示

双击 [蟑螂恶霸审核页](review/b08/index.html)，点击「播放变形」。用左上角的角色菜单切换卡布达、金龟次郎、蝎子莱莱、蜘蛛侦探和蟑螂恶霸。每个角色的审核意见分别保存在本机浏览器中。预览可切换主视角、固定机位或手动旋转，支持倒放、逐帧、慢放和显示骨架。切换到静态模式可打开「原图对照」。

- [10 秒变形视频](review/b08/motion.mp4) 和 [直接检查收势](review/b08/index.html#final)
- [超级形态调整前后](review/b08/stills/super-comparison.jpg) 用同一正面机位对比胸甲、肩臂和腿甲的宽度。两只黑瞳随胸甲移动，普通形态保持原样。
- [动画工程](blender/b08/cobrander.blend) 和 [动画 GLB](review/b08/models/change.glb) 共用 95 根骨骼，驱动 618 个硬质零件。工程时间轴为 1 至 301 帧，30 fps。第 301 帧为动作终点，视频包含前 300 帧。按空格播放，选中骨架按 Ctrl+Tab 可调整姿势。手指和机关骨可在骨架数据属性中展开。
- [双形态同框工程](blender/b08/cobrander_pair.blend)、[同框渲染](review/b08/stills/pair.png)、[普通形态 GLB](review/b08/models/normal.glb)、[超级形态 GLB](review/b08/models/super.glb)
- 两个静态模型的工作高度约为 1.66 米和 2.14 米，用于对齐照片比例。网页审核使用高精度模型，多角色游戏需要另做轻量版本。

### 主要动作

| 时间 | 建议机位 | 观察位置 |
|---|---|---|
| 0 至 1.18 秒 | 斜前或右侧 | 两手从蛇口旁移开，下颚转动，尾节摆动 |
| 1.18 至 2.69 秒 | 斜后 | 背甲沿左右铰链打开，尾巴逐节收进后腰，肩轴滑出 |
| 2.32 至 3.58 秒 | 正面 | 原蛇头留在胸前，黑色瞳孔和高光保持可见，新头盔从顶部升起 |
| 4.30 至 5.65 秒 | 主视角 | 右腿先抬起，伸缩环展开，蓝色胫甲下移，五片腹甲随腿掀起 |
| 5.65 至 7.24 秒 | 主视角 | 支撑脚换边，身体升高，左腿展开并落地 |
| 7.75 至 10 秒 | 正面 | 亮相时左掌张开、右手握拳，9.65 秒后双臂回到镜像站姿 |

### 参考与声音

[上传的 37 张图](archive/B08_蟑螂恶霸/) 中，bg-8、sn-8、bf-2 和 ss-8 用于核对皮套外形与动作。背甲的弧面、环纹、铰链和尾节参考 c-10、c-11、c-23、c-24、c-25 等侧背照。普通形态保留长尾，超级形态按空手造型展示。内部收纳方式、藏在背甲内的肩轴，以及从剪辑镜头过渡为连续动作的时序均为建模推定。尾节、腹甲等使用滑动和局部缩放，未验证实体机构的可制造性。

[国配变身合集约 3 分 16 秒处](https://www.bilibili.com/video/BV1bx411h796/?t=196) 展示了升头和左右小腿依次伸展。用片段的声谱对照 [B 站原声合集第 42 分 P《悪ロボ,スーパーチェンジ》](https://www.bilibili.com/video/BV1Zx41127ts?p=42&t=134)，相同乐句位于 134.37 秒附近。本地预演使用 134.05 至 144.05 秒的原速选段。[机械音效](blender/b08/foley08.py) 按新版动作重新合成。网页可分别开关音乐和音效，两轨已打包到动画工程，视频使用相同音量比例混音。

### 本地重建蟑螂恶霸

在本目录用 Blender 5.2、Python、NumPy、SciPy 和 FFmpeg 运行。脚本会覆盖本角色的同名文件，若做了手动编辑请先另存。默认复用本地 10 秒的音乐文件。若要从原始分 P 重新剪辑，在 `python blender/score.py --b08` 后加入 `--source 音源文件`。

```powershell
$blender="C:\Program Files\Blender Foundation\Blender 5.2\blender.exe"
& $blender --background --factory-startup --python-exit-code 1 --python blender/build_kabutack.py -- --b08 --angles front,quarter,right,back,rear,left,hero
python blender/b08/foley08.py
python blender/score.py --b08
& $blender --background --factory-startup --python-exit-code 1 --python blender/build_motion.py -- --b08
python blender/tests/check_b08_arms.py
python blender/tests/check_b08_clip.py
& $blender --background --factory-startup blender/b08/cobrander.blend --python-exit-code 1 --python blender/render_motion.py
ffmpeg -y -v error -framerate 30 -start_number 1 -i blender/work/b08/motion/move_%04d.png -i blender/work/b08/mix.m4a -c:v libx264 -preset medium -crf 15 -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -color_primaries bt709 -colorspace bt709 -color_trc bt709 -c:a copy -movflags +faststart -t 10 -metadata title="蟑螂恶霸 · 超级变换形态" review/b08/motion.mp4
```

## 金龟次郎双形态与变形演示

双击 [金龟次郎审核页](review/b02/index.html)，点击「播放变形」。选择左上角的角色名称可切换卡布达和金龟次郎。两个角色分别保存审核意见。静态模式支持「双形态」联动旋转和「原图对照」。动画页面可以拖动时间轴、倒放、检查骨架和按帧移动。音乐与音效可分别静音，倒放时两条音轨都暂停。

- [带配乐的 10 秒视频](review/b02/motion.mp4) 和 [查看收势](review/b02/index.html#final)
- [动画工程](blender/b02/kuwagiro.blend) 含 587 个刚性零件、93 根骨骼和两条打包音轨。时间轴第 1 至 301 帧，30 fps，最后一帧是终点。按空格播放，选中骨架后用 Ctrl+Tab 进入姿态模式。可在骨架数据属性里打开手指和机关骨集合。
- [双形态静态工程](blender/b02/kuwagiro_pair.blend) 与 [同框渲染图](review/b02/stills/pair.png)
- 可独立使用的 GLB 文件包括 [变形动画](review/b02/models/change.glb)、[普通形态](review/b02/models/normal.glb) 和 [超级形态](review/b02/models/super.glb)。动画使用单骨权重，便于检查硬质零件。用于多人同屏游戏前还需评估移动设备的渲染开销。

### 动作检查

| 时间 | 观察位置 |
|---|---|
| 1.13 至 1.37 秒 | 双肩前送，两拳在眼前合拢。手指握紧后两侧护腕与脸框留有间距 |
| 2.10 至 3.35 秒 | 腿部伸展，银色大腿甲下滑盖住弹簧，脚掌随落地收拢 |
| 4.25 至 5.64 秒 | 双角后移，两扇顶盖外翻，胸徽向前滑出再向下合拢，原脸框成为胸甲 |
| 5.68 至 6.52 秒 | 头盔升起，双角伸展，红眼亮起 |
| 8.50 至 10.00 秒 | 单拳高举亮相，随后双臂回落。9.65 秒起可从正面核对双手方向 |

### 参考与配乐

以 [B02 文件夹](archive/B02_金龟次郎/) 中的 23 张图为主要依据。普通形态以 bg-1、超级形态以 br-7 为正面参考。两种形态的背面根据 e27-7 和 e27-23 斜后照推定。工作高度约为 1.65 米和 2.05 米，仅用于对齐比例。动画参考 [B 站国配变身合集约 2 分 12 秒处](https://www.bilibili.com/video/BV1bx411h796/?t=132)，用连续镜头串联原片的切镜动作。内部机构包含推测的转轴、滑轨和局部缩放，未做实物可制造性验证。

配乐取自 [B 站原声合集第 36 分 P《クワジーロ》](https://www.bilibili.com/video/BV1Zx41127ts?p=36&t=279)，使用 279.4 至 289.4 秒的角色曲片段。尚未确认这段录音与国配变身镜头完全一致。[机械音效脚本](blender/b02/foley02.py) 针对合拳、腿甲、翻盖、胸徽和头盔动作合成立体声拟音。

### 本地重建金龟次郎

在本目录用 Blender 5.2、Python、NumPy、SciPy 和 FFmpeg 运行以下命令。会覆盖金龟次郎的同名输出，手动修改过的工程请先另存。默认复用本地短配乐。如需从完整分 P 重新剪辑，可以在 `python blender/score.py --b02` 后加 `--source 音源文件`。

```powershell
$blender="C:\Program Files\Blender Foundation\Blender 5.2\blender.exe"
& $blender --background --factory-startup --python-exit-code 1 --python blender/build_kabutack.py -- --b02 --angles front,quarter,right,back,rear,left,hero
python blender/b02/foley02.py
python blender/score.py --b02
& $blender --background --factory-startup --python-exit-code 1 --python blender/build_motion.py -- --b02
python blender/tests/check_hand_symmetry.py review/b02/models/change.glb
& $blender --background --factory-startup blender/b02/kuwagiro.blend --python-exit-code 1 --python blender/render_motion.py
ffmpeg -y -v error -framerate 30 -start_number 1 -i blender/work/b02/motion/move_%04d.png -i blender/work/b02/mix.m4a -c:v libx264 -preset medium -crf 15 -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -color_primaries bt709 -colorspace bt709 -color_trc bt709 -c:a copy -movflags +faststart -t 10 -metadata title="金龟次郎 · 超级变换形态" review/b02/motion.mp4
```

## 卡布达双形态与变形演示

双击 [网页审核](review/index.html)，打开后点击“播放变形”。可直接[查看动画收尾](review/index.html#final)。网页主视角和视频在举拳前转到正前方，保持至末帧。所有模型、视频和音效都在本地。浏览器支持 WebGL 2 时，可旋转、缩放和平移三维模型，或开启骨架检查转轴。无法实时渲染时可观看 [10 秒 Blender 视频](review/motion.mp4)。

- [双形态肩臂修改前后对比](review/stills/arms-comparison.jpg) 可查看站姿差异。普通形态的肘腕向外舒展，超级形态的上臂与圆肩甲共用转轴。可在 4.80 秒附近逐帧检查肩轴交接，在 7.55 秒查看举拳。
- 「音乐」和「音效」可独立开关，默认同时开启。切换到静态形态或暂停时，两条音轨都会停下。视频自带混音，Blender 工程把两条短音轨分别打包到了视频序列编辑器中。
- 播放中可暂停、倒放、调速。点击时间轴后按左右方向键逐帧移动，或点两侧的单帧按钮。倒放时静音。打开“审核意见”可插入当前秒数、动作和视角，记录保存在本机浏览器，也可导出文本。
- 切换到“双形态”可用链条按钮控制视角联动。普通和超级形态均可打开“原图对照”，正面可切换皮套照和玩具照。机位支持左右方向键切换，按 0 复位。
- [动画 Blender 工程](blender/kabutack.blend) 包含 640 个刚性网格对象和 150 根骨骼，涵盖关节、指骨与控制收纳的辅助骨。时间轴第 1 至 301 帧，30 fps。播放时长 10 秒，末帧是终点。选中骨架后用 Ctrl+Tab 进入姿态模式。若骨架不可见可用 Shift+Alt+Z 检查视图叠加开关，手指和机关骨集合可在骨架数据属性中打开。
- [带动画的 GLB](review/models/change.glb) 使用单骨权重，每个顶点随对应硬质零件运动。另有 [同框静态工程](blender/kabutack_pair.blend)、[同框图](review/stills/pair.png)、[普通静态 GLB](review/models/normal.glb) 与 [超级静态 GLB](review/models/super.glb)。双栏各自适配视窗高度，工作高度约为 1.52 米和 2.10 米，仅用于比较。
- 本次更新以造型和动作审核为目标。网页和视频使用相同的骨骼动作，灯光、投影和镜头略有不同。动作文件保留两套造型的高精度网格，游戏集成时仍需按设备性能简化。

### 参考与取舍

[B01 照片](archive/B01_卡布达/) 的 bg-0 和 br-4 用于核对正面比例，k、r 系列玩具照片用于推定侧背结构。普通形态采用左右镜像的微握姿势，超级形态采用[左右镜像的握拳姿势](review/stills/fist-comparison.jpg)。两侧的手掌和指骨取自同一套局部坐标。省略玩具专用握持孔和外露螺丝孔。

[B 站国配变身合集](https://www.bilibili.com/video/BV1bx411h796/?t=38) 约 38 至 46 秒可见眼神变化、臂部展足、侧翻、胸腰展开和举拳。参考 [全套变形玩具测评](https://www.bilibili.com/video/BV1gZ421K7Lw/?t=22) 约 22 至 38 秒确认盔甲后翻、倒置和原脚掌收至腕后的关系。网页和视频均未嵌入这两段素材。

骨架在同一个连续镜头中完成这些动作。拍摄剪辑遮挡了部分内部动作，皮套比例也不同于玩具，收纳时使用滑移、转轴和局部缩放来衔接两套部件。由此得到的是视觉动画，尚未验证实体零件净空。[foley.py](blender/foley.py) 合成立体声机械拟音，肩轴伸出、锁扣啮合、头盔升起和落地分别配音。网页实时预览和视频使用相同的两条音轨与音量配比。

### 变身配乐

[国配片段](https://www.bilibili.com/video/BV1bx411h796/?t=38) 约 38 秒开始的卡布达变身，配乐与[《清く 正しく カブタック》器乐版](https://www.bilibili.com/video/BV1Zx41127ts?p=45)前奏相符。曲目见[日本哥伦比亚原声专辑第 15 轨](https://columbia.jp/prod-info/COCC-72261/)。本地演示截取前奏，保留原速和原调，把铜管和鼓点对齐动作，在落地后淡出。原声来源为 B 站「不好不败」的《铁甲小宝 OP+ED+OST》合集第 45 分 P。

[score.py](blender/score.py) 默认复用已剪好的 `review/bgm.m4a`。如需从相同起点的音源重新剪辑，用 `python blender/score.py --source 音源文件`。如仅需用新混音替换已有 MP4 的音轨，可再加 `--remux`，原画面保持不变。

### 本地重建

使用 Blender 5.2，在本目录运行。脚本会覆盖同名输出，修改过的工程可先另存。视频另需 Python、NumPy、SciPy 和 FFmpeg。预览器打包方法见 [引擎说明](review/engine/README.md)。

```powershell
$blender="C:\Program Files\Blender Foundation\Blender 5.2\blender.exe"
& $blender --background --factory-startup --python-exit-code 1 --python blender/build_kabutack.py -- --angles front,quarter,right,back,rear,left,hero
python blender/foley.py
ffmpeg -y -i blender/work/foley.wav -c:a aac -b:a 192k -movflags +faststart review/foley.m4a
python blender/score.py
& $blender --background --factory-startup --python-exit-code 1 --python blender/build_motion.py
python blender/tests/check_hand_symmetry.py
& $blender --background --factory-startup blender/kabutack.blend --python-exit-code 1 --python blender/render_motion.py
ffmpeg -y -v error -framerate 30 -start_number 1 -i blender/work/motion/move_%04d.png -i blender/work/mix.m4a -c:v libx264 -preset medium -crf 15 -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -color_primaries bt709 -colorspace bt709 -color_trc bt709 -c:a copy -movflags +faststart -t 10 -metadata title="卡布达 · 超级变换形态" review/motion.mp4
```

## 影像档案

双击 [index.html](index.html) 即可离线查阅。全部照片按来源原样存放在 [archive](archive/) 中，未裁切或补绘。点击图片可放大和查看来源，键盘左右键翻页，Esc 退出。点击缩略图右上角的双栏图标，可在“对比台”中并排查看两张照片。选择会保留到刷新网页为止。

## 收录范围

截至 2026 年 12 月 13 日，已收录 406 个不同的图片文件，来自 84 个页面。包含 58 张分集剧照、宣传照或修复对比图，57 张图鉴或壁纸，234 张玩具实拍，21 张授权周边图，17 张印刷图卡，10 张爱好者自制模型照和 9 张商品展示图。

[照片索引.csv](照片索引.csv) 记录每张图片的尺寸、相对路径、角色、形态、观察方向、图源页、图片地址及 SHA-256 校验值。相同文件按内容去重。不同版本的同一造型可能同时保留。多人合照只存一份，按首个收录角色归档，同一行用斜线依序对应各角色的形态与角度。建议通过网页查看所有关联图片。

| 角色 | 形态与图片数量 | 其中剧照 | 视角和局限 |
|---|---|---:|---|
| [卡布达](index.html#B01) | 普通 52，超级 42 | 19 | 两套均有正、背、左右侧、斜前、斜后、特写。成套四面照为复刻玩具 |
| [金龟次郎](index.html#B02) | 普通 18，超级 11 | 6 | 两套均有斜后，缺正背全身 |
| [飞翔机器人](index.html#B03) | 普通 17，飞行 7，合体 8 | 3 | 飞行有俯视，合体有前后对照 |
| [蝎子莱莱](index.html#B04) | 普通 19，超级 16 | 7 | 两代玩具的背部涂装与造型细节有差异 |
| [蜘蛛侦探](index.html#B05) | 普通 15，超级 14 | 5 | 有两套正背对照，缺正侧 |
| [丸子龙](index.html#B06) | 普通 11，超级 10，车轮 5 | 2 | 普通有斜后，超级另有背部合照 |
| [呱呱蛙](index.html#B07) | 普通 17，超级 13 | 5 | 两套有背面，包含腹仓和小蝌蚪 |
| [蟑螂恶霸](index.html#B08) | 普通 27，超级 19 | 13 | 两套均有正、背、左右侧实拍 |
| [鲨鱼辣椒](index.html#B09) | 普通 24，超级 17 | 12 | 有斜后、侧身、头部细节和小鲨鱼 |
| [田德莉娜](index.html#B10) | 常驻 22 | 9 | 另译田德丽娜。剧中常驻超级造型 |
| [蜻蜓队长](index.html#REF) | 蓝白 14，红白 11 | 5 | 两版有正面、斜后和胸前计分牌 |
| [车轮滚滚](index.html#SUP) | 12 | 1 | 正面、侧面、斜后、局部。有拼装版 |
| [女警机器人 AP717](index.html#AP717) | 1 | 0 | 仅斜前全身 |
| [卡布达巨人](index.html#DK) | 工程机 9，人形 18 | 7 | 两套有正、侧、背面。人形有与鲨鱼巨人同框的剧照 |
| [鲨鱼巨人](index.html#TJ) | 普通 6，超级 14 | 7 | 侧背面有爱好者自制模型，已标注 |
| [场地蜻蜓](index.html#ARENA) | 7 | 0 | 四台小型机械合为一个条目 |
| [工程机器人](index.html#WORK) | 1 | 0 | AMADA 第 13 号图卡 |
| [地龙](index.html#EARTH) | 单体 1，合体 1 | 0 | 圣诞特别篇，低分辨率正面图 |
| [Sky High](index.html#SKY) | 1 | 0 | 圣诞特别篇，猛禽型 |
| [Sea Gaia](index.html#SEA) | 1 | 0 | 圣诞特别篇，鱿鱼型 |

电视版主角和主要机体以外，另列小型机械、单集配角和圣诞特别篇。配角名称有描述性译法，页面保留日文原名。日版第 46 集的护士机器人和圣诞特别篇的量产型 A 机器人仍缺可靠独立图片。跨剧客串英雄未计入。

## 如何解读照片

- 剧中外观可对照 [Plex 分集剧照](https://watch.plex.tv/zh/show/b-robo-kabutack/season/1)、[卡布达修复前后对比](https://www.gamersky.com/news/202304/1584696.shtml) 和 [双巨人剧照](https://www.gamersky.com/news/202404/1737342.shtml)。剧照类别包括修复前后对比图、多人和局部画面，像素尺寸不代表原生清晰度。
- [くじコレ图录](https://kujico.jp/detail/232) 的立绘商品、[Bangumi](https://bgm.tv/subject/46443/characters) 及 [主角](https://www.bilibili.com/opus/637335363967254537/) 和 [反派、A 系列](https://www.bilibili.com/opus/637337494287810566) 图鉴可交叉核对角色。特别篇范围参考 [东映发行页](https://shop.toei-video.co.jp/products/dstd03134) 和 [日文角色表](https://ja.wikipedia.org/wiki/ビーロボカブタック_クリスマス大決戦!!)。
- [トイハコ](https://toyhaco.ginema-nuts.com/re-super-change-kabutack-review/) 和 [ダイボイホビー](https://www.daivoy.com/hobby/re01_kabutack/) 拍摄的是玩具。[万代开发者对比](https://toy.bandai.co.jp/ja/topics/01_20812/) 展示了不同版本之间的差别。[鲨鱼巨人收藏照](https://f2ex.blog.fc2.com/blog-entry-4154.html) 包含作者自制模型。
- 角度按画面里可辨认的朝向标记，可能包括有透视的半身、特写、合照和同图多视角。朝左与朝右以看图者的屏幕为准。图中高度未作统一比例换算。

本目录供本地查阅。图像版权归原作者和权利人所有，收录不表示获得游戏使用或对外发布授权。公开图库与 Blender 工程相互独立。

## Blender 5.2 校准棚

打开 [studio.blend](blender/studio.blend) 可查看米制无缝背景、两组工程集合、八款 PBR 样材和九个机位。[渲染预览](blender/preview.png) 展示的是通用测试样块。工程未嵌入图库照片，也没有角色网格、骨骼或游戏逻辑。

相机 00 为透视棚拍，01 到 06 分别为正、右、背、左、俯、斜前，07 和 08 分别对准两组样块。在大纲中选中相机，鼠标移到 3D 视图按 Ctrl + 小键盘 0 切换，F12 渲染。更多说明见工程内的 START 文本。保留了 [建棚脚本](blender/build_studio.py)，重新运行会重建同名文件。
