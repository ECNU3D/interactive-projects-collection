# 机器人模型与动画

[模型总览](../../review/all/index.html)可在 Chrome 或 Edge 直接打开。进入每个角色的 3D 审核页可旋转机位、切换形态、查看骨架、逐段播放和比对本地照片。[逐项审核](../../review/all/audit.html)列出每项的对照结果、处理过的问题和仍有差异的部分。

## 源文件和坐标

每个角色的脚本名使用小写编号。脚本中的 `build(m)` 生成几何和骨架，`pose(m,t)` 计算第 t 秒的姿势，`camera_angles(t)` 可选，返回方位和俯角的度数。`CHAPTERS` 中的时间与动作名同时用于网页、Blender 标记和合集。

几何以毫米为单位，地面为 Z = 0，正面朝向 −Y。零件以静止姿态的全局坐标构造。`m.bone(name, parent, pivot)` 指定父骨和轴心，随后生成的零件归属当前骨。调用 `m.move` 绕自身轴心做父级坐标系内的运动，调用 `m.place` 直接设置世界姿势。最低点对齐地面，起跳或飞行使用 `m.lift` 指定离地毫米数。折叠时允许部件缩小隐藏，不适用于实物机构公差分析。

动画在 0 至 10 秒间以每秒 30 次记录，共 301 个时刻。成片使用 Blender 第 1 至 300 帧，额外的第 301 帧供三维预览精确停在收势。飞翔机器人的飞行姿态取第 154 帧，丸子龙的车轮姿态取第 99 帧。

## 在本地重建

在 kabutack 目录运行。使用 Blender 5.2、Python 3、NumPy、SciPy、Pillow 和带 libass 的 FFmpeg 及 ffprobe。可通过环境变量 BLENDER 指定程序路径。批量运行会更新相应交付文件。首次试调可只生成临时预览。

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' -b --factory-startup -P blender/build_cast.py -- b06 --draft 0,3.27,10 --angles front,quarter,back
```

以下命令重建本批 15 项、输出合集、生成审核数据和 300 帧连图。曲目缓存位于 blender/work/bilibili-research/videos，缺失时复用相应审核目录的 10 秒 bgm.m4a。新的混音和中间帧位于 blender/work。合集侧栏使用 Microsoft YaHei 字体。

```powershell
python blender/score_cast.py
python blender/render_batch.py b03 b06 b07 b09 b10 ref dk tj sup ap717 arena work earth sky sea --steps build,render,encode,sound
python blender/collection.py
python blender/tests/check_cast.py
python blender/tests/check_archive.py
python blender/tests/check_blends.py
node blender/tests/check_audit.cjs
node blender/tests/check_compare.cjs
```

单独更新角色可用 `python blender/render_batch.py b07 --steps motion,render,encode,sound`。只改静态图可用 `--steps static`。音效按角色和章节生成，曲目起点与来源标记见 [score_cast.py](../score_cast.py)。Blender 工程内分别打包音乐与机械声。

## 核对范围

- [check_cast.py](../tests/check_cast.py) 读取新角色的动画和静态 GLB，核对视野、落地、关键部件的可见度、左右对应和各自的动作约束。
- [check_archive.py](../tests/check_archive.py) 核对 20 个条目的档案路径、工程、渲染图、离线模型副本、骨架矩阵、视频时间戳、相邻画面、短暂变暗和音频。将合集右侧画面逐帧与单片缩略图比对，并检查每一章的双声道关联度。
- [inspection.json](inspection.json) 保存逐项观察记录。更新模型后应重新对照参考图与成片，修改对应说明再运行 check_archive.py。
- [check_blends.py](../tests/check_blends.py) 重新打开全部 40 份角色工程，把每个骨架的 301 个关键姿态与网页 GLB 的关节位置、方向和缩放对齐验证。工程机器人的源文件在 blender/worker，blender/work 仅用于缓存。
- [check_audit.cjs](../tests/check_audit.cjs) 用 Playwright 与 Chrome 检查全部审核链接、移动端宽度以及每段原片的单帧、半秒和末帧跳转。

