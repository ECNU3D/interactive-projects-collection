# 珠峰双坡实景资料库 · v0.1 前期

用浏览器打开 [index.html](index.html)，无需联网即可切换南北坡、平移缩放、查看海拔、营地和照片。点图查看来源。实心点来自 OSM，橙红环是当前选择。非营地点只标示路段，不能作为路线坐标。影像按钮打开 B 站。这里没有实现行走或联机。

## 如何使用真实地形

- [三维模型](geo/everest.glb) 可直接导入 Blender 或 Three.js。单位为米，横纵比 1:1，48 万顶点，957,202 个三角形。原点为 UTM 45N 的 E 490500、N 3102300、高程 5000 m。X 向东，Y 向上，Z 向南。贴图按像元中心配准，不含路线和人物。整体保留真山的形状，游戏可用原尺寸远景，压缩营地之间的旅行时间。
- [DSM](geo/everest-30m.tif) 是 600 × 800 的 Float32 米值。拼接 N27E086、N28E086，双线性投影到 EPSG:32645，EGM2008 高程。范围 E 481500–499500、N 3090300–3114300。[16 位高度图](geo/height-20cm.png) 像素值除以 5 得米数，关闭颜色空间转换。0.2 米只是存储步长。地形分辨率仍为 30 米。
- [100 米等高线](geo/contours-100m.geojson) 使用经纬度。图册阴影与细线为显示插值，粗线 500 米。南北营地资料高程和 [栅格实测对照表](geo/camp-check.csv) 分开保留。[中尼公布雪面高程](https://www.mfa.gov.cn/gjhdq_676201/gj_676203/yz_676205/1206_676812/xgxw_676818/202012/t20201208_9301006.shtml) 为 8848.86 m，网格最大值约 8735.8 m，OSM 顶点采样约 8694.1 m。峰形锐利、像元尺度、数据来源与基准均可能造成偏差。不要拿一个差值平移整座山。
- [卫星数据](geo/S2B-20250421-10m.tif) 为 2025-04-21 的 S2B 45RVM，10 米像元。只作为这个季节的冰雪、岩屑、阴影和冰川分布依据。单景明暗包含当时日照，不能直接当无光照材质。动态昼夜版本需分离固有色与明暗，地面冰爪痕、冰塔、路绳、帐篷和岩阶另建近景。
- [OSM 几何](geo/osm.geojson) 独立于高程。按 way 分段保留缺口，部分点来自社区热力轨迹。不同年代冰瀑、梯桥和帐篷位置变化很大。几何只用来构图，禁止据此导航或安排真实攀登。
- 8 米候选为 [NASA NSIDC HMA_DEM8m_MOS](https://nsidc.org/data/hma_dem8m_mos/versions/1)。按范围查到 [2017-07-16 第 677 瓦片](https://cmr.earthdata.nasa.gov/search/granules.umm_json?concept_id=G3254119188-NSIDC_CPRD)，约 370 MB，受 Earthdata 访问控制，本包没使用。后续先查空洞、垂直基准与授权，尤其比较南峰、主峰和东北脊轮廓。[USGS SRTM](https://www.usgs.gov/centers/eros/science/usgs-eros-archive-digital-elevation-shuttle-radar-topography-mission-srtm-1) 是另一种全球数据源，不能补出梯子级细节。

## 双线设计口径

南坡定为标准，北坡定为进阶，仅限游戏平衡。[UIAA 的南北线路比较](https://www.theuiaa.org/mountain-medicine/everest/)说明两侧困难各异，不能把游戏等级理解为现实安全评级。

| 制作要点 | 南坡 · 约 18 分钟 | 北坡 · 约 22 分钟 |
|---|---|---|
| 大本营 2 分钟 | 冰碛和冰槽间摆帐篷，给头灯与机动留预算 | 宽谷碎石地，远处正对北壁，考虑托运与保暖 |
| 第一段 | 4 分钟冰瀑，练平衡、梯桥和避让 | 5 分钟冰川到北坳，练换装、上升器和连续攀升 |
| 第二段 | 4 分钟西部冰斗到洛子壁，强反光和长斜面 | 5 分钟风口到突击营地，利用风间歇，难处在负重和等待 |
| 冲顶 | 4 分钟从南坳经阳台南峰，雪脊会车 | 5 分钟从 C3 经黄带与三个台阶，排队与余氧取舍 |
| 下撤 | 4 分钟，逆向看南峰和营地灯群，回 C4 | 5 分钟，辨认岩坎，回 C3 取回物资 |
| 保真验证 | 起点不能看成正对完整北壁。梯桥跨蓝色冰裂缝，不能一直铺到洛子壁 | 由碎石到冰雪再回到裸岩。中国梯靠陡岩，不能用南坡横梯替代 |

两条线都从出发前物资计划开始。按一段真实地貌做连续第一人称操作，段间用远征日志跳过长距离。地图、营地顺序和山体方位不变。玩家可以主动折返。原策划仅北坡的部分以这里为准。

## 原始记录与证据

- 以[新华社北坡全线记录](https://www.xinhuanet.com/politics/2020-05/26/c_1126035946.htm)为营地口径。[中国测量队沿途顺序](https://www.xinhuanet.com/politics/2020-05/09/c_1125959521.htm)、[北坳实地撤回记录](https://www.sport.gov.cn/n4/n15219/c949494/content.html)、[营地气象](https://www.xinhuanet.com/politics/2020-05/21/c_1126011767.htm)、[修路队记录](https://www.xinhuanet.com/politics/2020-07/10/c_1126218958.htm)可分别用于日志、等待天气、风声分层及绳段设计。
- 以 [NASA 北坳俯视图](https://science.nasa.gov/earth/earth-observatory/north-col-of-mount-everest-48603/)核对冰川、山坳和章子峰。[东北脊分段照片](https://www.alanarnette.com/everest-home/mt-everest-northeast-ridge-route/)用于补高处视角，营地编号和海拔与中国测量队有差异，不能直接混搭。[中国梯历史](https://wlt.xizang.gov.cn/xwzx_69/wlyw/dsdt/202105/t20210520_202852.html)用于区分老梯与现用设施。
- 南坡顺序以 [Alpine Ascents 远征记录](https://www.alpineascents.com/climbs/mount-everest/itinerary/)与 [Altitude Junkies 逐营地说明](https://altitudejunkies.com/everestroute.html)核对。[2018 年远征影像年鉴](https://www.alpineascents.com/pdf/everest-yearbook-2018.pdf#page=20)可看冲顶夜前后景别。[南坡站点资料](https://education.nationalgeographic.org/resource/weather-stations-mount-everest/)与[北坡科考站记录](https://www.news.cn/politics/2023-05/23/c_1129640587.htm)分开参考。未收录逐小时天气实测序列。
- [59 张图片目录](photos.csv)包含作者、许可、原图与文件页。来自 Wikimedia Commons，保留原预览，未修改。地图 009、冰瀑 096 标记 CC0。其他素材按文件页逐件核对署名、相同方式共享、肖像与商标。图片日期有些为上传日期。无地点证明的装备、帐篷图仅作形态参考。
- [22 条视频目录](videos.csv)来自 10 次 B 站站内搜索，不限日期。A–L 为本地抽帧观察后的约略时间点，M、N 为补充片，O–V 是按标题选的候选。两条竖屏片 Q、R 未取得所选清晰度。视频、临时阅片图和机器转写仅在本机缓存，未放入分发目录。视频标题不是机位证明，原片不得直接用于游戏或宣传。

## 地理数据来源与许可

[Copernicus DEM 数据说明](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) · [公开瓦片](https://registry.opendata.aws/copernicus-dem/) · [许可原文](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf)。转交数据请保留声明，后续使用者须遵守相同的许可义务。

produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.

Contains modified Copernicus Sentinel data 2025. [Sentinel 数据条款](https://ewds.climate.copernicus.eu/licences/ec-sentinel) · [Earth Search 场景](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_45RVM_20250421_0_L2A)。

© OpenStreetMap contributors. [OpenStreetMap copyright](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。OSM 衍生数据库按 ODbL 提供，含路线与节点，取自 Overpass 2026-12-20 快照。无项目背书。

从 everest 目录依次执行 research/build_terrain.py、research/sentinel.py、research/model.py 重建。需 rasterio、pyproj、scipy、numpy、contourpy、certifi。前者输入为 .cache 内两块 Copernicus 原始瓦片及 osm.json。图册可直接打开，不依赖 Python。
