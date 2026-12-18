# 中华一番 · 52集同人游戏

供「量子书架」在 [B 站 Toy 发布平台](https://www.bilibili.com/toy/publish/) 使用。[正式游戏](https://www.bilibili.com/toy/ujhIaxMJl7NeMQDI/index.html) 已绑定 [首期 52 集游戏实录](https://www.bilibili.com/video/BV1qkCRz5EsE/) 和 [斗味大会上线实录](https://www.bilibili.com/video/BV1qmmSzgE4t/)。更新既有作品时，按 `publication.json` 里的作品名、路径和两期视频号核对发布记录。

- 上传 `chuka-toy.zip`，根目录入口是 `index.html`。封面用 `cover.jpg`，图标用 `icon.png`。也可从 ZIP 内选取 `assets/cover.jpg` 与 `assets/logo.png`。
- `music.mp3` 是本项目宣传片原创曲《一碗山光》。`dialogue.json` 和 `voice/` 是 Toy 版 37 句新对白和配音，按原稿的台词编号对应。只对发行副本应用剧情改写，不改变离线游戏。
- `build.json` 记录最近一次本地构建的大小和 SHA-256。平台提交、审核和视频绑定情况记录在 `publication.json`。重新构建只更改本地文件。
- 游戏内可从「设置 → 制作信息 → 观看游戏实录」请求 B 站打开原视频。视频页的 Toy 入口由平台上的视频绑定单独控制。

## 本地重建和验收

在 `chuka-1997` 目录执行。需要 Python 3.10 或更新版本、FFmpeg（含 libwebp、libx264、libmp3lame）、Node.js、Playwright 和 Chrome。脚本可复用仓库中 tiangong 的 Playwright。

```powershell
python scripts/package-toy.py
node scripts/check-toy.cjs
```

第三版使用独立的《中华一番》封面和升龙饺子图标。两者都由 `toy-icon.cjs` 渲染，打包时直接读取本目录的成品。需要重新生成这些素材、食用碱粉包和真鲷四味拼盘短片时，在打包前运行以下命令。

```powershell
node scripts/toy-icon.cjs
node scripts/toy-packet.cjs
node scripts/toy-platter.cjs
```

打包时读取 `season`、`ep01` 和 `assets` 中的游戏资源，以及本目录的 Toy 专用素材。重复构建会复用 `.cache/toy-media` 和 `.cache/toy-films`。验收脚本从 ZIP 解压到临时目录，模拟嵌套页面、存储权限和 [Toy 容器安全区](https://www.bilibili.com/toy/publish/sdk#safe-area)，覆盖首集成绩回传、第 2 至 52 集的解题及结算、三局赛、战书、进度、改写台词与媒体解码。测试不向 B 站提交数据。

## 平台差异

第三版统一了游戏首页、桌面及手机标题、首集、比赛大厅和制作信息中的游戏名称。角色称呼、原视频与离线版本保持原样。

第二版保留 52 集关卡、600 句配音和 23 段短片。为突出厨艺比赛，改写了部分剧情冲突、章节标题、菜品说明和相关对白。第 9 至 11 集的道具改成食用碱粉包，第 31 集演出换成真鲷四味拼盘。可用 [重配台词和文件校验值](voice-manifest.json) 核对替换过的音轨。

进度按当前设备保存。浏览器禁用存储时只保留本次会话，首页会提示。Toy 版去掉了本地文件导入导出和自选音乐。好友战书依次选择 16 位码，省略 DW1 和短横线，与离线版战书兼容。网页手机预览为模拟胶囊按钮预留顶部空间，App 优先使用 SDK 实际返回的安全区。
