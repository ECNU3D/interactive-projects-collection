# 铁甲小宝 GLB 预览器

在页面里引入普通脚本 `<script src="engine/preview.js"></script>`。给容器指定宽度与高度，画布背景透明。Chrome 或 Edge 支持 WebGL 2 时可直接打开本地 HTML，无需请求服务端和第三方资源。

```js
const host = document.querySelector('#viewport');
const engine = window.createPreview(host);
host.addEventListener('previewzoom', event => {
  console.log('当前倍率', event.detail);
});
const stats = await engine.load(file);
engine.setView('quarter');
engine.setZoom(1.2);
if (stats.duration) {
  engine.setTime(stats.duration / 2);
  engine.showRig(true);
}
```

| 方法 | 用途 |
|---|---|
| `load(file)` | 接收 File、Blob 或 ArrayBuffer。返回 Promise，解析结果为 `{ triangles, meshes, width, height, depth, duration }`。尺寸沿用 GLB 默认姿势的原单位，时长为秒，静态模型返回 0 秒。成功时替换上一模型，保留所选机位与倍率，重置平移。并发调用以最后一次为准。 |
| `setView(key)` | 支持 `front`、`right`、`back`、`left`、`quarter`、`rear`、`heroL`、`heroR`。正面对应 +Z，右侧为 +X。主视角、斜前和斜后略俯视。 |
| `setTime(seconds)` | 按秒定位到动画的任意时间。超界时停在首帧或末帧。网页单独控制播放、倒放、速度和进度。 |
| `showRig(boolean)` | 将当前活动骨骼的连接和关节覆盖在模型上，随时间变化。 |
| `setPose(detail)` | 接收同一页面中另一个窗口的 `previewpose` 事件 detail，实现相机联动。 |
| `setZoom(value)` | 绝对倍率，限制为 0.6–3。1 倍时，正交影像高度最大约 86%，横向最大约 91%。 |
| `reset()` | 正面、居中、1 倍。 |
| `resize()` | 重测容器大小。也会自动响应 ResizeObserver。 |
| `dispose()` | 释放场景和画布。要再使用需重新创建。 |

左键拖动旋转，右键拖动平移，滚轮或双指缩放。模型没有额外的自动旋转。静态视图根据完整包围盒确定正交投影范围。动画视图按角色的运动轨迹取景，用户的旋转、缩放和平移保持生效。光源采用棚拍反射环境与方向光，动画会随当前姿态重算接触阴影。

只加载内嵌资源的原生 GLB 2.0。不要开启 Draco、Meshopt 或 KTX2 压缩，包内未附加这些解码器。使用第一段有效动画，忽略模型自带的相机和灯光。Blender 默认导出坐标轴为 +Y 朝上，正面指向 Blender 的 −Y 时在预览中朝 +Z。

## 动画取景数据

模型单位为米，地面位于 Y = 0，角色绕垂直轴 X = Z = 0 变形。在 GLB 的场景 `extras.cameraPath` 字段中，按时间递增保存 `[秒数, 中心高度, 垂直包围高度, 水平包围直径, 离地高度]` 数组。引擎对相邻数据线性插值，并根据当前视角和窗口宽高比另加留白。末列可选，默认值为 0。没有轨迹时沿用模型默认包围范围。

为保留起跳和落地时的体感，取景会按平滑后的离地高度微调，腾空时在脚下多留一点空间。主视角从 `extras.heroPath` 读取与 Blender 共享的 `[秒数, 水平角, 仰角]` 数据，角度单位为弧度。收势时主视角回到正前方。手动旋转、平移或选择固定角度后会停止跟拍，点“主视角”恢复。仅缩放时保留跟拍。

蟑螂恶霸另有可选的 `extras.widthPath`。每行首项是秒数，后面依次是相隔 10° 的 18 个方向上绕轴对称的水平包围宽度，单位为米。预览器按机位插值，让侧视时的长尾完整入画，同时让正面特写保持合适大小。没有这项数据时，预览器沿用原有的水平包围直径。

骨骼节点的 `extras.hideRig` 为 true 时，预览器不绘制该节点与它的连接。`extras.active` 指定可见的起止秒数，`extras.tail` 是末端骨在局部坐标下的尾部偏移。随动作收缩到极小尺度的隐藏组件也自动从骨骼视图移除。

## 重新打包

`viewer.js` 是手写入口，`motion.js` 负责动画采样、骨骼图示和动态阴影，`preview.js` 是打包产物。构建脚本优先使用本地 Node 依赖，也支持仓库中的 `tiangong/node_modules`。版本为 Three.js 0.185.1 与 esbuild 0.28.1。依赖就绪后在仓库根目录运行以下命令。

```powershell
node kabutack/review/engine/build.cjs
```

Three.js 使用 [MIT 许可](THREE-LICENSE.txt)。
