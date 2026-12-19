"""把 星之封印·星灵觉醒.html 拆成 Toy 平台可发布的目录（入口 index.html 需小于 1MB）。

做法：
- <style> 里的 base64 图片、字体存成 assets/ 下的独立文件，样式写成 style-<hash>.css；
- 第一段 <script>（CLOW_CARDS 卡牌数据）里的 base64 卡图存成 assets/cards/ 下的 webp/jpg，
  脚本写成 cards-<hash>.js，卡图地址改成相对路径；
- 第二段（CLOW_MESH 模型数据）、第三段（游戏主逻辑）原样写成独立 .js；
- 加入 Toy SDK 和 toy-adapt.js（横屏、安全区适配）。
最后把拆出去的内容按顺序拼回原文，与原 HTML 逐字比对，保证拆分没有改动任何内容。

用法：python build_toy.py [源HTML] [输出目录]
"""
import base64
import hashlib
import os
import re
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '星之封印·星灵觉醒.html')
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, 'dist')

EXT = {'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg',
       'image/svg+xml': 'svg', 'font/woff2': 'woff2'}
DATA_RE = re.compile(r'data:([a-z]+/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)')


def h8(b):
    return hashlib.sha1(b).hexdigest()[:8]


def write(rel, data):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'wb') as f:
        f.write(data)


def extract(text, subdir, prefix, restore):
    """把 text 里的 base64 data URI 换成相对路径，返回新文本。restore 记录 (路径, 原 URI) 以便校验。"""
    n = [0]

    def rep(m):
        n[0] += 1
        raw = base64.b64decode(m.group(2), validate=True)
        if base64.b64encode(raw).decode() != m.group(2):
            raise SystemExit('base64 不是规范编码，无法保证还原：' + m.group(0)[:60])
        rel = '%s/%s-%02d-%s.%s' % (subdir, prefix, n[0], h8(raw), EXT[m.group(1)])
        write(rel, raw)
        restore.append((rel, m.group(0)))
        return rel

    return DATA_RE.sub(rep, text)


def main():
    src = open(SRC, encoding='utf-8', newline='').read()
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)

    head_open = src.index('<style>')
    style_end = src.index('</style>')
    css = src[head_open + len('<style>'):style_end]

    # 三段 <script>
    scripts = []
    pos = style_end
    for _ in range(3):
        a = src.index('<script>', pos)
        b = src.index('</script>', a)
        scripts.append((a, b))
        pos = b + len('</script>')
    if src.find('<script', pos) != -1:
        raise SystemExit('发现第四段 <script>，脚本需要更新')

    head = src[:head_open]                                  # doctype ... <title>
    between_style_body = src[style_end + len('</style>'):scripts[0][0]]   # </head><body>...<div id=game>
    gaps = [src[scripts[i][1] + 9:scripts[i + 1][0]] for i in range(2)]
    tail = src[scripts[2][1] + 9:]                          # 字体许可注释 + </body></html>
    bodies = [src[a + len('<script>'):b] for a, b in scripts]
    if any(g.strip() for g in gaps):
        raise SystemExit('脚本之间有其他内容，脚本需要更新')

    restore = []
    css_out = extract(css, 'assets', 'bg', restore)
    cards_out = extract(bodies[0], 'assets/cards', 'card', restore)
    if DATA_RE.search(bodies[1]) or DATA_RE.search(bodies[2]):
        raise SystemExit('模型数据或主逻辑里也有 base64 data URI，脚本需要更新')

    files = {}
    for name, text in [('style', css_out), ('cards', cards_out), ('mesh', bodies[1]), ('game', bodies[2])]:
        data = text.encode('utf-8')
        ext = 'css' if name == 'style' else 'js'
        rel = '%s-%s.%s' % (name, h8(data), ext)
        write(rel, data)
        files[name] = rel
    adapt = open(os.path.join(HERE, 'toy-adapt.js'), 'rb').read()
    files['adapt'] = 'toy-adapt-%s.js' % h8(adapt)
    write(files['adapt'], adapt)

    # 校验：按原顺序拼回，应与源文件完全一致
    def back(text):
        for rel, uri in restore:
            text = text.replace(rel, uri)
        return text
    rebuilt = (head + '<style>' + back(css_out) + '</style>' + between_style_body
               + '<script>' + back(cards_out) + '</script>' + gaps[0]
               + '<script>' + bodies[1] + '</script>' + gaps[1]
               + '<script>' + bodies[2] + '</script>' + tail)
    if rebuilt != src:
        raise SystemExit('还原校验失败：拆分后的内容与原文件不一致')

    index = (head.replace('<title>', '<meta name="screen-orientation" content="landscape">\n'
                          '<meta name="x5-orientation" content="landscape">\n<title>', 1)
             + '<link rel="stylesheet" href="%s">\n' % files['style']
             + '<script src="//s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js"></script>\n'
             + between_style_body.lstrip('\n')
             + '<script src="%s"></script>\n' % files['cards']
             + '<script src="%s"></script>\n' % files['mesh']
             + '<script src="%s"></script>\n' % files['game']
             + '<script src="%s"></script>\n' % files['adapt']
             + tail.lstrip('\n'))
    write('index.html', index.encode('utf-8'))

    total = 0
    count = 0
    for root, _, names in os.walk(OUT):
        for nm in names:
            total += os.path.getsize(os.path.join(root, nm))
            count += 1
    print('还原校验通过；拆出 %d 个 base64 资源' % len(restore))
    print('index.html %.1f KB；共 %d 个文件，%.1f MB' % (
        os.path.getsize(os.path.join(OUT, 'index.html')) / 1024, count, total / 1048576))


if __name__ == '__main__':
    main()
