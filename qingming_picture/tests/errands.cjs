// Shared by the standalone game and the packaged Toy in a sandboxed iframe.
const assert = require('node:assert/strict');

async function finishJourney(frame, hit, snap) {
  const step = () => frame.evaluate(() => APP.journey.step);
  const feedback = () => frame.innerText('#sheet .feedback');
  const choose = async (name, ...values) => {
    for (const v of values) await hit(`[data-${name}="${v}"]`);
  };
  const check = () => hit('#check');
  const fits = async (name) => {
    const excess = await frame.locator('#sheet').evaluate((el) => el.scrollWidth - el.clientWidth);
    assert.ok(excess <= 1, name + ' overflows the sheet by ' + excess + 'px');
  };
  async function inspectNote(n) {
    const title = await frame.locator(`[data-do="note-${n}"]`).textContent();
    await hit(`[data-do="note-${n}"]`);
    await fits('Note ' + (n + 1));
    assert.ok(title.includes(await frame.innerText('#content h2')));
    assert.ok(await frame.isVisible('.fieldNote .original'));
    assert.match(await frame.innerText('.fieldNote small'), /东京梦华录/);
    assert.doesNotMatch(await frame.innerText('#content'), /undefined|NaN/);
    await snap('note-' + (n + 1));
    await hit('[data-do=journal]');
  }

  // Players who finished the original four errands resume here.
  assert.equal(await step(), 4);
  await hit('#scroll-bar');
  assert.equal(await frame.locator('.seals .done').count(), 4);
  assert.equal(await frame.locator('.seals .now').count(), 1);
  await fits('Journal');
  await snap('journal');
  await inspectNote(0);
  await hit('[data-do=guide]');

  // For every errand, make one mistake, read the hint and recover in the same dialog.
  const rounds = [
    {
      async mistake() {
        await choose('sign', 'foot');
        for (let i = 0; i < 6; i++) await choose('basket', 0);
        for (let i = 0; i < 4; i++) await choose('basket', 1);
        await check();
      },
      solve: () => choose('sign', 'main'),
    },
    {
      async mistake() {
        await choose('swap', 0, 2);
        await check();
      },
      solve: () => choose('flip', 2, 3),
    },
    {
      async mistake() {
        assert.ok(await frame.isDisabled('#check'));
        await choose('item', 0, 2, 1, 4);
        await check();
      },
      async solve() {
        await choose('ticket', 0);
        await choose('item', 3);
      },
    },
    {
      async mistake() {
        await choose('shingle', 0);
        await choose('trade', 0);
        assert.match(await feedback(), /对不上/);
      },
      async solve() {
        for (const [sign, trade] of [1, 2, 0].entries()) {
          await choose('shingle', sign);
          await choose('trade', trade);
        }
      },
    },
    {
      async mistake() {
        await choose('scene', 0, 1, 2, 3);
        await check();
      },
      solve: () => choose('scene', 2, 0, 3, 1),
    },
    {
      mistake: check,
      solve: () => choose('bridge', 'wood', 'arch', 'red'),
    },
  ];
  for (const [i, { mistake, solve }] of rounds.entries()) {
    const n = i + 5;
    await frame.waitForSelector('#interact:visible');
    const title = await frame.evaluate(() => APP.journey.current.title);
    assert.ok((await frame.innerText('#mission')).includes(title));
    await hit('#interact');
    assert.equal(await frame.innerText('#content h2'), title);
    await fits(title);
    await snap('puzzle' + n);
    if (n > 5) {
      assert.ok(await frame.isEnabled('#insight'));
      const before = await frame.innerHTML('.stage');
      await hit('#insight');
      assert.notEqual(await frame.innerHTML('.stage'), before);
      assert.ok(await frame.isDisabled('#insight'));
      assert.ok((await feedback()).length > 5);
      assert.equal(await step(), n - 1);
      await snap('insight' + n);
      await hit('#close');
      await hit('#interact');
    } else assert.equal(await frame.locator('#insight').count(), 0);
    await mistake();
    assert.equal(await step(), n - 1);
    const error = await feedback();
    assert.ok(error.trim(), title + ' did not explain the error');
    await hit('#hint');
    const hint = await feedback();
    assert.ok(hint.trim() && hint !== error, title + ' did not offer a hint');
    await solve();
    await fits(title);
    await snap('solved' + n);
    await check();
    assert.equal(await step(), n);
    assert.ok(await frame.isVisible('.gift'));
    await hit('summary');
    assert.ok((await frame.innerText('.fieldNote p')).trim());
    assert.ok((await frame.innerText('.fieldNote small')).trim());
    if (n < 10) await hit('[data-do=guide]');
  }
  await fits('Completion');
  assert.match(await frame.innerText('#content'), /灯船已成/);
  await hit('[data-do=journal]');
  assert.equal(await frame.locator('.seals .done').count(), 10);
  await snap('complete');
  await inspectNote(9);
  assert.equal(await frame.locator('.seals .done').count(), 10);
  assert.equal(await frame.locator('.seals .now').count(), 0);
}
module.exports = { finishJourney };
