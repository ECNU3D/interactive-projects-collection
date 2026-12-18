"""Run with Python 3 to refresh the offline reader from the CSV and Markdown files."""
import csv
import html
import json
import re
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlsplit

root = Path(__file__).resolve().parent
groups = {}
records = {}
links = defaultdict(list)


def connect(a, b):
    if a not in records or b not in records:
        raise ValueError(f"Unknown record {a!r} or {b!r}")
    for src, dst in ((a, b), (b, a)):
        if dst not in links[src]:
            links[src].append(dst)


def spans(text):
    for pair in text.split('、'):
        lo, hi = (pair.split('–') + [pair])[:2]
        yield from range(int(lo), int(hi) + 1)


def inline(line):
    line = html.escape(line)
    line = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", line)
    line = re.sub(r"\[([^\]]+)\]\(\.\./data/(\w+)\.csv\)", r'<a href="#\2">\1</a>', line)
    return re.sub(r'\[([^\]]+)\]\((https?://[^ )]+)\)', r'<a target="_blank" rel="noreferrer" href="\2">\1</a>', line)


def markdown(note):
    # The included notes use ATX headings, links, blockquotes, lists and simple tables.
    blocks = []
    for section in re.split(r"\n\s*\n", note.strip()):
        lines = section.splitlines()
        if section.startswith('|'):
            table = []
            for i, line in enumerate(lines):
                if i == 1:
                    continue
                tag = 'th' if i == 0 else 'td'
                cells = [inline(x.strip()) for x in line.strip('|').split('|')]
                table.append('<tr>' + ''.join(f'<{tag}>{cell}</{tag}>' for cell in cells) + '</tr>')
            blocks.append('<div class="table"><table>' + ''.join(table) + '</table></div>')
        elif section.startswith('#'):
            n = min(len(section.split(' ')[0]), 3)
            blocks.append(f'<h{n}>' + inline(section.lstrip('# ')) + f'</h{n}>')
        elif section.startswith('- ') or re.match(r'\d+\. ', section):
            tag = 'ul' if section.startswith('- ') else 'ol'
            lines = [re.sub(r"^(?:-|\d+\.) ", '', x) for x in lines]
            blocks.append(f'<{tag}>' + ''.join(f'<li>{inline(x)}</li>' for x in lines) + f'</{tag}>')
        else:
            tag = 'blockquote' if section.startswith('>') else 'p'
            blocks.append(f'<{tag}>' + inline(section.lstrip('> ')) + f'</{tag}>')
    return '\n'.join(blocks)


for table in ('characters', 'cards', 'episodes', 'manga', 'images', 'music', 'albums', 'resources'):
    with (root / 'data' / f'{table}.csv').open(encoding='utf-8-sig', newline='') as f:
        groups[table] = list(csv.DictReader(f))
    for row in groups[table]:
        key = row.get('编号') or row['唱片编号']
        assert key and key not in records and None not in row and None not in row.values(), key
        for name, val in row.items():
            if val and name.endswith('URL'):
                parsed = urlsplit(val)
                assert parsed.scheme in ('https', 'http') and parsed.netloc, val
        records[key] = row

for ep in groups['episodes']:
    for cid in re.findall(r'[CTS]\d\d', ep['取得或转化索引']):
        connect(ep['编号'], cid)

# Selected reuses discussed in the episode descriptions. These are not acquisition records.
for cid, eps in {'C01': 'TV35 TV53', 'C03': 'TV07 TV08 TV14', 'C04': 'TV35 TV41',
                 'C05': 'TV45', 'C06': 'TV16', 'C11': 'TV11 TV21 TV51', 'C14': 'TV13 TV27 TV40',
                 'C15': 'TV20', 'C25': 'TV37', 'C27': 'TV28 TV39', 'T02': 'CC16',
                 'T03': 'CC18', 'T07': 'CC07 CC19 CC20', 'T11': 'CC15'}.items():
    for ep in eps.split():
        connect(cid, ep)

for pic in groups['images']:
    if pic['关联条目']:
        connect(pic['编号'], pic['关联条目'])
    if pic['图像类型'] == '人物介绍':
        connect(pic['编号'], {'木之本樱': 'CH001', '大道寺知世': 'CH002', '李小狼': 'CH003',
                '小可／可鲁贝洛斯': 'CH004', '木之本藤隆': 'CH009',
                '木之本桃矢': 'CH006', '月城雪兔': 'CH007'}[pic['标题']])

# Follow the look-up positions in the character table, not an exhaustive cast list.
for who in groups['characters']:
    field = who['查阅位置']
    for series, text in re.findall(r'(旧TV|透明TV|透明漫画|原作漫画新书版) ([\d、–]+)', field):
        for i in spans(text):
            connect(who['编号'], {'旧TV': 'TV', '透明TV': 'CC', '透明漫画': 'MC', '原作漫画新书版': 'M'}[series] + f'{i:02}')
    for token, target in [('电影1', 'M1'), ('电影2', 'M2'), ('短片', 'K1'), ('原作漫画新书版末卷', 'M12')]:
        if token in field:
            connect(who['编号'], target)

for ch, item in {'CH006': 'C27', 'CH002': 'C25', 'CH004': 'M070', 'CH003': 'M077',
                'CH005': 'M089', 'CH015': 'M093', 'CH039': 'M028', 'CH001': 'M082'}.items():
    connect(ch, item)
connect('CH001', 'M085')
connect('CH002', 'M023')
connect('CH002', 'M028')
connect('CH002', 'M011')

for i, cid in enumerate(['C27', 'C50', 'C49', 'S02', 'S03'], 55):
    connect('CH0' + str(i), cid)

# See notes/卡牌考据.md for the origin and limits of the manga chapter references.
clow = {'风': (1, 33), '树': (1, 42), '跳': (1, 32), '翔': (2, 32), '水': (3, 44),
        '幻': (5, 40), '花': (7, 34), '剑': (9, 30), '雷': (10, 42), '影': (10, 38),
        '镜': (12, 33), '盾': (13, 44), '迷': (15, 40), '消': (17, 36), '灯': (18, 42),
        '暗': (21, 44), '光': (21, 44), '火': (23, 28), '地': (24, 36)}
for c in groups['cards']:
    if c['编号'].startswith('T'):
        chapters = [int(n) for n in re.findall(r'第(\d+)话', c['透明牌漫画定位'])]
        prefix = 'MC'
    else:
        chapters = clow.get(c['简中名'], ())
        prefix = 'M'
    for ch in chapters:
        m = next(r for r in groups['manga'] if r['编号'][:-2] == prefix and ch in spans(r['收录话数'][1:-1]))
        connect(c['编号'], m['编号'])
    for item in groups['resources'][:12]:
        if c['图鉴URL'] == item['入口URL']:
            connect(c['编号'], item['编号'])

# Related settings and callbacks. Keep each work's continuity distinct.
for a, b in [('M2', 'CC15'), ('TV03', 'CC09'), ('TV13', 'CC11'), ('TV16', 'CC20'),
             ('TV01', 'CC18'), ('TV70', 'M2'), ('OAD', 'M12'), ('OAD', 'CC01'),
             ('TV23', 'TV37'), ('TV37', 'TV49'), ('TV25', 'TV39'), ('TV39', 'TV61')]:
    connect(a, b)

for song in groups['music']:
    connect(song['编号'], song['唱片编号'])
    for disc in song['其他收录'].split(' ｜ '):
        if disc:
            connect(song['编号'], disc.split(' #')[0].strip())

# Japanese opening, ending and selected insert songs. Do not infer cue sheets from OST titles.
for i in range(1, 71):
    for track in ([1, 8] if i <= 35 else [2, 9] if i < 46 else [2] if i == 46 else [3, 10] if i < 70 else [3]):
        connect(f'TV{i:02}', f'M{track:03}')
for i in range(1, 23):
    for track in ([4, 12] if i <= 12 else [5, 13]):
        connect(f'CC{i:02}', f'M{track:03}')
for n, episodes in {4: 'CC21', 11: 'OAD', 14: 'M1', 15: 'M2', 16: 'K1', 17: 'TV34 TV40',
                    18: 'TV37', 19: 'TV37', 20: 'TV38', 21: 'TV57', 22: 'TV68',
                    23: 'TV05 TV23 TV59', 24: 'TV37 TV49', 25: 'M2', 26: 'CC15', 27: 'CC05', 28: 'CC06'}.items():
    for ep in episodes.split():
        connect(f'M{n:03}', ep)

assert len({p['原图URL'] for p in groups['images']}) == len(groups['images'])
for ep in groups['episodes'][:92]:
    assert sum(key.startswith('P') for key in links[ep['编号']]) == 3
assert sum(len(re.findall(r'[CTS]\d\d', ep['取得或转化索引'])) for ep in groups['episodes']) == 123
for disc in groups['albums']:
    assert len(links[disc['唱片编号']]) == int(disc['索引曲数']), disc['唱片编号']
notes = {p.stem: markdown(p.read_text(encoding='utf-8-sig')) for p in sorted((root / 'notes').glob('*.md'))}
data = json.dumps(dict(groups=groups, links=links, notes=notes), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
page = root / 'index.html'
before, rest = page.read_text(encoding='utf-8').split('<script type="application/json" id="catalog">')
after = rest.split('</script>', 1)[1]
page.write_text(before + '<script type="application/json" id="catalog">' + data + '</script>' + after, encoding='utf-8')
print(len(records), 'records,', sum(map(len, links.values())) // 2, 'connections,', len(notes), 'notes')

