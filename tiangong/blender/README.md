# 天宫模型库

[大圣近景](../docs/preview/detail.jpg) · [齐天府](../docs/preview/courtyard.jpg) · [蟠桃园](../docs/preview/peaches.jpg) · [通明殿上空](../docs/preview/flight.jpg)

## 打开与修改

用 Blender 5.2 打开下表中的源文件。要看大圣，打开 [figures.blend](figures.blend)，在大纲视图中选「齐天大圣」集合，切换到材质预览。其余行陈列着头面、衣甲、佩饰、马匹与低面数版本。六个工程分别保存可编辑的模型库。场景的朝向、布局、灯光、动作与碰撞由网页运行时装配，五层宫城的坐标见 [places.json](../content/places.json)。

| Blender 工程 | 导出的 GLB | 网格数 | 文件大小 | 用途 |
|---|---|---:|---:|---|
| [figures](figures.blend) | figures | 46 | 6.34 MB | 大圣、群仙衣冠、天马、远景人物 |
| [palaces](palaces.blend) | palaces | 42 | 1.26 MB | 屋架、瓦垄、门窗、斗拱、柱、栏杆和远景殿宇 |
| [gardens](gardens.blend) | gardens | 22 | 2.32 MB | 三段蟠桃、松桂、草丛、花卉、荷花与山石 |
| [court](court.blend) | court | 34 | 2.13 MB | 宫灯、御座、珠帘、礼器、陈设、岩座 |
| [orrery](orrery.blend) | orrery | 3 | 0.47 MB | 星曜、穿云金环、通关背饰 |
| [celestials](celestials.blend) | emperor | 3 | 2.10 MB | 玉皇大帝近景，按距离加载 |
| [celestials](celestials.blend) | moon-maiden | 3 | 1.33 MB | 霓裳仙子近景，按距离加载 |

体积按十进制计算。初始五个 GLB 和七张外部材质图合计 14,144,940 字节，包含嵌在 GLB 里的纹理。脚本、页面、字体、语音及音乐另计。网页直接读取 [模型](../public/models)和[纹理](../public/textures)，只运行网站时无需安装 Blender 或访问外部模型站。

### 人物来源与处理

- 大圣的耳廓和部分鼻梁、颧部起伏取材自 zhaofengalagong 的[《悟空高模》](https://sketchfab.com/3d-models/ab626adf1af342f5a32eab4ed9b86ac9)，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。本作重新建立面部曲面、眼眶、上下眼睑与下颌轮廓。眼球、毛发、金冠、翎羽、兽首肩甲和衣饰分别建模。[wukong-head.ply](wukong-head.ply) 保留了减面后的头部，完整原雕塑未随项目分发。
- 原件来自 Matt Deitke 等人与 Allen Institute for AI 的 [Objaverse 1.0 存档](https://huggingface.co/datasets/allenai/objaverse/blob/main/glbs/000-098/ab626adf1af342f5a32eab4ed9b86ac9.glb)。数据库采用 [ODC-By 1.0](https://opendatacommons.org/licenses/by/1-0/)，模型沿用原作者许可。若要重新截取，下载上述 GLB 并执行 `blender -b --factory-startup --python-exit-code 1 -P blender/extract_portrait.py -- 原件路径.glb`，然后再生成 figures。
- 玉帝与霓裳仙子使用 Mint 提供的 [Chinese Emperor](https://mint.gg/free-3d-models/chinese-emperor) 与 [Chinese Woman in Hanfu](https://mint.gg/free-3d-models/chinese-woman-in-hanfu)，均按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 发布。保留基础衣纹与贴图，修改体态、衣袖，增制冠冕、珠玉和披帛。[署名页](../public/credits.html)随站点发布，入口在设置中。

### 大圣面部

| 上一版 | 这一版 |
|---|---|
| ![旧版正脸](../docs/preview/wukong-before.jpg) | ![新版正脸](../docs/preview/wukong-front.jpg) |

两张图使用相同的拍摄距离、角色朝向、取景高度与朝晖预设。新版把近距离的仰拍调整为接近平视，景深焦点跟随双眼。

[侧面](../docs/preview/wukong-three-quarter.jpg) · [微笑](../docs/preview/wukong-smile.jpg) · [闭眼](../docs/preview/wukong-blink.jpg) · [月夜](../docs/preview/wukong-moon.jpg) · [手机竖屏模拟](../docs/preview/wukong-mobile.jpg)

[simian.py](simian.py) 按五官特征点建立 UV 和网格。[面部原图](wukong-albedo-source.png)为 1254 × 1254 像素，由内置图像生成工具制作，详见[提示词和处理说明](wukong-albedo.md)。[albedo_grade.py](albedo_grade.py) 去掉原图眼周的红色眼影和粉色唇色，并降低肤色和毛色的饱和度，输出模型实际使用的 [wukong-albedo.png](wukong-albedo.png)。五官位置不变，网格不用重新对齐。导出时 Blender 把底色贴图编码成 JPEG，装入 GLB，体积约 540 KB。眼球使用独立的虹膜纹理和转轴。眼睑的 `Blink` 和面部的 `WrySmile` 是两个 Blender 形态键，浏览器里可以独立驱动。

原来脸部从额头到下巴几乎在同一个深度上，侧面看像贴在头前的一块平板。现在 simian.py 里的 `relief` 在原曲面上加了起伏：额头向后倾，眉骨连成一道横棱，颧骨抬高，颧骨下方凹进去，口鼻部向前突出，鼻翼到嘴角有法令纹，太阳穴和下颌两侧向后收。眼球位置没有动，所以眼睛显得更深，[Avatar.ts](../src/player/Avatar.ts) 里的眼球转轴和景深焦点不用改。起伏在耳前和金冠下沿之前逐渐消失，毛发、耳朵和金冠的位置不受影响。

金冠的冠体和下沿改成暗紫色金属，与原著「凤翅紫金冠」一致，也和橙色的毛发分开。待机时的微笑改得更少更轻，最多到形态键的 45%，平时神色沉静。

![面部加起伏和去妆前后，上为侧面，下为四分之三侧面](../docs/preview/wukong-face-relief.jpg)

### 大圣衣甲

衣甲参照明光铠的样式，由 [figures.py](figures.py) 中的 `hero_body`、`hero_arm` 和 `hero_leg` 生成，面部、金冠、关节位置和动画没有改动。

![衣甲改前改后对比](../docs/preview/wukong-armor-compare.jpg)

- 胸甲收腰，胸前两面护心镜，背后一面。红色勒甲绦从肩头下来，在两镜之间打结，再横绕一圈。
- 甲身和腿裙使用鱼鳞甲纹理。腿裙分成五片，每片六层甲叶，下缘做成圆弧，前片之间垂一条尖头的红色前裆。
- 腰间依次是红色暗纹抱肚、皮革腰带、带銙和兽面腹吞，两侧挂玉环和红穗。
- 红色暗纹战裙前后开衩，走路和驾云时腿可以从开衩处伸出。
- 披膊由三层带云头边的甲叶叠成，上层有一只小兽面。上臂是暗纹红袖，前臂是金护臂，手改为棕色的猴手。
- 小腿是带脊线和卷云纹的护胫，下接深色云头靴，靴底不再是白色。
- 雉鸡翎加长加宽，改成金褐色和深褐色相间的横纹。

镜面和包边使用新增的亮金材质，甲片使用带鱼鳞法线贴图的甲金材质，与原有的錾金材质区分开。

### 重建模型

在 `tiangong` 目录执行。下列命令会重新生成同名 GLB、贴图和 Blender 工程，手工编辑的内容请先另存。已使用 Blender 5.2.1 与系统 Python 3.11 验证。Blender 命令须在 PATH 中，也可改用本机的安装路径。

```sh
python -m pip install numpy scipy pillow
python blender/surfaces.py
python blender/albedo_grade.py
blender -b --factory-startup -t 4 --python-exit-code 1 -P blender/figures.py -- --blend
blender -b --factory-startup -t 4 --python-exit-code 1 -P blender/palaces.py -- --blend
blender -b --factory-startup -t 4 --python-exit-code 1 -P blender/gardens.py -- --blend
blender -b --factory-startup -t 4 --python-exit-code 1 -P blender/court.py
blender -b --factory-startup -t 4 --python-exit-code 1 -P blender/orrery.py
blender -b --factory-startup -t 4 --python-exit-code 1 -P blender/celestials.py -- --blend
```

- gardens.py 调用系统 Python 运行 garden_atlas.py，生成枝叶与草地贴图。court.py 同时使用 regalia.py，并始终保存工程。celestials.py 首次运行从 Mint 获取原件，校验 SHA-256 后缓存在 `.cache`。
- 生成脚本先在各自的局部原点导出 GLB，再排开展示并保存工程。若手工导出，请恢复局部原点，保留节点名称、顶点色、纹理坐标和朝向，启用 glTF 的 Y 轴向上及 Meshopt 压缩。将整排陈列模型直接导出会导致部件偏移。
- 角色装配见 [Avatar.ts](../src/player/Avatar.ts) 和 [Figure.ts](../src/npc/Figure.ts)。大圣特写用 152,388 个三角形，流畅档漫游时用 91,058 个，特写仍切回完整模型。内外两层毛发片分别负责体积和发梢。眼睑、嘴角、脸颊和围巾使用形态键，配合视线、步态、呼吸和翎羽联动。极近侧视仍能看见部分发片的边缘。
- 太白金星和七衣仙女等使用两套细化的头面、冠饰和衣纹。眼睑与嘴部使用独立的形态键，嘴形随说话状态变化，尚未逐音素同步。普通仙官共享头面与衣装。
- [七曜寻踪](../src/adventure/Adventure.ts)在同一时间只绘制最近的未收集星曜。金环、星曜和通关背饰共用星轮几何。打开星图或地图时暂停移动，3D 背景限制在每秒 10 帧，面板仍按浏览器节奏响应。

## 网页画质与测试

浏览器优先使用 WebGPU，必要时回退到 WebGL2。自动模式根据设备与后端设置起始画质，帧时间中位数持续偏高时降档。按 Esc 可以锁定画质，反复切换朝晖、正午和月夜。

| 选项 | 光影 | 使用场景 |
|---|---|---|
| 精细 | 2048 阴影贴图、半分辨率 GTAO、基于深度的日月光束、泛光、FXAA、特写景深 | 桌面 WebGPU 初始档 |
| 均衡 | 1024 阴影贴图、泛光、FXAA、特写景深 | 桌面 WebGL2 初始档 |
| 流畅 | 缩小视距，降低草木密度，保留脚下软影，跳过动态阴影与全屏后处理 | 触屏且无精确指针时的初始档 |

天空球为金属和釉面提供环境反射。日月、云影、灯笼投光与人物轮廓光随时辰调整。阴影范围跟随相机，特写时从 84 米收至 9 米。蟠桃园的 1,200 棵树按远近选用三种网格精度，近处显示枝叶、桃果与草丛，远处以实例绘制轮廓。宫殿按构件合批，沿飞行方向分批预编译。玉帝与霓裳仙子进入 145 米范围时加载各自的近景 GLB，加载期间仍显示基础人物。

| 齐天府 | 蟠桃园 |
|---|---|
| ![太白金星](../docs/preview/taibai-jinxing.jpg) | ![红衣仙女](../docs/preview/qiyi-hong.jpg) |

| 灵霄宝殿 | 广寒宫 |
|---|---|
| ![玉帝与珠帘](../docs/preview/emperor.jpg) | ![霓裳仙子](../docs/preview/moon-maiden.jpg) |

### 复现检查

在 `tiangong` 目录安装依赖并构建，用 Playwright 的 Chromium 或系统 Chrome 执行以下检查。场景检查会自动启动临时预览服务器。图像和逐段性能统计分别在 `.cache/webgpu`、`.cache/webgl` 与控制台中查看。注意确认输出的实际后端。

```sh
npm ci
npm run typecheck
npm run validate
npm run check:stairs
npm run build
npm run check:portrait
npm run check:portrait -- --webgl --out .cache/face-webgl
npm run check:scene
npm run check:scene -- --webgl
npm run check:touch
npm run check:adventure
npm run check:adventure -- --touch
npm run check:adventure -- --touch --webgl
```

人物检查在固定的光照、视角和动画时刻截取浏览器画面，覆盖转头、眨眼、提唇与窄屏。脚本也会检查 GLB 哈希是否一致、面部贴图尺寸和形态键权重。默认图片保存在 `.cache/face-after`。

测试说书交互时先运行 `npm run preview -- --host 127.0.0.1 --port 4173`，再在另一个终端运行 `npm run lore-check -- "http://127.0.0.1:4173/?autoenter=1"`。检查覆盖 12 处说书地点的数据和标记，并选点核对完整播放、跳过、交互互斥和地图进度。

地址加 `?autoenter=1&portrait=1` 可直接查看大圣，加 `?autoenter=1&stars=1` 可直接进入七曜星图。也可以用 `?quality=high`、`?quality=mid`、`?quality=low` 固定画质，用 `?webgl&quality=low` 复测兼容路径。


### 浏览器实测

在 Windows、NVIDIA GeForce RTX 5080、Chrome 158 无头模式下，用 1440 × 810 的视口访问本机生产构建。两条路径都使用硬件加速，按各自档位设置内部渲染分辨率。下表是单轮短时采样，用来复测同一套场景。齐天府与蟠桃园各采样两秒，宫城段按住 W 前进约 6.3 秒，包含本轮首次接近殿宇时的开销。帧时间取浏览器 `requestAnimationFrame` 间隔。

| 后端与画质 | 齐天府 | 蟠桃园 | 宫城飞行 | 飞行帧时间 P95 | 飞行最慢帧 |
|---|---:|---:|---:|---:|---:|
| WebGPU 精细 | 59.9 FPS | 59.9 FPS | 57.6 FPS | 16.8 ms | 133.4 ms |
| WebGL2 流畅 | 60.0 FPS | 60.0 FPS | 58.0 FPS | 16.8 ms | 116.8 ms |

平均值不能体现所有停顿。初次接近新建筑、编译材质或切换画质时仍可能出现长帧，实际表现也受显卡、驱动、窗口大小与浏览器缓存影响。触屏交互使用 Pixel 5 设备参数模拟，未在实体手机上测帧率。

