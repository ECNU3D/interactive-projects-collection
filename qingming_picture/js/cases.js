import { makeCityPuzzle } from './cityPuzzles.js';
import { makeMarketPuzzle } from './marketPuzzles.js';

// The first four stops keep their original save indices. The return journey
// continues from the completed delivery rather than invalidating older saves.
// Returning to an unfinished puzzle reproduces its initial state.
export const stops = [
  {
    kind: 'cargo',
    submit: '确认装船',
    history:
      '北宋都城汴京就是今天的河南开封。汴河把东南的粮食运进京城，岸上卸货的脚夫和水里的漕船，正是这条粮道上的人和船。',
    source: '《东京梦华录》卷一〈河道〉',
    detail: 2380,
    x: 376,
    z: -9,
    role: 'porter',
    actor: '脚夫阿满',
    greeting: '过桥请往边上让一让。我把这担米送上船，就能歇口气了。',
    after: '我在桥头等你。脚钱一到，先跟船家租一叶小舟。',
    place: '漕运码头',
    title: '两舷分粮',
    line: '“今晚阿禾就回来了。我的鲤鱼灯叫风撕破了，得靠这趟脚钱修灯。劳烦搭把手，船向左歪得厉害！”',
    instruction: '点米袋移到另一舷，使两边的分量相等。',
    hint: '最重的一袋和最轻的一袋放在同一侧，两袋加起来正好八斗。',
    prize: '装船时，每舷各载了八斗米。',
    result: '两舷平了。阿满把货单塞进你手里，店印却只剩半枚。桥头突然有人大喊，前面那艘大船要撞桥了！',
  },
  {
    kind: 'orders',
    submit: '传下号令',
    history:
      '画到虹桥，抬头看是密密的人群，低头看是一艘大船。有人在船上放倒桅杆，桥上也有人俯身张望。三道号令的次序是游戏演绎。',
    source: '故宫博物院《张择端清明上河图卷》',
    detail: 1720,
    x: 436,
    z: -3.6,
    role: 'boatman',
    actor: '老艄公',
    greeting: '站在桥上别光看人。往下瞧，走船的都得看好桅杆。',
    after: '好险！多亏你喊得及时。今晚撑船来，我替你看着桥洞。',
    place: '虹桥桥心',
    title: '桥下惊涛',
    line: '“船要撞上木拱了！绳一松，桅杆才能倒。可船要是刹不住，松绳也来不及了！”',
    instruction: '依次传下三道号令，帮船工穿过桥洞。',
    hint: '先用长篙稳住船身，再松开纤绳，最后把桅杆放低。',
    prize: '桥上接连传下三道号令。',
    result: '大船擦着桥底过去了。老艄公收起长篙，瞥见货单上的半枚印。“这印，桥东十千脚店的掌柜准认得。”',
  },
  {
    kind: 'pieces',
    submit: '核对画卷',
    history: '这幅长卷画在绢上。自右向左展卷，郊野、汴河、街市依次出现。你拼回的桥段正处在水陆交会的地方。',
    source: '故宫博物院《张择端清明上河图卷》',
    detail: 1690,
    x: 505,
    z: -10,
    role: 'merchant',
    actor: '脚店掌柜',
    greeting: '过来歇歇脚。隔着河就看得见我家那块长招牌呢。',
    after: '这半枚印记得留好。过了城门，直走就能看见孙家的彩楼。',
    place: '十千脚店',
    title: '破卷寻东家',
    line: '“是东家的印！他把收货的地方写在画背后，偏叫大雨淋散了。瞧，桥栏和屋檐还对得上。”',
    instruction: '先点一片，再点另一片交换。把四片残画拼成完整的虹桥。',
    hint: '先找河面，再顺着桥栏向两边拼。下方可展开完整参照。',
    prize: '掌柜拼回了四片残画。',
    result: '画背写着“穿城门，寻彩楼，孙羊正店收”。掌柜取来一件干衣裳。“穿上吧，别叫河风吹病了。”',
  },
  {
    kind: 'ledger',
    submit: '验单交割',
    history:
      '留心酒楼的门脸。竹木搭架、彩帛装点，宋人叫它“彩楼欢门”。张择端把这种醒目的门面和铺前小小的招牌都画进了卷里。',
    source: '《东京梦华录》卷二〈酒楼〉',
    detail: 104,
    x: 768,
    z: -9,
    role: 'keeper',
    actor: '孙家账房',
    greeting: '门前彩楼底下人多。要寻个清静，往里走。',
    after: '脚钱阿满收到了。他挑定了小舟，只等你把灯带回去。',
    place: '孙羊正店',
    title: '验单交割',
    line: '“两枚印合上了。把脚店的画片数、救船的号令数和每舷的斗数依次记上，我这就结清脚钱。”',
    instruction: '点木牌换数，从左到右填好三栏。可翻看沿途笔记。',
    hint: '脚店拼画在最后，码头装船在最先。照着沿途笔记倒过来填。',
    prize: '漕单交割，半印合全。',
    result: '脚钱够租一叶小舟了！可空船怎么认？账房想起彩楼下刚送到一批酒旗，或许能匀出几尺绢来。',
  },
  {
    kind: 'flags',
    greeting: '这十篓酒旗刚从染坊送来，路过时可千万别碰着。',
    after: '那块红绢朝灯火一照，隔着老远都看得见。',
    x: 776,
    z: -7.6,
    role: 'server',
    actor: '酒楼伙计',
    place: '孙羊彩楼',
    title: '七十二旗',
    line: '“给阿满糊灯？把旗子分好，剩下的红绢归你。京城正店七十二户，旁的酒家称脚店。每户正店一面旗，正好满十篓。”',
    instruction: '先认准收旗的店，再配满十篓。青篓装六面，朱篓装九面。',
    hint: '十个青篓只装六十面。每换一个朱篓，多出三面，离七十二还差多少？',
    submit: '交付酒旗',
    prize: '七十二户正店，青篓六、朱篓四。',
    result: '伙计扯下红绢，又摊开一张破纸。“这是阿满捞上来的灯皮。瞧这鱼鳞，像是王家刻的。”',
    history:
      '孟元老记下了东京的七十二户正店，还写到许多脚店。这里的“东京”是北宋都城开封。七十二是书里的数，装旗的篓数是游戏设定。',
    source: '《东京梦华录》卷二〈酒楼〉',
    detail: 108,
  },
  {
    kind: 'print',
    greeting: '新印的纸签摊着晾呢，揭起来要从一角下手。',
    after: '灯皮上的鱼鳞一片也没缺。两条鱼呀，还是我爹亲手刻的。',
    x: 814,
    z: 8.6,
    role: 'merchant',
    actor: '王家刻工',
    place: '王家纸马',
    title: '反字印招',
    line: '“认得，这鲤鱼是我爹刻的。先帮我把摔乱的字版理好，竖着印出『王家紙馬』，我就给你找旧版。”',
    instruction: '点木字翻面，点双箭头对调相邻两字。看右侧试印。',
    hint: '把王、家排在上，紙、馬排在下。印出来若左右颠倒，就点左边对应的木字。',
    submit: '验看印签',
    prize: '字版左右反刻，刷印落纸得正字。',
    result: '旧版上居然是两尾鱼，一尾朝东，一尾朝西。刻工说，去年订这对灯的人，常去伞下吃凉饮。',
    history:
      '画卷里有“王家纸马”的招牌。纸马是祭祀所用的纸品，宋代已有刻版印制的纸马。这里用四块可调换的字版，演示反刻正印的道理。',
    source: '王子奇《纸马略述》、画卷街市招牌',
    detail: 315,
  },
  {
    kind: 'drink',
    greeting: '走累了就来伞下坐会儿。暑天再来，我请你尝冰雪凉水。',
    after: '等阿禾回来，我给他们留两个座。还是去年坐的那一桌。',
    x: 840,
    z: -6.8,
    role: 'woman',
    actor: '饮子摊主',
    place: '香饮子摊',
    title: '暑市点饮',
    line: '“你找那对兄妹？去年六月他俩也坐这儿呢。替我把阿满和书生的旧单配好，一饮一果，铜钱刚好用尽。”',
    instruction: '按客单配饮和果，点客单可改选。价钱为游戏设定。',
    hint: '阿满要带雪字的饮品，余钱买金杏。书生要荔枝膏，果子生在水里。',
    submit: '核对客单',
    prize: '凉饮配时果，伞下歇脚。',
    result: '摊主翻过阿满的旧单，背后画着两条鱼。“阿禾寄了封信来，送信人只记得交给了卖药的那家。”',
    history:
      '画里有伞下卖饮子的摊子。孟元老回忆东京六月的市卖，列了冰雪凉水、荔枝膏、金杏、红菱等。旧单借用这份夏日食单，不能据此断定画中季节。',
    source: '《东京梦华录》卷八〈是月巷陌杂卖〉',
    detail: 476,
  },
  {
    kind: 'signs',
    greeting: '找赵家？抬头看，檐下那块横匾就是。',
    after: '阿禾托人捎了好几回话，生怕她哥收不到那封信。',
    x: 924,
    z: -8.5,
    role: 'scholar',
    actor: '赵家学徒',
    place: '赵太丞家',
    title: '循招辨铺',
    line: '“要取信，得先找对铺子。太丞是医官的称谓，沉香、檀香都是香料。王员外还留客久住。把招牌归回各家吧。”',
    instruction: '先点一块招牌，再点对应的行当。三家配齐后核对。',
    hint: '“久住”是招徕住客的字眼，赵家门口可见医药招牌。留意刘家的“沉檀”。',
    submit: '核对招牌',
    prize: '王家留宿，赵家行医，刘家售香。',
    result:
      '学徒从药柜里取出信。“哥，今夜我带着东游的鲤鱼来。你还记得西游的那一条吗？”信里夹着几页散开的画。',
    history:
      '画家常把姓氏、字号或所售货品写在铺前。卷中的“久住王员外家”招揽住客，“赵太丞家”旁另有医药招牌，刘家的招牌上能读到“沉檀”。',
    source: '香港教育局《清明上河图中的商业与服务》',
    detail: 85,
  },
  {
    kind: 'route',
    greeting: '刚才有驼队穿过这道门，等我落笔，领头的已经走远了。',
    after: '你把两张灯样对起来看，恰好拼成一幅虹桥。',
    x: 648,
    z: 4.65,
    role: 'scholar',
    actor: '写生画师',
    place: '汴京城门',
    title: '重排长卷',
    line: '“这几张画是我替阿禾画的灯样。从郊外进京，过了虹桥，才见驼队穿过城门。照展卷次序拼起来。”',
    instruction: '依次点选四幅原卷局部，从郊野排到街市。再点已选画片可撤回。',
    hint: '先看郊外疏柳，再认水上木桥。穿过高高的门楼，最后才是铺面密集的街市。',
    submit: '核对卷序',
    prize: '郊野、虹桥、城门、街市。',
    result: '画边的细线连成一尾向西的鲤鱼。画师替你描上金鳞。“快，到虹桥西岸。做灯架的师傅还在等你！”',
    history:
      '手卷沿途的景致像一段行程。汴河上的舟、城门下的驼队和街头的车马，串起了北宋都城的水陆交通。游戏地标间的距离和次序有改编。',
    source: '故宫博物院《张择端清明上河图卷》',
    detail: 520,
  },
  {
    kind: 'bridge',
    greeting: '沿河岸走几步，往桥下瞧，才看得清这道木拱。',
    after: '今晚的灯架我量了又量，放心过桥。',
    x: 383,
    z: 4.2,
    role: 'worker',
    actor: '木作师傅',
    place: '虹桥西岸',
    title: '飞虹无柱',
    line: '“灯架得从桥下过。旧记里说『其桥无柱，皆以巨木虚架，饰以丹雘』。照这句话，把桥样改对，我好定灯架的高低。”',
    instruction: '看桥样变化，选梁材、河中支承和栏杆颜色，让漕船从中间通行。',
    hint: '“巨木”说的是用材，“无柱”要让出河心航道。“丹雘”里的丹是朱红。',
    submit: '验看桥样',
    prize: '巨木飞架，水中无柱，丹色如虹。',
    result: '竹篾撑开，红绢映出一尾金鲤。阿满在船头摆好灯架。“还差三点火，劳你掌舵。阿禾的船就在桥那边！”',
    history:
      '《东京梦华录》记载汴河上有用巨木架成、河中不立柱的桥。画里的木拱也给船让出了航道。这里借书中记载辨认桥式，不据此认定桥的确切地名。',
    source: '《东京梦华录》卷一〈河道〉',
    detail: 1720,
  },
];

const numerals = '一二三四五六七八九';
const patch = (i) => `<div class="fragment" style="--offset:${i}"></div>`;

export function makePuzzle(index, root, pass, tone) {
  const current = stops[index];
  const stage = root.querySelector('.stage');
  const feedback = root.querySelector('.feedback');
  const check = root.querySelector('#check');
  const say = (s) => (feedback.textContent = s);
  root.querySelector('#hint').onclick = () => say(current.hint);
  if (current.kind === 'print' || current.kind === 'drink')
    return makeMarketPuzzle(current.kind, root, pass, tone);
  if (index >= 4) return makeCityPuzzle(current.kind, root, pass, tone);
  const numbers = [7, 1, 3, 2, 3];
  const left = new Set([0, 2, 4]);
  const commands = ['放倒桅杆', '长篙稳船', '松开纤绳'];
  const order = [];
  const pieces = [2, 0, 3, 1],
    tally = [1, 1, 1];
  let selected = null,
    show = false;
  const total = () => [...left].reduce((a, i) => a + numbers[i], 0);
  function draw() {
    check.disabled = false;
    if (index === 0) {
      const cargo = (side) =>
        numbers
          .map((n, i) =>
            left.has(i) === side
              ? `
        <button data-bag="${i}" aria-label="${n}斗，移到${side ? '右' : '左'}舷">
          <svg viewBox="0 0 48 54" aria-hidden="true"><path fill="#b4925a" d="M19 12 14 4Q19 1 24 5Q29 1 34 4L29 13Q41 22 43 40Q43 51 24 51T5 40Q7 22 19 12Z"/><path d="M17 12h15M16 15h16M11 33q0-8 9-16M19 44q11 3 18-2"/></svg>
          <span>${numerals[n - 1]}</span>
        </button>`
              : '',
          )
          .join('');
      stage.innerHTML = `<div class="cargo">
        <div><b>左舷　${total()} 斗</b><div>${cargo(true)}</div></div>
        <div><b>右舷　${16 - total()} 斗</b><div>${cargo(false)}</div></div>
      </div><div class="beam" style="transform:rotate(${(8 - total()) * 0.68}deg)"></div>`;
    } else if (index === 1) {
      stage.innerHTML = `<div class="orders">${commands.map((c, i) => `<button data-order="${i}" class="${order.includes(i) ? 'inked' : ''}"><b>${order.includes(i) ? numerals[order.indexOf(i)] : '〇'}</b>${c}</button>`).join('')}</div>`;
      say(order.length ? order.map((i) => commands[i]).join('　→　') : '再次点击可撤回号令。');
      check.disabled = order.length !== 3;
    } else if (index === 2) {
      stage.innerHTML = `<div class="pieces">${pieces.map((p, i) => `<button aria-label="残画第${i + 1}片" class="${selected === i ? 'picked' : ''}" data-piece="${i}">${patch(p)}</button>`).join('')}</div>
      <details ${show ? 'open' : ''}><summary>查看原卷局部</summary><div class="original"></div></details>`;
      stage.querySelector('details').ontoggle = (e) => (show = e.target.open);
    } else {
      stage.innerHTML = `<div class="tally">${['残画 · 片', '号令 · 道', '每舷 · 斗'].map((name, i) => `<button data-wheel="${i}" aria-label="${name}，现为${numerals[tally[i] - 1]}">${name}<b>${numerals[tally[i] - 1]}</b></button>`).join('')}</div>
        <details ${show ? 'open' : ''}><summary>翻看沿途笔记</summary>${stops
          .slice(0, 3)
          .map((c) => `<p>${c.prize}</p>`)
          .join('')}</details>`;
      stage.querySelector('details').ontoggle = (e) => (show = e.target.open);
    }
  }
  stage.onclick = (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    tone(0);
    say('');
    const { bag, order: id, piece, wheel } = button.dataset;
    if (index === 0) {
      if (!left.delete(+bag)) left.add(+bag);
    } else if (index === 1) {
      if (order.includes(+id)) order.splice(order.indexOf(+id), 1);
      else order.push(+id);
    } else if (index === 2) {
      if (selected === null) selected = +piece;
      else {
        [pieces[selected], pieces[+piece]] = [pieces[+piece], pieces[selected]];
        selected = null;
      }
    } else tally[+wheel] = (tally[+wheel] % 9) + 1;
    draw();
    stage
      .querySelector(
        '[data-' + Object.keys(button.dataset)[0] + '="' + Object.values(button.dataset)[0] + '"]',
      )
      ?.focus({ preventScroll: true });
  };
  check.onclick = () => {
    const right = [
      total() === 8,
      order.join('') === '120',
      pieces.join('') === '0123',
      tally.join('') === '438',
    ][index];
    if (right) {
      pass();
      return;
    }
    tone(-1);
    say(
      [
        '船还歪着，两边相差 ' + Math.abs(16 - 2 * total()) + ' 斗。',
        order[0] === 1 ? '纤绳还绷着，桅杆放不下来。' : '船还在往前冲，先稳住它！',
        '画中桥栏还没连起来，再看看两头。',
        '账目对不上。翻开笔记，再核一次。',
      ][index],
    );
    if (index === 1) order.length = 0;
    if (index === 1) {
      check.disabled = true;
      stage.querySelectorAll('button').forEach((b) => {
        b.classList.remove('inked');
        b.querySelector('b').textContent = '〇';
      });
    }
  };
  draw();
}
