# 库洛牌图鉴

![图鉴首页](preview.jpg)

本页展示 52 张动画版库洛牌和 1 张剧场版「无」牌。直接用支持 WebGL 2 和 DecompressionStream 的 Chrome 或 Edge 打开 `index.html` 即可，无需联网。请保留同级 `assets`、`app.js`、`style.css`。也可单独复制打包好的 `dist/库洛牌3D图鉴.html` 到其他文件夹使用。

## 操作

| 功能 | 操作 |
| --- | --- |
| 旋转与翻面 | 拖动旋转，双击或双点翻面。键盘可用 F 或空格键 |
| 缩放 | 滚轮、双指或加减按钮，支持 65% 至 325% |
| 放大后平移 | 按住 Shift 拖动、按住鼠标右键拖动或双指平移 |
| 复位 | R、Esc 或圆形箭头 |
| 换牌 | 左右方向键、卡牌两侧箭头、底部缩略图、滑动底部卡带。Home 和 End 跳到首尾 |
| 目录 | 点击「全部卡牌」或按 G，可搜索卡名及编号。网址末尾可添加 `#C37` 或 `#S02` |
| 档案与收藏 | 点击「卡牌档案」查看故事及集数。星标保存在当前浏览器的本地存储中，移动页面或换浏览器后可能不保留 |
| 音效 | 默认关闭，右上角扬声器可开关原创合成音效 |

## 文件与构建

模型数据源为桌面「百变小樱魔法卡 / 库洛牌3D模型 / 单张模型_GLB」。文件按需解压，最多缓存四张已解析的模型。图文整理自本地的 `sakura-research/data/cards.csv` 和 `episodes.csv`，以及 `cards/clow` 和 `cards/special`。不能确定转化集数的条目用「—」标注。配色沿用定制模型。

- 修改界面或特效后，在此目录运行 `npm install` 和 `npm run build` 更新浏览器脚本。
- 替换过 GLB 时运行 `python tools/pack_models.py`。脚本默认读桌面的建模目录，参数见 `--help`。可选安装 NumPy 以缩小体积。
- 需要重建字体子集时使用安装了 Noto Serif SC、fonttools 与 brotli 的 Windows 环境，运行 `python tools/serif.py`。
- 运行 `python tools/standalone.py` 生成内嵌全部资源的独立 HTML。可指定单个输出文件路径。
- Three.js 与字体的许可在 `assets` 下。星夜背景由内置 imagegen 生成，提示词见 [生成记录](tools/background-prompt.txt)。网页未附原作素材的发行授权。

