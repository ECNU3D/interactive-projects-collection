# 小游戏接口

每集游戏必须有可变化的状态、反馈、动作和操作目标，避免单次选择问答。开场游戏目标和通关条件要明确。尽量在画面中使用对应食物图片和颜色、位置、排列、进度等视觉反馈。优先用汉字、配图、CSS 形状，不用 emoji。c 对象由主程序提供。

* c.root 为游戏专属 DOM div，已替你显示游戏外框（标题、操作规则、旁边的当前菜品大图、退出、重置、提示、分数和结局），你的区域可用宽度桌面 510–680 px 手机 298 px，高度可滚动，最好在 350 px 内。舒适大方。只在 root 内渲染，别碰全局。
* c.render(html) 替换 root 内容。c.on(fn) 每次覆盖本局前一次，在 root 内委托点击 [data-act]，传 fn(action字符串, button元素, event)，render 不会取消。也可自行在 c.root 用原生事件处理。
* c.gesture(selector, {start,move,end,cancel}) 在本局注册一次，匹配区设 touch-action:none。每次收到位置 x、y、dx、dy、相对按下时元素矩形的 u、v、el、target 和 moved。start 返回 false 可忽略本次手势。end 里先检查 moved，轻点仍由按钮处理。暂停、窗口失焦、离开或 pointercancel 会调用 cancel 清理预览。途中重绘时 el 可能已经被替换。
* c.act(key) 触发当前可用按钮，沿用原判定。c.pulse(素材编号,短句) 在备料区显示操作结果。请保留按钮和键盘路径，动画不参与计分。手势测试见 tests/season-hands-a.cjs、season-hands-b.cjs、season-hands-c.cjs。
* c.btn(action, label, style='', disabled=false) 返回按钮 HTML，label 支持 HTML，style 是 class 字符串。核心样式（主程序提供）所有按钮默认深青金边方圆角，class 'hot' 朱红色 / 'on' 金色选择 / 'done' 青绿色 / 'dim' 暗淡 / 'tile' 图标和标题上下堆叠。c.img('I001') 或 c.img('D03') 或 c.img('T01') 返回 img HTML，默认 52x52，配合 tile。c.name(id) 返回素材中文名，c.url(id) 返回图片相对路径。
* c.grid(cols,html字符串或HTML字符串数组) 等宽网格，默认 gap 6px。c.row(...htmls) 居中横排 flex wrap gap 8px。c.note(html) 居中小标题。c.bar(value,max) 金色进度条。每个组件返回 html 字符串。class="piece" 默认等宽小方格 min-height:44px 可用在任何 tag；class="lead" 居中大号金色强调字。可自行内联 CSS。
* c.msg(短反馈文字, type='') 不会挡住游戏，中性只显示，传 'good' 带正反馈音，'bad' 带失误音。c.miss(text='再试一次',cost=4) 扣分并显示 bad 反馈。c.win() 成功结算（基准100减去失误和提示扣分，主程序处理，不要自己切屏）；可选 c.win(额外要扣的整数分数，默认0)。所有游戏必须可以达到满分，同时存在失误扣分的实际可能。c.hint(字符串或返回字符串函数) 设置主程序提示按钮内容，给出本关具体解法提示。
* c.shuffle(arr) 返回打乱副本。c.rand(n) 返回随机整数 [0,n)。c.later(fn,毫秒) 和 c.every(fn,毫秒) 离开/重玩自动清除，暂停时冻结。c.sound('tap'|'sizzle'|'pour'|'flip'|'crack'|'toss'|'good'|'collect')。c.signal 作为事件的 AbortSignal，离开自动销毁。
* 为快速测试每个游戏务必设 c.solve = ()=>['1','A',...] 返回从开局开始可通关的动作数组（按 data-act 点击），允许动态计算。测试器只在开局调用一次。如果动态/指针类型无法固定序列，可内置 async c.solve=async ()=>{ await c.testClick('action');await c.wait(250); ... }，c.testClick(action) 只在测试时存在，会执行 DOM click。不能直接改游戏状态或调用 c.win() 来过测试。请勿在窗口暴露答案。可把解法函数注入写成 if(c.testing)c.solve=() => ... 。
* 统一 classic script。数据写完可先保存文件保证可加载，再逐步追加玩法；配音要用所以对白优先写好。请在提交完整对白阶段即告诉主代理。整段工作计划在约 15 分钟内完成，优先质量。
