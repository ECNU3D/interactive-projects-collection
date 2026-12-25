# 珠峰 v0.4 开源实现与数据取舍

[同机位对比](../preview/compare.html) · [游戏](../dist/index.html) · [运行时署名](../dist/credits.html)

## 远山

| 项目 | 许可或获取方式 | 本次取舍 |
| --- | --- | --- |
| [Mapbox Martini](https://github.com/mapbox/martini) | ISC | 已引入 0.2.0。把高程网格转成自适应三角网，按误差阈值决定何处继续细分。 |
| [NASA AMMOS 3D Tiles Renderer](https://github.com/NASA-AMMOS/3DTilesRendererJS) | Apache-2.0 | 面向更大范围的瓦片与多级精度加载。目前离线包使用单块山体，未引入。 |
| [Copernicus DEM](https://registry.opendata.aws/copernicus-dem/) 与 [Sentinel-2](https://registry.opendata.aws/sentinel-2-l2a-cogs/) | 开放地理数据，适用各自条款 | 已使用项目内 30 米网格和 10 米影像，细节及许可见[数据说明](sources.md)。 |
| [NSIDC 高山亚洲 8 米 DEM](https://nsidc.org/data/hma_dem8m_mos/versions/1) | NASA Earthdata 分发 | [CMR 条目](https://cmr.earthdata.nasa.gov/search/granules.umm_json?concept_id=G3254119188-NSIDC_CPRD)为 HMA_DEM8m_MOS_20170716_tile-677.tif，约 370 MB。本项目此前检索到其范围重叠，未取得授权下载、检查有效像素或用于渲染。它提供高程，不能提高卫星照片分辨率。 |

[alpine.js](../src/alpine.js) 将 600 × 800 样本临时补到 1025 方格，剔除补边面片，按 2.5 米算法阈值生成 472,282 个三角形。其中 222,190 个三角形对应最小网格的一半。v0.3 固定隔点网格为 238,602 个三角形。阈值不代表测绘精度。网格在进入游戏时生成一次，不会随镜头动态切换。

岩石和积雪细节按坡度、底图亮度、距离混合。真实影像决定大尺度色彩与地貌，增补纹理是美术细节。扩大网格后增加了顶点处理开销，尚无实体手机帧率数据。

## 冰层透光

| 开源参考 | 许可或类型 | 本次取舍 |
| --- | --- | --- |
| [Three.js MeshSSSNodeMaterial](https://threejs.org/docs/pages/MeshSSSNodeMaterial.html) 与 [MeshPhysicalMaterial](https://threejs.org/docs/pages/MeshPhysicalMaterial.html) | [Three.js MIT](https://github.com/mrdoob/three.js) | 参考厚度、次表面散射和吸收参数。当前 WebGL 渲染管线使用自写着色器。 |
| [drei-vanilla MeshTransmissionMaterial](https://github.com/pmndrs/drei-vanilla/blob/main/src/materials/MeshTransmissionMaterial.ts) | [MIT](https://github.com/pmndrs/drei-vanilla) | 适合少量透明物体的折射研究。大量重叠冰块暂不使用额外场景采样。 |
| [KHR_materials_volume](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_materials_volume/README.md) 与 [glTF Sample Renderer](https://github.com/KhronosGroup/glTF-Sample-Renderer) | 规范与 Apache-2.0 参考渲染器 | 核对厚度与颜色衰减的关系，未打包参考渲染器。 |

[weather.js](../src/weather.js) 将太阳方向换算到每个冰块的局部空间，用椭球弦长近似厚度，分色指数衰减，再按坡顶积雪、裂缝、太阳亮度和视角调节。透光表现集中在薄边与背光区。未追踪真实折射光路，未测量当地冰体光学参数。

## 骨骼与坡地步态

| 项目 | 许可 | 本次取舍 |
| --- | --- | --- |
| [SkinnedMesh](https://threejs.org/docs/pages/SkinnedMesh.html) 和 [SkeletonUtils](https://github.com/mrdoob/three.js/blob/dev/examples/jsm/utils/SkeletonUtils.js) | MIT | 已使用。克隆骨架并共享几何体，队员可分别计算姿态。 |
| [Three.js CCDIKSolver](https://threejs.org/docs/pages/CCDIKSolver.html) | MIT | 多关节迭代求解备选，当前双段腿使用自己的解析解。 |
| [Ossos](https://github.com/sketchpunklabs/ossos) | MIT | 可参考动作重定向和不同骨架的肢体求解，本版没有增加此依赖。 |

[rig.py](../blender/rig.py) 给 Blender 队员模型建立 15 骨骨架和分件刚性权重。[climber.js](../src/climber.js) 根据步距、横坡落点、风和坡度计算膝盖与脚踝，并联动头、躯干、肩、肘和腕。队员使用程序动画，未用动作捕捉。玩家手和登山杖沿用独立的第一人称控制。队员脚部使用连续地面函数，陡坡台阶或独立碎冰上可能有踏空或穿插。

## 复核

在 everest 目录运行 npm ci 与 npm run build，随后执行 npm test、node qa/play.mjs、node qa/views.mjs。用 python -m zipfile -e everest-v0.3.zip .cache/previous03 解出旧版后，运行 node qa/compare.mjs 生成五组首帧。演示视频是使用指定镜头的离线逐帧渲染。
