'use strict';

// Run with Node and Playwright plus a local Chrome installation.
// node chuka-1997/tests/review.cjs [--mobile]
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(require.resolve('playwright', {
  paths: [__dirname, process.cwd(), path.resolve(__dirname, '../../tiangong')]
}));

const mobile = process.argv.includes('--mobile');
const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };
const url = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const kinds = ['people', 'dishes', 'tools'];
const names = { episodes: '分集', people: '人物', dishes: '料理', tools: '厨具' };

async function run(browser) {
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, acceptDownloads: true });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', r => {
    if (!r.failure()?.errorText.includes('ERR_ABORTED')) errors.push(r.url() + ' ' + r.failure()?.errorText);
  });
  const el = selector => page.locator(selector);
  const click = selector => mobile ? el(selector).tap() : el(selector).click();
  const cmd = (value, parent = '') => click(parent + ' [data-cmd="' + value + '"]');
  const grid = () => el('#grid .card').evaluateAll(cards => cards.map(a => a.dataset.cmd.slice(5)));
  const checkGrid = async expected => assert.deepEqual((await grid()).sort(), [...expected].sort());
  const search = q => el('#search input').fill(q);
  const group = value => cmd('group:' + value, '#filters');
  const tab = async key => {
    await click('nav a[href="#' + key + '"]');
    await el('#library.' + key).waitFor();
    assert.equal(await el('#search input').inputValue(), '');
    assert.equal(await el('#status').inputValue(), '-1');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      key + ' page is wider than viewport');
  };
  const close = async () => {
    await cmd('exit', '.dialog-tools');
    await el('#dialog-title').waitFor({state:'detached'});
  };
  const opened = async id => assert.equal(await el('#dialog[open] .opinion').getAttribute('data-id'), id);
  const zoom = async (value, parent) => {
    await cmd(value, parent);
    await el('#viewer[open] img').evaluate(img => img.decode());
    await cmd('unzoom', '#viewer');
    await el('#viewer img').waitFor({state:'detached'});
  };

  await page.goto(url);
  const { episodes, people, dishes, tools, stills } = await page.evaluate(() => ({
    episodes: [...EP1, ...EP2], people: CAST, dishes: PLATES, tools: RELICS, stills: STILLS
  }));
  const data = { episodes, people, dishes, tools };
  const all = Object.entries(data).flatMap(([key, arr]) => arr.map((item, i) => ({
    ...item, name: item.name || item.title, id: key + '-' + (i + 1), key,
    refs: key === 'episodes' ? [item.n] : episodes.filter(e => e[key].includes(item.name)).map(e => e.n)
  })));
  const pick = (k, test = () => true) => all.filter(a => a.key === k && test(a)).map(a => a.id);
  const idFor = (k, n) => {
    const ids = pick(k, a => a.name === n);
    assert.equal(ids.length, 1, 'Missing or ambiguous entry ' + k + ' ' + n);
    return ids[0];
  };
  assert.equal(episodes.length, 52);
  assert.equal(stills.length, 52);
  assert.equal(tools.length, 8);
  assert.deepEqual(tools.filter(t => t.acquired).map(t => t.name), ['永灵刀','转龙壶','魔圣铜器']);
  assert.deepEqual(all.filter(a => a.key === 'tools').map(a => a.refs),
    [[29,30,31,32,33,49,52], [45,49,52], [47,48,49,52], [], [], [], [], []]);
  for (const a of all) assert(a.refs.length || (a.key === 'tools' && !a.acquired), 'Orphan ' + a.name);
  for (const [i, ep] of episodes.entries()) {
    assert.equal(ep.n, i + 1);
    assert.equal(stills[i].n, ep.n);
    assert.match(ep.sources[0], /^https:\/\/www\.youtube\.com\/watch\?v=/);
    for (const k of kinds) ep[k].forEach(n => idFor(k, n));
  }

  const files = [...new Set(['assets/logo.png','assets/official.jpg','assets/banner.jpg',
    ...stills.map(s => s.src), ...all.flatMap(a => [a.image, a.alt?.image]).filter(Boolean)])];
  const failed = await page.evaluate(async sources => {
    const failures = [];
    await Promise.all(sources.map(async src => {
      const img = new Image();
      img.src = src;
      try { await img.decode(); } catch { failures.push(src); }
    }));
    return failures;
  }, files);
  assert.deepEqual(failed, []);
  assert.deepEqual(errors, []);
  console.log('Decoded ' + files.length + ' local image files.');
  await zoom('hero', '#cover');
  await cmd('sources', '#cover');
  assert.equal(await el('#dialog-title').textContent(), '版本与来源');
  assert(await el('#dialog .links a').count() >= 4);
  await close();

  // Exercise all detail panels in their unfiltered sequence. Real pointer
  // and keyboard navigation are tested separately below.
  for (const key of Object.keys(data)) {
    if (key !== 'episodes') await tab(key);
    await checkGrid(pick(key));
    await cmd('open:' + key + '-1', '#grid');
    const panels = await page.evaluate(() => {
      const box = document.querySelector('#dialog');
      const result = [];
      const attrs = (selector, attr) => Array.from(box.querySelectorAll(selector), e => e.getAttribute(attr));
      for (let i = 0; i < 250; i++) {
        result.push({
          id: box.querySelector('.opinion').dataset.id,
          title: box.querySelector('h2').textContent,
          desc: box.querySelector('.copy p').textContent,
          tags: attrs('.copy .tag', 'data-cmd').map(s => s.slice(5)),
          sources: attrs('.links a', 'href'),
          pics: attrs('figure img', 'src'),
          credits: attrs('figcaption a', 'href'),
          overflow: box.scrollWidth - box.clientWidth
        });
        const next = box.querySelector('.step > button:last-child[data-cmd^="step:"]');
        if (!next) break;
        next.click();
      }
      return result;
    });
    const expected = all.filter(a => a.key === key);
    assert.equal(panels.length, expected.length);
    for (const [i, a] of expected.entries()) {
      const p = panels[i], ep = key === 'episodes';
      assert.equal(p.id, a.id);
      assert.equal(p.title, a.name);
      assert.equal(p.desc, ep ? a.summary : a.desc);
      assert(p.overflow < 2, p.id + ' dialog horizontal overflow ' + p.overflow);
      const tags = ep ? kinds.flatMap(k => a[k].map(name => idFor(k, name))) : a.refs.map(n => 'episodes-' + n);
      if (key === 'people') tags.push(...pick('dishes', d => d.chef.split('、').includes(a.name)));
      if (key === 'dishes') tags.push(...a.chef.split('、').flatMap(n => pick('people', c => c.name === n)));
      assert.deepEqual(p.tags, tags, a.id + ' links');
      if (ep) assert.deepEqual(p.sources, [...new Set(a.sources)]);
      const media = ep ? [{image:stills[i].src, imageSource:stills[i].url}] : [a, a.alt].filter(m => m?.image);
      assert.deepEqual(p.pics, media.map(m => m.image), a.id + ' images');
      assert.deepEqual(p.credits, media.map(m => m.imageSource), a.id + ' image credits');
    }
    await close();
    console.log(key + ': checked ' + panels.length + ' detail panels and cross-links.');
  }
  await group('本版已取得');
  await checkGrid(pick('tools', t => t.acquired));
  await search('第 45 集');
  await checkGrid([idFor('tools','转龙壶')]);
  await search('');
  await group('系列补遗');
  await checkGrid(pick('tools', t => !t.acquired));

  for (const k of ['people','dishes']) {
    await tab(k);
    if (k === 'people') {
      assert(people.every(a => a.image && a.imageSource && a.imageUrl));
      for (const g of ['同行五人','剧情人物','场景配角','有补图']) {
        await group(g);
        await checkGrid(pick(k, a => g==='有补图' ? a.alt : a.group===g));
      }
    } else {
      await group('有成菜图');
      await checkGrid(pick(k, a => a.image));
      await group('文字资料');
      await checkGrid(pick(k, a => !a.image));
      await group('宴席与题目');
      await checkGrid(pick(k, a => a.type !== '料理'));
    }
    await group('全部');
    await search(k === 'people' ? '刘昂星' : '昇龙饺子');
    assert((await grid()).includes(idFor(k, k === 'people' ? '小当家' : '升龙饺子')));
    await search('EP01');
    await checkGrid(pick(k, a => a.refs.includes(1)));
  }

  await tab('episodes');
  await cmd('mode:list');
  assert.equal(await el('#grid').getAttribute('class'), 'list');
  await cmd('mode:grid');
  for (const [i, [start, end]] of [[1,8],[9,14],[15,20],[21,28],[29,33],[34,45],[46,52]].entries()) {
    const filter = el('#filters .filter').nth(i + 1);
    await filter.click();
    await checkGrid(pick('episodes', a => a.n >= start && a.n <= end));
  }
  await search('第 52 集');
  await checkGrid(['episodes-52']);
  await search('不存在的食材名');
  await checkGrid([]);
  await cmd('clear');
  await checkGrid(pick('episodes'));
  await group('永灵刀之争');
  await cmd('open:episodes-29', '#grid');
  await page.keyboard.press('ArrowRight');
  await opened('episodes-30');
  await page.keyboard.press('ArrowLeft');
  await opened('episodes-29');
  await cmd('open:tools-1', '.copy');
  await opened('tools-1');
  await cmd('open:episodes-33', '.copy');
  await opened('episodes-33');
  await cmd('back');
  await opened('tools-1');
  await cmd('back');
  await opened('episodes-29');
  await close();
  await group('全部');

  const note = '核对第 2 集 <示例> & "异名"\n第二行';
  await cmd('open:episodes-1', '#cover');
  await zoom('zoom:episodes-1', '#dialog');
  for (const [k, name] of [['people','小当家'],['dishes','黄金炒饭']]) {
    const id = idFor(k, name);
    await cmd('open:' + id, '.copy');
    await opened(id);
    await cmd('back');
    await opened('episodes-1');
  }
  await cmd('status:1');
  await cmd('step:episodes-2');
  await el('#dialog textarea').fill(note);
  await page.keyboard.press('ArrowLeft');
  await opened('episodes-2');
  await cmd('status:2');
  await close();
  await page.reload();
  assert.equal(await el('#cover .primary').getAttribute('data-cmd'), 'open:episodes-3');
  for (const [value, ids] of [['1',['episodes-1']],['2',['episodes-2']],['0',pick('episodes', a => a.n > 2)]]) {
    await el('#status').selectOption(value);
    await checkGrid(ids);
  }
  await click('#review');
  assert.equal(await el('.queue button').count(), all.length);
  await el('#category').selectOption('episodes');
  assert.equal(await el('.queue button').count(), 52);
  await cmd('queue:2');
  assert.equal(await el('.queue button').count(), 1);
  await cmd('open:episodes-2', '.queue');
  assert.equal(await el('#dialog textarea').inputValue(), note);
  assert.equal(await el('.quick .active').textContent(), '需修改');
  await cmd('back');
  const downloaded = page.waitForEvent('download');
  await cmd('export');
  const file = await downloaded;
  const report = JSON.parse(await fs.readFile(await file.path(), 'utf8'));
  assert.equal(report.total, all.length);
  assert.equal(report.reviewed, 2);
  assert.deepEqual(report.entries, all.map((a, i) => ({
    id: a.id, type:names[a.key], name:a.name, episodes:a.refs,
    status:i === 0 ? '已通过' : i === 1 ? '需修改' : '待审核', note:i === 1 ? note : ''
  })));
  await close();
  assert.deepEqual(errors, []);
  console.log('PASS ' + viewport.width + 'px: ' + all.length + ' entries, filtering, navigation, saved review and full JSON export.');
}
(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  try { await run(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
