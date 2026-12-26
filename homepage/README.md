# 量子书架互动小记

liangzishujia.cn 的首页，介绍发布在 B 站 Toy 上的作品。

- `index.html` 是页面。
- `toys.json` 是作品列表。新发布作品以后，在这里加一条，封面地址用 `toy --json mylist` 里的 `poster_url`。
- `deploy/liangzishujia.caddyfile` 放到服务器的 `/etc/caddy/Caddyfile.d/`。

服务器是阿里云上海地域的 ECS，页面文件在 `/var/www/liangzishujia`。

备案通过以后要做的事：

1. 给 `liangzishujia.cn` 和 `www` 添加解析记录，指向服务器公网 IP。
2. 在安全组里放开 80 和 443 端口。
3. 按 `deploy/liangzishujia.caddyfile` 里的说明打开 HTTPS。
4. 在 `index.html` 页脚填上备案号，删掉 `hidden`。
5. 网站开通后 30 天内做公安联网备案。
