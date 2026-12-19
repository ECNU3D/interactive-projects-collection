# 神龙斗士 · 创界山资料馆

**打开 [神龙斗士资料馆.html](神龙斗士资料馆.html) 即可检索。** 这个文件可以单独复制，使用现代浏览器双击打开，不需要安装或启动服务器。文字、插图与检索逻辑均在本地，原图、视频和音乐在外部网站打开。资料包含全剧结局。

本目录还有根据这份资料制作的动作解谜游戏《创界山七境》，源码、构建方法和目录说明在 [seven-realms](seven-realms/README.md)。在本机构建后，游戏入口是 `seven-realms/dist/创界山七境/index.html`。游戏用到的第三方图片、音乐和模型放在 `本地素材库`，构建好的游戏、素材库都不随仓库提交。

本册以《超魔神英雄伝ワタル》为范围。日本播出期为 1997 年 10 月 2 日至 1998 年 9 月 24 日，共 51 集。[JETRO 播映调查第 33 页第 57 项](https://www.jetro.go.jp/ext_images/_Reports/02/cbf40a198d1800d1/report_china_japancontents20143-4r.pdf#page=33)将《神竜闘士》与这部动画对应。[SUNRISE 作品页](https://www.sunrise-inc.co.jp/work/detail.php?cid=113)和[爱奇艺中文节目页](https://www.iqiyi.com/a_2ba7kn79x0p.html)可用来比较片名与剧情。1988 年初代、第二部、OVA、《七魂》和《魔神创造传》作为版本对照，不并入本篇故事。

## 先试三次检索

- 输入「第42集」定位蓝星引路的场景，点进虹之祠、火美子、守门与星尘。切换世界条目时可以看到独立标记的设计设想。
- 输入「月光龙神丸」对照第 32 集、月之女神、动画机体图、实物模型照片和数字配乐第 35 轨。若用童年记忆检索，也可以试「龙神号」「瓦塔诺」「剑部武一郎」。
- 选择「音乐」后搜「VICL-60134」，可查第一张原声 CD 的 19 轨。完整物理唱片顺序见[三张原声 CD 曲序表](tables/三张原声CD.csv)。

按 / 聚焦搜索框，多个词以空格分隔。按 Esc 关闭详情。右上角「导读与考据」收录以下五份笔记。

## 按用途阅读

| 笔记 | 适合查什么 |
| --- | --- |
| [世界与主线](notes/世界与主线.md) | 创界山的七层、古代插段、唐纳卡米城、五条情节线，51 集逐集跳转。 |
| [人物考据](notes/人物考据.md) | 角色关系、身份变化、14 人体格表、国语译配线索和异名。 |
| [魔神考据](notes/魔神考据.md) | 形态取得顺序、七款模型、敌机分层、银狼等容易误读的记录。 |
| [音乐与唱片](notes/音乐与唱片.md) | 主题歌换曲点、数字专辑、旧 CD 曲序、角色单曲和四卷声音外传。 |
| [游戏前期参考](notes/游戏前期参考.md) | 按关卡、伙伴、地图、叙事和声音问题回看原作。原创构想与动画事实分开。 |

## 数据目录

| 内容 | 数量与范围 | 文件 |
| --- | --- | --- |
| 人物 | 106 条，包含异兽、组合和历史人物。66 组官方图鉴拆为 70 条，另有补充 36 条。98 条附日语声优。 | [CSV](tables/人物.csv) · [JSON](data/characters.json) |
| 魔神与相关对象 | 64 条，含官方 57 张图鉴卡，加上同名机、装备、改装、换乘、古代英雄、未实现构想和普通机器人各一条。 | [CSV](tables/魔神.csv) · [JSON](data/mecha.json) |
| 分集 | 全 51 集，含日本播出日期、日文题名、自拟中文短题、场景、对手、摘要、剧照和来源。 | [CSV](tables/分集.csv) · [JSON](data/episodes.json) |
| 逐集关联 | 51 行，对照相关人物、地点、物品，含 140 条集数与机体或相关对象的双向关联。 | [CSV](tables/逐集关联表.csv) · [JSON](data/episode_links.json) |
| 世界 | 10 项地区、8 项道具和关键地点，附官方插图链接。 | [CSV](tables/世界.csv) · [JSON](data/world.json) |
| 图片 | 360 个独立图链，按 URL 去重。不同网站的同一画面可能有不同裁切。 | [CSV](tables/图片.csv) · [JSON](data/images.json) |
| 音乐 | 75 条，4 首片头片尾演唱曲、52 首数字原声、19 首角色与关联歌曲。 | [CSV](tables/音乐.csv) · [JSON](data/music.json) |
| 资料入口 | 41 组，含制作访谈、书目、模型、唱片、正版播放、旧游戏和版本辨识。各条目另有逐项出处。 | [CSV](tables/出处.csv) · [JSON](data/sources.json) |

图片从[系列官网](https://www.mashin-eiyuuden-wataru.net/chowataru/)、[SUNRISE WORLD](https://www.sunrise-world.net/titles/pickup_113.php)、[万代频道](https://www.b-ch.com/titles/2000/)和[魂ウェブ](https://tamashiiweb.com/item_character/mashin_hero_wataru_series/)整理，包括人物图 66、魔神图 57、单集剧照 51、世界与道具 18、模型照片 66、情节特写 24、万代频道图鉴 22、制作与蓝光资料 18、角色及机体剧照 17、系列个人特典 13、环境剧照 4、主视觉 4。2026-12-16 逐一检查图链，均返回 HTTP 200 和图片类型。该检查验证地址及响应类型，无法证明所有画面互不重复。

## 使用边界与不确定性

- 官网、制作方、发行方优先。译名、配音、机体出场的缺项辅以百科、声优数据库和观众整理。34 条人物中文名属于暂译，10 条为直译，另有 62 条采用常用名。个别国语声优、机体形态出现次数与角色异名仍需对正片或片尾复核。
- 关联集数包括剧情提及和重点桥段。它们可用于回看定位，未逐帧统计全部出场或音乐切入点。空字段表示没有可靠资料或不适用。实体曲目与数字版按目录配对，录音版本未做声学比对。
- [系列官网](https://www.mashin-eiyuuden-wataru.net/chowataru/)注明请勿转载图文。[纪念壁纸](https://www.mashin-eiyuuden-wataru.net/special/wallpaper.php)及[头像](https://www.mashin-eiyuuden-wataru.net/special/twittericon.php)限个人使用。包内只有参考图链接与音乐平台入口，不含动画原图、视频、歌曲或其他授权文件。封面山景是原创装饰图，不能据此推断作品地理布局。公开发行前另行确认计划采用的角色、美术与音乐素材的授权范围。
- 外站受网络、地区、账号、订阅与上架状态影响。在本次环境中，日本 Apple Music 偶有地区跳转，部分百科、观众索引及书目站限制自动访问。可先从 [OTOTOY 配乐曲表](https://ototoy.jp/_/default/p/1183961)、[Amazon Music 人声合辑](https://music.amazon.co.jp/albums/B09YRLZQSP) 或[歌手精选](https://music.amazon.co.jp/tracks/B00MIH7DJO)试听。未验证全剧能否在特定地区播放，也未核实爱奇艺现有音轨。

## 后续在项目里使用

数据使用 UTF-8，表格附 BOM。条目以 `id` 关联，`sources` 是各自的来源，`image` 为原图网址，`listen` 为数字单曲，`idea` 与 `cue` 是原创设计和选曲建议。角色与魔神之间有驾驶、授予力量、传承等不同关系，精确区分时读取魔神条目的 `pilotIds` 和 `guardianIds`。分集的 `mechaIds` 与魔神的 `episodes` 要同步维护。

如需编辑，修改 data 中的源 JSON、[补充图链](data/supplemental_images.json)、notes 中的笔记或网页源码。用 Python 3.10 及以上在本目录运行 `python -B tools/build.py`。脚本只使用标准库，在本地校验编号、双向关系与唱片数，重建图片索引、逐集关联表、CSV、网页数据及单文件版。修改收录范围时相应调整计数断言。可用 [index.html](index.html) 检查多文件版本。
