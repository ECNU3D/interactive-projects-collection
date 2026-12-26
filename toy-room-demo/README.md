# Toy 联机房间示例

双人猜拳，用来演示 B站 Toy 怎么接自己的联机服务器。一个人创建房间，另一个人输入四位房间号加入，先赢三回合的人获胜。

## 本机试玩

需要 Node.js 20.19 或更高版本。

```
npm install
npm run dev
```

用两个浏览器标签页打开 http://localhost:8790 ，分别点“开始联机”就可以对战。本机模式允许不登录，只能在这台电脑上访问。

运行测试：`npm test`

## 文件说明

| 文件 | 内容 |
| --- | --- |
| `server/room.js` | 房间和猜拳规则。换成别的游戏时主要改这个文件 |
| `server/server.js` | 连接、登录、断线重连、房间管理和频率限制 |
| `server/identity.js` | 验证 B站的身份令牌 |
| `server/main.js` | 正式运行的入口 |
| `server/dev.js` | 本机试玩的入口 |
| `toy/` | 上传到 Toy 平台的网页 |
| `deploy/` | 服务器上的 Caddy 和 systemd 配置 |

## 实现方式

- 出拳、计分、倒计时和胜负都由服务器计算，网页只负责显示和发送操作。
- 对手出拳后，服务器只告诉你他已经出拳，两个人都出完才公布内容。
- 每人每局累计可以掉线 30 秒，掉线期间倒计时暂停。刷新页面或短暂断网后会自动回到原来的对局。
- 玩家身份用 `toy.getIdentityToken()` 取得，由服务器验证签名、签发者、Toy ID 和有效期。
- 名字由服务器随机生成。网页传来的昵称可以伪造，直接展示给别人会有内容风险。
- 房间只保存在内存里，服务器重启后正在进行的对局会丢失。只能运行一个服务器进程。

## 部署到服务器

2026 年 12 月 24 日已经部署到 `toy.tony-ai.cn`，程序在 `/opt/toy-room-demo`，服务名是 `toy-room`。服务器上现在跑的还是旧版本，配置项叫 `TOY_ID`，填的是 0，会拒绝所有登录。新版本的配置项叫 `TOY_IDS`，可以填多个 Toy ID，用逗号分开，不同 Toy 的玩家不会进到同一个房间。

拿到真实的 Toy ID 后，在服务器上修改 `/etc/systemd/system/toy-room.service` 里的 `TOY_IDS`，然后运行：

```
sudo systemctl daemon-reload
sudo systemctl restart toy-room
```

重新部署到另一台服务器的步骤：

1. 给域名添加 A 记录，指向服务器的公网 IP。
2. 在 Toy 创作者设置里申请“外部服务访问”，主机名和这个域名完全一致。
3. 把 `server/`、`package.json` 和 `package-lock.json` 放到 `/opt/toy-room-demo`，在那里运行 `sudo npm ci --omit=dev`。
4. 在 `deploy/toy-room.service` 里填好 `TOY_IDS`，放到 `/etc/systemd/system/`，然后运行 `sudo systemctl daemon-reload` 和 `sudo systemctl enable --now toy-room`。
5. 把 `deploy/toy.caddyfile` 放到 `/etc/caddy/Caddyfile.d/`，运行 `sudo caddy validate --config /etc/caddy/Caddyfile`，通过后运行 `sudo systemctl reload caddy`。
6. 打开 `https://toy.tony-ai.cn/healthz`，看到 `"ok":true` 说明服务器已经正常运行。
7. 把 `toy/` 目录发布到 Toy 平台。

查看日志：`sudo journalctl -u toy-room -n 50`

如果换域名，需要同时修改 `toy/app.js` 里的 `SERVER` 和 `deploy/toy.caddyfile`。

## 上线前需要确认的问题

- `ALLOWED_ORIGINS` 填的是目前看到的 Toy 内容页来源。如果 Toy 里一直连不上，先查看服务器日志里有没有“拒绝了来源不在名单里的连接”。
- 身份令牌和 B站 App 内的表现需要用真实的 Toy 测试，本机测不到。
