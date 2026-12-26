# 八千米来电

用一台电台和一张地图，把暴风雪里的登山者带下山。登山者由 AI 扮演，山上发生的事由代码计算。

- 本地试玩：`node dev/server.mjs`，然后打开 http://127.0.0.1:8791/ 。模型密钥从本机文件读取，不会进入页面和安装包。
- 网址后面加 `?practice` 可以试没有 AI 时的简易应答。
- 打包：`node build.mjs`，结果在 `dist/toy`。
- 规则测试：`npm test`
- 平台环境测试：`node qa/toy-host.mjs`
- 用真实模型自动玩一整局：`node qa/play.mjs chen 1 8 6 phone`，参数依次是人物、随机种子、标位置的误差（米）、倍速、屏幕。
- 配乐的作者和授权见 `CREDITS.md`。

## AI 通话的局数

- 每局大约调用 AI 50 到 75 次。按 DeepSeek 的价格，平时约 5 到 8 分钱一局，工作日 9 点到 12 点、14 点到 18 点价格翻倍。`node qa/cost.mjs 24 think` 可以量固定对话的费用，`qa/novice.mjs` 会打印一整局的费用。
- 玩家自己打的字发送前要先过 `checkInputSafety`，没有通过或者检查不了都不会发出去，平台审核会查这一项。游戏自带的句子不用检查。
- Toy 编号是 70212288272384，地址是 https://www.bilibili.com/toy/summit-radio/index.html 。更新时用 `toy update 70212288272384 dist/toy --json`，看过预览后加 `--yes`。发布后台的「AI 接口」里要给这个 Toy 打开开关。
- `toy/quota.json` 设定每天的免费局数 `free`、关注后增加的局数 `follow`、三连后增加的局数 `triple`。`video` 填绑定视频的 BV 号，不填就不显示三连这一项。`space` 填作者的 mid，不填就不显示打开主页的按钮。
- 局数记在玩家自己的云存档里，懂技术的人可以绕过。费用上限要靠发布后台“AI 接口”里的“每 Toy 每天”次数。
- 局数用完以后仍然可以用简易应答继续玩。B 站的《Toy 开发者 FAQ》要求基础功能保持可用，并且不能把所有内容都放在关注或三连后面。
