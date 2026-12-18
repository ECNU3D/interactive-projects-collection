# 《清明上河图 · 入画游》美术与来源

## 实时场景

[汴河实机截图](../docs/screenshots/qingming.png)来自浏览器中的三维漫游。建筑、店铺陈设、人物与牲畜、树木与地被、船只分别由 [Blender 脚本](blender/)生成，并保留了[可编辑的模型库](blender/source/)。网页按街巷、岸线、视距与角色所需的动作组合这些模型，另行绘制招幌、烟、水、天空等元素。源文件按模型库拆分，完整长卷的场景装配和动态光照在网页中完成。

- 故宫博物院藏[张择端《清明上河图》卷](https://www.dpm.org.cn/collection/paint/228226.html)是场景参考。手卷、画卷小记与拼图取自项目原有的 [公有领域扫描图](assets/scroll_full.jpg)，原图来自 Wikimedia Commons。建筑、街巷、物件位置及人物的三维外观经过艺术处理。
- [Poly Haven](https://polyhaven.com/license) 的 CC0 资源包括 [Stony Dirt Path](https://polyhaven.com/a/stony_dirt_path)、[Sparse Grass](https://polyhaven.com/a/sparse_grass)、[Stone Floor](https://polyhaven.com/a/stone_floor)、[Brown Planks 03](https://polyhaven.com/a/brown_planks_03) 和 [Kloofendal 48d Partly Cloudy PureSky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)。天空贴图沿用同仓库大观园项目中的版本。水波法线和水面着色器也由该项目的 `blender/glaze.py` 和 `lib/Water.js` 改编。
- 题页和竞渡用字取自 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 的字形子集，见 [SIL Open Font License](assets/MaShanZheng-OFL.txt)。
- 网页使用随项目分发的 [Three.js](lib/THREE-LICENSE) 及 [meshoptimizer](lib/MESHOPT-LICENSE.md)。漫游背景音乐与十三处配音沿用原应用的 MiniMax 音频。
- 《汴水行舟》《虹桥夺锦》及收灯、冲刺等音效由 [riverScore.js](js/riverScore.js) 使用 Web Audio 合成。船旗、冲刺尾迹、锦灯标记和终点彩旗由 [regattaArt.js](js/regattaArt.js) 在场景中绘制。

## 题页插画

内置 `image_gen` 工具以 `assets/scroll_full.jpg` 为参考生成了[开场插画](assets/river-dawn.webp)，随后转为 WebP。它仅用于题页。标题、印章和按钮均由网页独立排版。

<details>
<summary>查看题页生成提示词</summary>

```text
Use case: historical-scene. Create the original wide full-bleed 16:9 landscape key art for a premium immersive historical video game, a startlingly realistic and beautiful cinematic frame of Bianjing, Northern Song China in spring circa 1100 AD, bringing the Qingming scroll to life. Image 1 is a very long horizontal handscroll for historical reference, focus on the central rainbow bridge and Bian river. Frame is landscape 2048x1152. From just above the surface of the river, an expansive vista at golden sunrise. The star of the picture is a large arched wooden rainbow bridge with reddish timber railings and spectacular intricate wooden supporting crossbeams that span the busy canal in a SINGLE graceful arch with no supports in the middle. Bridge crosses the image in middle distance, arch centered at 68% across and 51% down. Crowds of small merchants and travelers in flowing period dress, muted vermilion and saffron banners, cloth parasols in the sunlight along the top of the bridge. Detailed clusters of multi-storey Song dynasty traditional timber houses with elegant upturned dark tile eaves, a distant pagoda and pale mist receding in many layers on the sunlit right bank, little flags. Several wooden woven-canopy cargo boats, a clearly readable relatively close boatman in a straw hat using a long pole on the right foreground on his wooden skiff. Shimmering rippled jade teal river water reflecting a dazzling track of molten light through the bridge. Atmospheric peach and creamy gold skies, a few flying white cranes catching sun high above the bridge. Composition is intentionally asymmetrical, left third and bottom left in the cool deep shadow of a large beautiful old gnarled tree with long wispy hanging willow leaves framing from upper left, a dark shaded timber landing below, dark blue-green shadow there to receive future lettering. Right two thirds full of gorgeous painterly details, finely rendered with lifelike tactile materials, harmonious naturalistic rich colors, warm sunbeams in mist from center right, epic feeling of depth, poetic and lived in, state-of-the-art high-end AAA cinematic game concept art, 35mm photography quality and sharpness, subtly painterly. No modern things, no oversized people, no fantasy buildings, no stone bridge. Absolutely no text, no writing or calligraphy, no frame, no logos, no watermarks, no UI.
```

</details>
