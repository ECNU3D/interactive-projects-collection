"""Use Python 3.10+ to validate local data and rebuild the offline reference catalog."""
from collections import Counter
import csv
import json
from pathlib import Path
from urllib.parse import urlsplit
from book import build_book

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'
EXPORT = ROOT / 'tables'
EXPORT.mkdir(exist_ok=True)


def read(k):
    return json.loads((DATA / f'{k}.json').read_text(encoding='utf-8-sig'))


def save(file, data):
    file.write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n', encoding='utf8')


def url_ok(u):
    return urlsplit(u).scheme in ('https','http') and urlsplit(u).netloc


sections = {'characters':'人物', 'mecha':'魔神', 'episodes':'分集', 'world':'世界', 'music':'音乐', 'sources':'出处'}
db = {k:read(k) for k in sections}
ep = db['episodes']
assert [e['number'] for e in ep] == list(range(1,52))
assert len({x['listen'] for x in db['music']}) == 75
assert len({x.get('cd') for x in db['music'] if 'cd' in x}) == 61
assert sum(x['status']=='官网魔神图鉴' for x in db['mecha']) == 57
for row in db['mecha']:
    for image in row.get('extraImages',[]):
        assert url_ok(image['url']) and url_ok(image['source'])

# Keep a single URL per image. Some character pairs share the same illustration.
pics = {}
for key,label in [('characters','人物设定'),('mecha','魔神设定'),('world','世界与道具'),('episodes','分集剧照')]:
    for x in db[key]:
        u = x.get('image','')
        if not u or '/chowataru/' not in u:
            continue
        if u in pics:
            entry = pics[u]
            if x['name']!=entry['name']:
                entry['name']+='、'+x['name']
            if x['jp']!=entry['jp']:
                entry['jp']+='、'+x['jp']
            entry['sources']=list(dict.fromkeys(entry['sources']+x['sources'][:1]))
            continue
        name = (f"第 {x['number']:02d} 集 · " if key=='episodes' else '') + x['name']
        pics[u] = dict(id='img-'+x['id'], name=name, jp=x['jp'], group=label, area=x.get('area',''),
                       image=u, summary=x.get('focus', x.get('imageNote','')), sources=x['sources'][:1])
for r in read('supplemental_images'):
    assert r['image'] not in pics
    pics[r['image']]=r
for r in pics.values():
    r.setdefault('relatedIds',[])
for key in ('characters','mecha','world','episodes'):
    for x in db[key]:
        links = [x.get('image')] + [e['url'] for e in x.get('extraImages',[])]
        for u in filter(None, links):
            assert u in pics, (x['id'],u)
            if x['id'] not in pics[u]['relatedIds']:
                pics[u]['relatedIds'].append(x['id'])
for r in pics.values():
    for key in ('characters','mecha'):
        for x in db[key]:
            if (x.get('modelGallery') in r['sources'] or r['jp']==x['jp']) and x['id'] not in r['relatedIds']:
                r['relatedIds'].append(x['id'])
db['images']=list(pics.values())
sections['images']='图片'
entries=[r for items in db.values() for r in items]
ids={x['id']:x for x in entries}
assert len(ids)==len(entries)
for x in entries:
    assert x['name'] and x['sources'] and all(url_ok(u) for u in x['sources']),x['id']
    if x.get('image'):assert url_ok(x['image'])
    assert all(n in range(1,52) for n in x.get('episodes',[]))
    assert all(k in ids for k in x.get('relatedIds',[]))
    assert all(k in ids and k.startswith('mech-') for k in x.get('mechaIds',[]))
    for field in ('pilotIds', 'guardianIds'):
        assert all(k in ids and k.startswith('char-') for k in x.get(field,[]))
for e in ep:
    assert len(e['mechaIds']) == len(set(e['mechaIds']))
    assert all(e['number'] in ids[m]['episodes'] for m in e['mechaIds']), e['id']
    assert all(m['id'] in e['mechaIds'] for m in db['mecha'] if e['number'] in m['episodes']),e['id']
save(DATA / 'images.json', db['images'])

# Per-episode reference map. A topic is linked if the research mentions the episode.
cross=[]
for e in ep:
    k=e['number']
    chars=[x for x in db['characters'] if k in x.get('episodes',[])]
    locs=[x for x in db['world'] if k in x.get('episodes',[])]
    cross.append(dict(number=k,name=e['name'],area=e['area'],location=e['location'],
                      focus=e['focus'],characters=[x['name'] for x in chars],
                      mecha=[ids[mid]['name'] for mid in e['mechaIds']],world=[x['name'] for x in locs],
                      characterIds=[x['id'] for x in chars],mechaIds=e['mechaIds'],worldIds=[x['id'] for x in locs],
                      image=e['image'],sources=e['sources'][:2]))
save(DATA / 'episode_links.json',cross)

labels=dict(id='编号',number='集号',name='中文索引名',jp='日文或原名',nameStatus='译名性质',area='界层或范围',group='分类',summary='摘要',
            episodes='关联集数',aliases='别名',status='资料性质',mecha='关联魔神',mechaIds='机甲编号',cv='日语声优',cvCredit='配音备注',height='身高',
            weight='体重',bloodType='血型',birthday='生日',romanization='罗马字',image='原图链接',sources='资料来源',location='场景',airDate='日本播出日期',
            focus='关键线索',opponents='对手或冲突角色原名',pilot='驾驶或操控者',pilotJp='驾驶者日文',guardian='圣神',guardianJp='圣神日文',
            skills='能力与招式',debut='初登场集',element='属性',magatamaColor='勾玉颜色',episodeNote='集数说明',imageNote='图片说明',extraImages='附加图源',
            modelGallery='模型图集',modelPhotoCount='模型图数',idea='原创设计设想',artist='表演者或数字署名',album='链接所在专辑',track='数字轨号',
            duration='数字版时长',listen='音乐平台',cd='原声CD曲序及编号',cdTitle='实体书目曲名',cdYear='CD年份',single='角色单曲',cue='选曲建议',
            relatedIds='关联编号',characters='相关人物',world='相关地点与物品',characterIds='人物编号',worldIds='世界条目编号',
            pilotIds='驾驶者编号',guardianIds='圣神编号')


def cell(v):
    if isinstance(v,list):
        if v and isinstance(v[0],dict):
            return ' | '.join(x['label']+' '+x['url'] for x in v)
        return ' | '.join(map(str,v))
    if isinstance(v,str) and v.startswith(('=','+','-','@')):
        return "'"+v
    return v


def write_csv(title, rows):
    fields=list(dict.fromkeys(k for x in rows for k in x))
    fields.sort(key=lambda k: k in ('sources','image','extraImages','listen'))
    with (EXPORT/f'{title}.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.writer(f)
        w.writerow([labels.get(k,k) for k in fields])
        w.writerows([[cell(x.get(k,'')) for k in fields] for x in rows])


for k,rows in db.items():
    write_csv(sections[k],rows)
write_csv('逐集关联表',cross)
cds=sorted([x for x in db['music'] if x.get('cd')],key=lambda x:(x['cd'][-5:],int(x['cd'].split('·')[1].split('/')[0].strip())))
write_csv('三张原声CD', [{k:t[k] for k in ('cd','cdTitle','jp','name','album','track','artist','duration','listen','sources')} for t in cds])
payload=json.dumps(db,ensure_ascii=False,separators=(',',':'))
(ROOT/'catalog.js').write_text('window.archive='+payload+';\n',encoding='utf8')
build_book()
print({k:len(v) for k,v in db.items()})
print(Counter(p['group'] for p in db['images']))
print('unique image links',len(pics),'cross references',len(cross))
