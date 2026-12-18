(() => {
  'use strict';

  const food = ['', ...window.JOURNEY.chapters.flatMap(c => c.food)];
  const dishes = ['', ...window.JOURNEY.chapters.map(c => c.dish)];
  const levels = [
    ['游标进入金色区时点「捞面」，成功 3 次就能起锅。', '捞面', 3],
    ['20 秒内按提示交替选出江鱼和青花椒，各 3 份。', '装篮', 6],
    ['每次翻两张牌，10 次内找齐 4 对相同食材。', '配对', 4],
    ['记住配料亮起的顺序，再依次点选。可以重看。', '入臼', 4],
    ['蒸笼冒出热气时，趁金光还在点它。收好 5 笼就过关。', '收笼', 5],
    ['按菜单从左到右的顺序，依次点选下方的 6 道菜。', '上菜', 6]
  ];

  function shuffled(items) {
    const list = [...items];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  const art = (kind, id) => `<img draggable="false" src="assets/items/${kind}-${id}.webp" alt="">`;

  window.startCookingGame = function (host, index, onWin) {
    const [rule, unit, goal] = levels[index];
    let dispose;

    function round() {
      const root = document.createElement('section');
      root.className = 'cook-game';
      root.innerHTML = `
        <div class="cg-rule">${rule}</div>
        <div class="cg-strip">
          <strong class="cg-score"></strong>
          <div class="cg-progress" aria-hidden="true">${'<i></i>'.repeat(goal)}</div>
          <span class="cg-life"></span>
        </div>
        <div class="cg-board"></div>
        <div class="cg-note" role="status"></div>
        <div class="cg-controls"></div>`;
      host.replaceChildren(root);
      const find = selector => root.querySelector(selector);
      const board = find('.cg-board');
      const control = find('.cg-controls');
      const note = find('.cg-note');
      const life = find('.cg-life');
      let progress = 0;
      let misses = 0;
      let attempts = 0;
      let done = false;
      let frame;
      const timers = new Set();
      const events = new AbortController();
      function later(fn, delay) {
        const id = setTimeout(() => {
          timers.delete(id);
          if (!done) fn();
        }, delay);
        timers.add(id);
        return id;
      }
      function stop() {
        done = true;
        events.abort();
        cancelAnimationFrame(frame);
        timers.forEach(clearTimeout);
        timers.clear();
      }
      dispose = () => {
        stop();
        root.remove();
      };
      function message(text, warning = false) {
        note.textContent = text;
        note.classList.toggle('cg-warn', warning);
      }
      function update() {
        find('.cg-score').textContent = `${unit} ${progress} / ${goal}`;
        find('.cg-progress').querySelectorAll('i').forEach((mark, i) => mark.classList.toggle('cg-full', i < progress));
        life.textContent = index === 2 ? `剩余 ${10 - attempts} 次` : `失误 ${misses} / 3`;
      }
      function success() {
        progress++;
        update();
        if (progress < goal) return false;
        stop();
        onWin();
        return true;
      }
      function action(text, fn) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'cg-action';
        button.textContent = text;
        button.addEventListener('click', fn, { signal: events.signal });
        control.replaceChildren(button);
        return button;
      }
      function fail(reason) {
        stop();
        root.classList.add('cg-failed');
        board.querySelectorAll('button').forEach(button => button.disabled = true);
        message(reason, true);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'cg-action';
        button.textContent = '再试一次';
        button.onclick = () => { if (root.parentNode === host) round(); };
        control.replaceChildren(button);
        button.focus({ preventScroll: true });
      }
      function miss(text) {
        misses++;
        update();
        if (misses === 3) {
          fail('失误已达 3 次，再试一轮吧。');
          return true;
        }
        message(text, true);
        return false;
      }
      function grid(items, cls = '', kind = 'food') {
        const group = document.createElement('div');
        group.className = 'cg-grid ' + cls;
        board.append(group);
        return items.map(id => {
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'cg-card';
          const label = kind === 'dish' ? dishes[id] : kind === 'food' ? food[id] : '蒸煮中';
          card.innerHTML = art(kind, id) + `<span>${label}</span>`;
          group.append(card);
          return card;
        });
      }
      function listen(cards, fn) {
        cards.forEach((card, i) => card.addEventListener('click', () => fn(card, i), { signal: events.signal }));
      }
      function mark(card) {
        card.disabled = true;
        card.classList.add('cg-used');
      }
      function flashError(card) {
        card.classList.add('cg-error');
        later(() => card.classList.remove('cg-error'), 380);
      }

      function noodles() {
        board.innerHTML = `<div class="cg-noodles">
          ${art('food', 2)}${art('tool', 1)}
        </div>
        <div class="cg-track" aria-hidden="true"><i></i><b></b></div>
        <div class="cg-guide"><span>偏生</span><strong>正好</strong><span>过软</span></div>`;
        const target = find('.cg-track i');
        const pointer = find('.cg-track b');
        const guide = find('.cg-guide strong');
        const centers = [50, 66, 37];
        let position, origin;
        function reset() {
          origin = performance.now();
          guide.style.left = target.style.left = centers[progress] + '%';
          position = 0;
          pointer.style.left = '0%';
        }
        function tick(t) {
          const phase = Math.max(0, t - origin) / 1750 % 2;
          position = (1 - Math.abs(phase - 1)) * 100;
          pointer.style.left = position + '%';
          frame = requestAnimationFrame(tick);
        }
        reset();
        frame = requestAnimationFrame(tick);
        message('看准金色区，面条只等你这一捞。');
        action('捞面', () => {
          const diff = position - centers[progress];
          if (Math.abs(diff) > 15) {
            miss(diff < 0 ? '还差一点火候，等游标靠近金色区。' : '面条煮软了，等游标回到金色区。');
          } else if (!success()) {
            reset();
            message('面条筋道！下一捞的金色区换位置了。');
          }
        });
      }

      function market() {
        board.innerHTML = '<div class="cg-order"><strong></strong><span></span></div>';
        const order = find('.cg-order strong');
        const clock = find('.cg-order span');
        const items = shuffled([3, 3, 3, 4, 4, 4, 7, 9]);
        const cards = grid(items);
        const next = () => progress % 2 ? 4 : 3;
        const announce = () => { order.textContent = '请选 · ' + food[next()]; };
        announce();
        clock.textContent = '20 秒';
        cards.forEach(card => card.disabled = true);
        action('开始寻鲜', () => {
          control.replaceChildren();
          cards.forEach(card => card.disabled = false);
          const end = performance.now() + 20000;
          function refresh() {
            const left = Math.max(0, Math.ceil((end - performance.now()) / 1000));
            clock.textContent = left + ' 秒';
            if (!left) fail('船要开了！下一趟再赶早些。');
            else later(refresh, 100);
          }
          refresh();
          listen(cards, (card, i) => {
            if (performance.now() >= end) return fail('时间到了，再试一次吧。');
            if (items[i] !== next()) {
              flashError(card);
              miss('篮里还缺' + food[next()] + '，看准再选。');
              return;
            }
            mark(card);
            if (!success()) {
              announce();
              message('已装篮，接下来找' + food[next()] + '。');
            }
          });
        });
      }

      function memory() {
        const items = shuffled([5, 6, 7, 8, 5, 6, 7, 8]);
        const cards = grid(items, 'cg-pairs');
        let first = -1, locked = false;
        function hide(i) {
          cards[i].classList.add('cg-hidden');
          cards[i].setAttribute('aria-label', `第 ${i + 1} 张牌`);
        }
        cards.forEach((card, i) => hide(i));
        message('先翻一张，记住它的位置。');
        listen(cards, (card, i) => {
          if (locked || first === i) return;
          card.classList.remove('cg-hidden');
          card.removeAttribute('aria-label');
          if (first === -1) {
            first = i;
            message(`还有一张${food[items[i]]}藏在哪里？`);
            return;
          }
          const prev = first;
          first = -1;
          attempts++;
          update();
          if (items[i] === items[prev]) {
            mark(cards[prev]);
            mark(card);
            if (success()) return;
            message('找对了！再翻一组。');
            if (attempts >= 10) fail('十次已用完，换副牌再来。');
          } else {
            locked = true;
            message('这两张不同，记好再翻。', true);
            later(() => {
              hide(i);
              hide(prev);
              locked = false;
              if (attempts >= 10) fail('十次已用完，换副牌再来。');
            }, 800);
          }
        });
      }

      function mortar() {
        const items = [7, 8, 4, 12];
        const sequence = shuffled([0, 1, 2, 3]);
        board.innerHTML = `<div class="cg-mortar">${art('tool', 4)}<strong>跟着茶香记顺序</strong></div>`;
        const call = find('.cg-mortar strong');
        const cards = grid(items);
        cards.forEach(card => card.disabled = true);
        function show() {
          control.replaceChildren();
          progress = 0;
          update();
          cards.forEach(card => {
            card.disabled = true;
            card.classList.remove('cg-used', 'cg-error');
          });
          message('先看一遍，等提示再动手。');
          sequence.forEach((i, step) => {
            later(() => {
              cards[i].classList.add('cg-lit');
              call.textContent = `第 ${step + 1} 味 · ${food[items[i]]}`;
            }, step * 980);
            later(() => cards[i].classList.remove('cg-lit'), step * 980 + 780);
          });
          later(() => {
            call.textContent = '轮到你了';
            message('依次点击刚才亮起的配料。');
            cards.forEach(card => card.disabled = false);
            action('重看顺序', show);
          }, sequence.length * 980);
        }
        action('开始记忆', show);
        listen(cards, (card, i) => {
          if (sequence[progress] !== i) {
            flashError(card);
            miss(`还没轮到${food[items[i]]}，再想想第 ${progress + 1} 味。`);
          } else {
            mark(card);
            if (!success()) message(`${food[items[i]]}入臼。请选第 ${progress + 1} 味。`);
          }
        });
      }

      function steamer() {
        const cards = grid([5, 5, 5], 'cg-steam', 'tool');
        cards.forEach(card => card.insertAdjacentHTML('beforeend', '<i class="cg-vapor" aria-hidden="true"></i>'));
        board.insertAdjacentHTML('beforeend', '<div class="cg-countdown"><i></i></div>');
        const bar = find('.cg-countdown i');
        const numbers = ['一', '二', '三'];
        let hot = -1, previous = -1, deadline;
        const cool = () => {
          hot = -1;
          cards.forEach((card, i) => {
            card.classList.remove('cg-lit');
            card.disabled = true;
            card.querySelector('span').textContent = numbers[i] + '号 · 蒸煮中';
          });
          bar.style.width = '100%';
        };
        function timeout() {
          cool();
          if (!miss('蒸过头了，准备接下一笼。')) later(heat, 650);
        }
        function countdown() {
          const left = deadline - performance.now();
          if (left <= 0) return timeout();
          bar.style.width = left / 25 + '%';
          frame = requestAnimationFrame(countdown);
        }
        function heat() {
          hot = shuffled([0, 1, 2]).find(i => i !== previous);
          previous = hot;
          cards.forEach(card => card.disabled = false);
          cards[hot].classList.add('cg-lit');
          cards[hot].querySelector('span').textContent = numbers[hot] + '号 · 收笼';
          message(numbers[hot] + '号笼熟了，快收！');
          deadline = performance.now() + 2500;
          countdown();
        }
        cool();
        action('开火蒸制', () => {
          control.replaceChildren();
          heat();
        });
        listen(cards, (card, i) => {
          cancelAnimationFrame(frame);
          if (performance.now() >= deadline) return timeout();
          const right = i === hot;
          cool();
          if (right) {
            if (success()) return;
            message('恰到好处，再等下一笼。');
          } else if (miss('这笼还没熟，注意金光。')) return;
          later(heat, 650);
        });
      }

      function service() {
        const menu = shuffled([1, 2, 3, 4, 5, 6]);
        board.innerHTML = `<ol class="cg-menu">${menu.map(id => `<li>${dishes[id]}</li>`).join('')}</ol>`;
        const order = find('.cg-menu').children;
        const items = [1, 2, 3, 4, 5, 6];
        const cards = grid(items, 'cg-dishes', 'dish');
        function prompt() {
          order[progress].className = 'cg-current';
          message(`第 ${progress + 1} 道，请上${dishes[menu[progress]]}。`);
        }
        prompt();
        listen(cards, (card, i) => {
          if (items[i] !== menu[progress]) {
            flashError(card);
            miss('客人正等着' + dishes[menu[progress]] + '。');
          } else {
            mark(card);
            order[progress].className = 'cg-served';
            if (!success()) prompt();
          }
        });
      }
      update();
      [noodles, market, memory, mortar, steamer, service][index]();
    }
    round();
    return () => dispose();
  };
})();

