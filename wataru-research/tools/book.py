"""Render the local research notes, then create the single-file reading copy."""
from pathlib import Path
from html import escape
import base64
import re
import json

ROOT = Path(__file__).resolve().parents[1]


def inline(text):
    def as_link(match):
        title, url = match.groups()
        if not url.startswith(('https://','http://')):
            return title
        return f'<a rel="noreferrer noopener" target="_blank" href="{url}">{title}</a>'
    text = escape(text, quote=True)
    text = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', as_link, text)
    text = re.sub(r'\*\*([^*]+)\*\*', r'<b>\1</b>', text)
    return re.sub(r'\x60([^\x60]+)\x60', r'<code>\1</code>', text)


def render(file):
    output=[]
    table=False
    for line in file.read_text(encoding='utf-8-sig').splitlines()+['']:
        line=line.strip()
        if line.startswith('|'):
            if re.fullmatch(r'[\s|:\-]+',line):
                continue
            tag='td' if table else 'th'
            if not table:
                output.append('<div class="scroll"><table>')
                table=True
            output.append('<tr>'+''.join(f'<{tag}>{inline(c.strip())}</{tag}>' for c in line.strip('|').split('|'))+'</tr>')
            continue
        if table:
            table=False
            output.append('</table></div>')
        if not line:
            continue
        if line.startswith('#'):
            tag='h2' if line.startswith('# ') else 'h3' if line.startswith('## ') else 'h4'
            line=line.lstrip('# ')
        else:
            tag='p'
            if line.startswith('- '):
                line='• '+line[2:]
        output.append(f'<{tag}>{inline(line)}</{tag}>')
    return '\n'.join(output)


def build_book():
    keys=['世界与主线','人物考据','魔神考据','音乐与唱片','游戏前期参考']
    notes={k:render(ROOT/'notes'/(k+'.md')) for k in keys}
    (ROOT/'guide.js').write_text('window.guides='+json.dumps(notes,ensure_ascii=False)+';\n',encoding='utf8')
    page=(ROOT/'index.html').read_text(encoding='utf8')
    style=(ROOT/'archive.css').read_text(encoding='utf8')
    svg=base64.b64encode((ROOT/'sky.svg').read_bytes()).decode('ascii')
    style=style.replace('url(sky.svg)','url(data:image/svg+xml;base64,'+svg+')')
    page=page.replace('<link rel="stylesheet" href="archive.css">','<style>'+style+'</style>')
    page=page.replace('href="./index.html"','href="#"')
    scripts=[]
    for f in ('catalog.js','guide.js','archive.js'):
        page=page.replace(f'<script defer src="{f}"></script>','')
        source=(ROOT/f).read_text(encoding='utf8').replace('</script',r'<\/script')
        scripts.append('<script>'+source+'</script>')
    page=page.replace('</body>','\n'.join(scripts)+'\n</body>')
    (ROOT/'神龙斗士资料馆.html').write_text(page,encoding='utf8')


if __name__=='__main__':
    build_book()
