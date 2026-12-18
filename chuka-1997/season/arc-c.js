// 楼麟舰、九华山和御前对决。对白按分集稿改编，互动目标只在本局生效。
(() => {
'use strict';
const games = {};
const cast = (n,dish,task,rule,before,choices,mid,after) => ({
  n,dish,task,rule,before,choices:choices.map(([label,...lines])=>({label,lines})),mid,after,
  game: c => games[n](c)
});
const episodes = [
cast(36,'D51','瓜盅凝露','轮换瓜盅，让三层汤都凝到金线。冰镇降两格，回温升一格，转盅会交换内外层。',[
 ['骆可','拿整鸡的精华熬这一碗顶汤，诸位趁热喝。'],
 ['四郎','连碗底都见了！阿Q，你怎么抱了个哈密瓜上来？'],
 ['阿Q','别急，一桌好菜，这才第一道。']
],[
 ['听听瓜里的动静',['嘟嘟','我轻轻晃了晃，怎么听不见一点水声？'],['阿Q','嘿嘿，你再摸摸瓜皮。']],
 ['看看评审的脸色',['小当家','热汤下肚，几位大人额头上都冒汗了。'],['阿Q','那就该给他们来点凉的了。']]
],[
 ['嘟嘟','哎呀，手滑了！我的天，瓜都翻了，汤呢？'],
 ['小当家','汤还在里面呢！甲鱼汤冷透了，能凝成一整块。'],
 ['阿Q','得让里外都凉透，入口又要轻轻一碰就化开。']
],[
 ['胡盟主','好个弹跳甲鱼汤！嘴里一凉，倒想再尝点东西了。'],
 ['张总管','头一场，阿Q胜！接下来比点心。'],
 ['解师傅','面点王罗根，等你这双手，可等得我好苦啊！']
]),
cast(37,'D54','四神归位','把正中的包子拖入同色蒸笼，也可左右转动箭头再点入笼。四方各收两只就能开蒸。',[
 ['张总管','飞镖落定，第二场的题目是包子！'],
 ['罗根','小伙子，你可知道，这团老面有多少岁了？'],
 ['解师傅','瞧你这副宝贝样，莫非它比你还年长？']
],[
 ['追问老面的来历',['罗根','蜀汉年间传下来的。白罗家一代代喂养，已经一千六百年了。'],['四郎','那么多年，顿顿都得喂它吃面？']],
 ['靠近闻闻面香',['小当家','还没上笼，就有这样深的香气！'],['罗根','这团蜀汉老面，白罗家足足养了一千六百年。']]
],[
 ['罗根','海味入馅，分作青、白、朱、黑四色，请四方神灵镇守蒸笼。'],
 ['嘟嘟','青龙在东，白虎在西。南边是朱雀，北边是玄武。'],
 ['小当家','一笼八宝，四方各一对，少了哪个都不成。']
],[
 ['四郎','解师傅！人家的笼屉都冒烟了，你那团面还没发！'],
 ['解师傅','正好，这张皮包起牛排才有意思。给我起油锅！'],
 ['罗根','一边蒸，一边炸。好，就让他们一块儿上桌吧！']
]),
cast(38,'D55','开口笑合奏','看包子依次亮起，按同样的顺序回敲。每轮多一个音，忘了可以重听。共三轮。',[
 ['罗根','开笼！四神海鲜八宝包子，请诸位品尝。'],
 ['何会长','海鲜的甘甜全裹在面香里。我都舍不得咽下去了。'],
 ['解师傅','我的包子着急了。听，它要自己打招呼呢！']
],[
 ['凑近盘子听',['四郎','哈，哈！谁跟我一块儿笑？'],['小当家','声音从那道弯弯的裂口里传出来了！']],
 ['看看包子馅',['嘟嘟','切细的牛排和冬粉，怎么在里头蹦来蹦去的？'],['解师傅','这下知道我干吗非要用油炸了吧！']]
],[
 ['解师傅','热气一顶，包子咧嘴，里面的馅儿跟着一颤。'],
 ['小当家','左边这个先开口，右边那个接上了。四郎，你也跟一遍！']
],[
 ['胡盟主','哈哈哈！菜还没入口，我的肚子先笑疼了！'],
 ['解师傅','吃个点心，能从这头笑到那头，才叫黄金开口笑！'],
 ['张总管','一头是老面的奇香，一头是满堂的笑声。诸位，请投票！']
]),
cast(39,'D56','七星薄片','七片中只有一片偏厚。先称两组三片。若一盘更重，从这盘中再选两片比轻重。最后点出厚片修薄。',[
 ['张总管','罗根，零票。解师傅，也是零票！'],
 ['胡盟主','投给哪一边，都得叫另一位输。我们实在下不了这个手。'],
 ['罗根','解师傅，老夫今日离开黑暗料理界。十年之后，再来讨教！']
],[
 ['替老师傅送行',['解师傅','十年就十年！老爷子，可得把那团老面养好了。']],
 ['迎下一位出场',['小当家','头场胜，第二场平。雷恩，第三场交给你了。']]
],[
 ['向恩','雷恩，还认得我吗？这回由我来做你的对手。'],
 ['雷恩','既然找上了我，那就先看看这条墨鱼。'],
 ['嘟嘟','片薄得透光，摞在一起还得像一整条。每片都要一样宽！']
],[
 ['雷恩','七星破军生墨鱼片，献丑了。'],
 ['向恩','好手艺。那就请你也认认我带来的这一套。'],
 ['雷恩','七星刀？怎么会有第二套？罗歇他……']
]),
cast(40,'D57','蟹斗分金','端起一只蟹斗，把里面的馅顺时针逐只分下去，每只一勺。让六只蟹斗同样满。',[
 ['向恩','铸刀师罗歇，你可还记得他最后的模样？'],
 ['雷恩','那一天，是我害了他。我还有什么资格站在这里？'],
 ['四郎','雷恩的手，怎么连一只蟹壳都捧不稳了？']
],[
 ['请他看看上海蟹',['小当家','雷恩，你瞧，这些上海蟹还等着你呢。你答应过要珍惜每一样食材。']],
 ['唤回厨师的约定',['小当家','你告诉过我的话，我都记着。厨师能做的，就是把眼前的料理做好。']]
],[
 ['雷恩','对。我要用这双手，把它们的滋味留到最后。'],
 ['小当家','蟹肉和蟹黄都拆好了，装回壳里吧。'],
 ['雷恩','把馅儿分匀，同下油锅，才好同时酥脆。']
],[
 ['雷恩','薄薄一层面包糠，封住壳里的鲜味。炸蟹斗，完成！'],
 ['向恩','我这盘是蟹肉蛋。不过开席之前，诸位得先答应我两件事。'],
 ['解师傅','奇了，尝个蟹肉蛋，还要先讲条件？']
]),
cast(41,'D58','消失的蟹香','安排两次对照品尝。用样勺标出蟹斗放在不同顺序时，模拟味觉表还能尝出的鲜味。',[
 ['向恩','各位都按说好的尝过了。现在，请给炸蟹斗打分吧。'],
 ['何会长','壳是酥的，偏偏这蟹味，怎么淡得叫人失望？'],
 ['张总管','第三场，向恩胜！']
],[
 ['回想先吃了什么',['解师傅','先吃了她的蟹肉蛋，再尝雷恩的蟹斗。她早就算好了这个次序。']],
 ['查看剩下的蟹斗',['小当家','我刚尝过，明明鲜味十足。问题一定出在尝菜的人身上！']]
],[
 ['解师傅','舌头也会累。同样的鲜味，连着尝上几回就越来越不灵了。'],
 ['小当家','拿一样的蟹斗试两回。换个顺序，就知道她在打什么主意了。']
],[
 ['向恩','这一局已经判了！雷恩，把你的七星刀交出来！'],
 ['解师傅','我明白了！你从一开始，盯的就是他那套刀。'],
 ['向恩','没错。再告诉你一件事，真正害死罗歇的人，是我！'],
 ['雷恩','两套刀相碰的那一刻，我看见了罗歇。他终于听见我的道歉了。']
]),
cast(42,'D59','金丝绕豆','从发亮的黄豆起笔，沿金丝一路拖动，也可以逐个点豆。每根丝只能走一次，走错可退一步。',[
 ['绍安','最后一场，总算又轮到咱们两个了。小师弟。'],
 ['小当家','绍安！当年在菊下楼，我们比的是麻婆豆腐。今天就再比豆腐！'],
 ['张总管','准了。两边都得从黄豆开始，亲手把豆腐做出来。']
],[
 ['先去看泡豆盆',['嘟嘟','昨天还好好的，今天怎么一抓起来就黏成一团？'],['向恩','哟，这下还赶得及重新泡豆吗？']],
 ['请同伴准备磨浆',['阿Q','石磨都摆好了。糟糕，豆子发酵，连手指都拔不出来了！'],['向恩','这么好的豆子，可别糟蹋了。']]
],[
 ['雷恩','向恩动过这盆豆子。她是想让我们连豆腐都做不成。'],
 ['小当家','先别倒！你们看，豆子和豆子之间拉出来的细丝，多有韧劲。'],
 ['四郎','一绕就是好几圈。要分清每条丝从哪儿来，还得费点脑筋！']
],[
 ['小当家','我得谢谢向恩。这盆豆子，正好能派上大用场。'],
 ['绍安','笑吧。等你见到我的豆腐，就知道这几年我下了多少苦功。']
]),
cast(43,'D60','熊猫抽丝阵','找出贯穿三格的金线，顺着线滑动抽出，或点对应的线头。被压住的线抽不动。抽完六根线揭模。',[
 ['绍安','我的锅都滚了，你还守着那盆豆子！'],
 ['小当家','豆子发了酵，有种平日里尝不到的香气。再给我一会儿。'],
 ['嘟嘟','你往模子里插上一片片隔板，又绕这些线干什么？']
],[
 ['悄悄掀开模盖',['四郎','白花花的，一点缝也看不见。底下藏了什么？']],
 ['请嘟嘟看好丝线',['小当家','嘟嘟，帮我看着这些线头。待会儿，可别让它们缠在一起。']]
],[
 ['张总管','时间到了，怎么只端来这么一整块豆腐？'],
 ['小当家','请看仔细。模具里有隔层，牵动丝线，藏住的颜色就会显出来。'],
 ['嘟嘟','横着一道，竖着一道，黑的旁边要正好挨着白的！']
],[
 ['四郎','散开了！一块黑，一块白，红红的麻婆酱汁全裹上了！'],
 ['小当家','这就是我的大魔术熊猫豆腐！'],
 ['绍安','黑白两色就想胜我？该让你尝尝我的三重奏了。']
]),
cast(44,'D59','一豆三味','用有限的三份豆料调出三种口感。先选一份豆料，再选一个工序，做完面、块、卤。',[
 ['绍安','看看碗里，猜猜这碗肉卤面，豆腐藏在哪儿？'],
 ['胡盟主','面上盖着一层豆腐方块。可这面条，怎么也带着豆香？'],
 ['小当家','再仔细嚼嚼浇头，里面的肉粒也有点奇怪。']
],[
 ['挑起一根面条',['绍安','豆腐也能做成面。哪怕只有一根，也要经得住筷子挑。']],
 ['尝一口肉卤',['阿Q','颗颗都像炒香的肉末，嚼开却是豆渣！']]
],[
 ['绍安','同一把黄豆，做出三种口感。你分得清哪一样该怎么做吗？'],
 ['小当家','面条要韧，方块要嫩，浇头还要有嚼劲。三样都得顾到。']
],[
 ['何会长','面、块、卤，入口层层都不同。好一曲豆腐三重奏！'],
 ['张总管','评审商议完毕。最后一场的胜者是，小当家！'],
 ['绍安','怎么可能？我也从一粒黄豆做出了新花样！我到底输在哪里？']
]),

cast(45,'D59','江上接应','点选一两位伙伴同渡，耗时按较慢的算。到岸后派一人划船回来。全员抵岸过关，17 刻内满分。',[
 ['小当家','师兄，你那碗三重奏，娘以前也想过。'],
 ['绍安','我以为总算走到了她前头，兜了这么大一圈，竟还在师父的手掌心里。'],
 ['嘟嘟','绍安引爆了楼麟舰！大家快往甲板上走！']
],[
 ['招呼大家向江面看',['阿Q','火光后面有船！有人来接我们了！']],
 ['让大家互相照应',['解师傅','都拉住身边的人！四郎，别让烟迷了眼睛！']]
],[
 ['查一船长','是我，查一！我把小艇送过去，你们先到船边等我。'],
 ['雷恩','江流把漂木都卷过来了。船长，看准水往哪儿推！']
],[
 ['小当家','师兄，把手给我！娘一直盼着你回来，她对你有多大的期望啊！'],
 ['绍安','原来师父她……一直都没放弃过我。阿昴，好好走下去。'],
 ['旁白','大火吞没了楼麟舰。绍安终究没能回来。'],
 ['嘟嘟','第二件传说厨具，转龙壶，终于找到了。阿昴，我们走吧。']
]),
cast(46,'D62','变色龙碗塔','从第一碗起，每次只换一种搭配，面色或汤底二选一。把整座碗塔接成一串，不可重复。',[
 ['四郎','解师傅给杂技团的人栽赃了！总督认定他是强盗，就要行刑了！'],
 ['雷恩','我骑马去追那伙人，你们想办法拖住总督。'],
 ['小当家','我听说罗缅总督最爱吃面。只要他的筷子不停，我们就有时间！']
],[
 ['请嘟嘟张罗汤底',['嘟嘟','清的、红的、青菜熬的，全给你备上！']],
 ['让四郎捧好小碗',['四郎','这么多小碗，垒起来快有我高了！']]
],[
 ['罗缅','这一碗才一口，哪够我吃的？'],
 ['小当家','您瞧，下一碗的面就换了颜色。再下一碗，汤又换了味道。'],
 ['嘟嘟','千万别把次序弄乱了。要让大人吃完一碗，还想着下一碗。']
],[
 ['罗缅','妙！我倒想看看，这变色龙小面碗塔，到底能变出多少花样。'],
 ['雷恩','总算赶上了！陷害解师傅的真凶，我带回来了。'],
 ['解师傅','哈哈！我这条命，今天算是让一碗碗小面给续上了！']
]),
cast(47,'D63','循香访铜器','点山村格子闻汤香。提示的步数是横向格数与纵向格数之和，四次内找出汤源可获满分。',[
 ['雷恩','从那伙人的赃物里找出一张地图，指的就是九华山。'],
 ['九华山长老','从前村里人天不亮就下地。你们瞧，如今还有几个肯干活的？'],
 ['嘟嘟','听，钟响了！刚刚还趴着的人，怎么全跑起来了？']
],[
 ['跟上端碗的人',['四郎','人人手里捧个空碗。前头说，只要排上队，就能领天神汤。']],
 ['闻闻飘来的香气',['小当家','这一阵阵的鲜香，是鲍鱼！山上哪儿来的这么多鲍鱼汤？']]
],[
 ['翁声誉','天神赐下的汤，错过这一碗，可就得等下一回喽！'],
 ['小当家','这位神使好眼熟。嘟嘟，还记得吃了面不给钱的那个人吗？'],
 ['嘟嘟','翁声誉！咱们顺着汤香，找到他熬汤的地方去。']
],[
 ['解师傅','在这儿！那件发着光的东西，跟地图上的一模一样。'],
 ['小当家','是魔圣铜器。难怪他能这么快就把鲍鱼煨出味来！'],
 ['九华山长老','可乡亲们一心只惦记那碗汤，怎么才肯信你们的话？']
]),
cast(48,'D64','彗星落人间','看好风向，向右拖动炒饭调节力度，松手抛向亮灯的窗口。也可以按加减调节再点送出。',[
 ['翁声誉','只要喝过我的天神汤，谁还愿意回家吃粗茶淡饭？'],
 ['小当家','村里的菜地都荒了。大家有多久没尝过蔬菜本来的甜味了？'],
 ['九华山长老','山里还流传着一个传说。彗星神划过夜空，会给人间带来福气。']
],[
 ['让四郎去找青菜',['四郎','叶子嫩，菜梗脆，切碎了跟米饭一块儿炒，准香！']],
 ['请解师傅看好落点',['解师傅','远处那几户也得送到。瞧我的，保管家家都见得到彗星！']]
],[
 ['雷恩','夜风起来了，送远送近，得把风也算进去。'],
 ['小当家','让他们推开窗子就能闻到菜香。彗星炒饭，出锅！']
],[
 ['九华山长老','真香啊！乡亲们举着碗，都在说想回菜地里干活了。'],
 ['翁声誉','怎么没人来领汤了？喂，我这儿还有一大锅呢！'],
 ['小当家','用魔圣铜器敛财的把戏，到今天就结束了。第三件厨具，我们带走了！']
]),
cast(49,'D65','汽锅接露','在汽锅上向上滑动添火，向右把蒸汽引入水碗冷凝，也可点下方按钮。别让汽锅溢出，收满六滴后下米。',[
 ['向恩','想让小当家和嘟嘟走出山洞，就拿三件传说厨具来换！'],
 ['嘟嘟','阿昴，我摸到水了！咳……这么咸，一口也咽不下去。'],
 ['小当家','先靠着我歇一会儿。只要有水，咱们就还有办法。']
],[
 ['沿着洞壁摸索',['小当家','等等，这只陶锅中间有个突起的汽嘴。是只汽锅！']],
 ['看看带来的米',['嘟嘟','米还能熬一碗粥。可拿什么煮呢？'],['小当家','我刚摸到一只汽锅，能让水汽从中间冒上来。']]
],[
 ['小当家','让水汽钻进锅里，在盖子上结成水珠。咸味就留在底下了。'],
 ['嘟嘟','瞧！第一滴落下来了。我守着锅盖，你来看火。']
],[
 ['小当家','粥熬好了。嘟嘟，第一口给你。'],
 ['嘟嘟','那下一口你吃。哪怕只有这一碗，咱们也要一人一半。'],
 ['小当家','好，等走出山洞，我还要给你做很多很多好吃的。']
]),
cast(50,null,'紫禁城夜行','每走一步，巡卫也会移动一格。避开亮起的下一处巡查点，可以原地等待。到达御膳房。',[
 ['李提督','北京出了变故。御膳房里，有黑暗料理界的人。'],
 ['嘟嘟','才刚进京，提督大人就被夺了职权，关进紫禁城了！'],
 ['雷恩','得想办法进宫。至少要弄清楚，如今是谁在管御膳房。']
],[
 ['辨认宫道',['解师傅','看那一排送菜的人。他们往哪儿走，御膳房就在哪儿。']],
 ['留心脚步声',['四郎','这队刚走，转角又来一队。咱们得等他们走过去才行。']]
],[
 ['小当家','前头好像在办什么典礼。我们悄悄绕到那边去。'],
 ['嘟嘟','大家跟紧，停一步也没关系，别让巡卫发现了。']
],[
 ['龙总管','今日，恭迎御膳房新任大厨就职！'],
 ['小当家','阿飞？和我一起考上特级厨师的阿飞，怎么会站在他们那边？'],
 ['阿飞','小当家，别来妨碍我。'],
 ['小当家','既然这是御膳房，就让料理说话。阿飞，我要跟你比一场！']
]),
cast(51,'D67','御前百道宴','将六批料理拖到三口灶，也可点选料理和灶位。每口最多一百八十分钟，全部一百道菜都须按时上席。',[
 ['龙总管','御前比试，两边各做一百道菜。三小时之内，摆上御席！'],
 ['扬士','螳螂鬼扬士，今天就让你们开开眼。'],
 ['赖贺','还有我双尾蝎赖贺。阿飞大厨，这桌新满汉全席就看我们的吧。'],
 ['四郎','他们都开火了！小当家，你怎么还盯着皇上看？']
],[
 ['看皇上的神色',['小当家','他看起来很累，满桌的山珍海味，真能让他提起精神吗？']],
 ['看皇上手里的筷子',['小当家','多少好菜摆在眼前，他却连筷子都懒得动。得从他肯吃下的一口想起。']]
],[
 ['小当家','我知道要给这位客人做什么了。咱们做一桌药膳宴！'],
 ['解师傅','一百道菜，三小时！各位，把费工夫的几批分开做！']
],[
 ['雷恩','最后一盘，赶上了！两桌菜都在时限里上齐了。'],
 ['阿飞','皇上，请先尝尝臣的新满汉全席。'],
 ['皇帝','这百道菜尝下来，朕实在饱了。另一桌，就免了吧。'],
 ['小当家','请您再给我一口的机会。只要一小口粥就行。']
]),
cast(52,'D69','凤凰引三宝','拖动或点选盘子，把三层豆芽羽片移到凤凰盘。每次只移顶层，长羽不能压短羽。凤凰展翅后，还需同时点亮三件厨具煮汤。',[
 ['皇帝','好清香的粥。才吃一口，竟又觉得肚子空了！'],
 ['小当家','这些天您太累了。我备下的药膳宴，就从这碗粥开始。'],
 ['嘟嘟','阿昴，还有那只凤凰。豆芽已经全摘好了！']
],[
 ['从一根豆芽说起',['小当家','掐掉头尾，每根只留中间一段。您瞧，光从里面透出来了。']],
 ['让两翼迎着光展开',['雷恩','左边的羽片朝外舒展，右边也一样。等光一照，整只凤凰就活了。']]
],[
 ['小当家','凤凰水晶，献给皇上！这双翅膀，得靠大家一块儿展开。'],
 ['解师傅','等一下，阿飞的样子有点不对。小当家，留神看着他！']
],[
 ['皇帝','用寻常豆芽做出这样一只凤凰。御前这一局，小当家胜！'],
 ['小当家','原来黑暗料理界一直在用药物控制阿飞。三件厨具合力做的汤，终于赶上了！'],
 ['阿飞','我想起来了……我们一起拿到特级厨师徽章的那一天。谢谢你，小当家。'],
 ['李提督','传说中的八件厨具，还有五件没有下落。你们要往哪儿去？'],
 ['小当家','就去下一座城，找下一件厨具。阿飞，大家一起上路吧！']
])
];
window.Arcs.push(...episodes);

// Small boards share only rendering and search utilities. All game state belongs to one attempt.
const seq=(n,fn=i=>i)=>Array.from({length:n},(_,i)=>fn(i));
const gold=t=>'<strong style="color:#ffd581">'+t+'</strong>';
const box=(h,s='')=>'<div style="'+s+'">'+h+'</div>';
const mini=(c,id,size=38)=>'<img alt="" src="'+c.url(id)+'" style="width:'+size+'px;height:'+size+'px;object-fit:contain;display:inline-block;vertical-align:middle">';
const panel=(h,s='')=>box(h,'border:1px solid #d9b16b55;background:#090f0d80;border-radius:12px;text-align:center;padding:9px 6px;'+s);
const marker=(h,x,y)=>box(h,'position:absolute;transform:translate(-50%,-50%);left:'+x+'%;top:'+y+'%');
const line=(x,y,u,v,color,width=1)=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round"/>';
const svg=(art,ratio='100 100')=>'<svg viewBox="0 0 '+ratio+'" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true" style="position:absolute;inset:0;pointer-events:none">'+art+'</svg>';
// Keep the floating food clear of hit testing, even when hovering over a disabled drop zone.
function carry(c,from,to,content,drop,preview=()=>true,leave=()=>{}){
 let ghost,over;
 function clearPreview(){
  if(!over)return;
  over.classList.remove('hc-over','hc-full');delete over.dataset.preview;over=null;leave()
 }
 function clear(){ghost?.remove();ghost=null;clearPreview()}
 function destination(target){
  const item=target?.closest(to);
  return item&&c.root.contains(item)?item:null
 }
 c.gesture(from,{
  move({el,target,x,y,moved}){
   if(!moved)return;
   if(!ghost){
    ghost=document.createElement('span');ghost.className='hc-carry';
    ghost.setAttribute('aria-hidden','true');ghost.innerHTML=content(el);
    c.root.append(ghost)
   }
   const r=c.root.getBoundingClientRect();
   const gx=Math.max(45,Math.min(r.width-45,x-r.left)),gy=Math.max(39,Math.min(r.height-17,y-r.top));
   ghost.style.transform='translate('+gx+'px,'+gy+'px) translate(-50%,-70%)';
   const next=destination(target);
   if(next===over)return;
   clearPreview();
   over=next;if(over)over.classList.add(preview(el,over)?'hc-over':'hc-full')
  },
  end({el,target,moved}){
   const dest=destination(target);clear();
   if(moved&&dest&&el.isConnected&&el!==dest)drop(el,dest)
  },
  cancel:clear
 })
}
function search(init,goal,next){
 const queue=[[init,[]]],seen=new Set([init.join()]);
 for(let i=0;i<queue.length;i++){
  const [a,path]=queue[i];if(goal(a))return path;
  for(const [k,b] of next(a))if(!seen.has(b.join())){seen.add(b.join());queue.push([b,[...path,String(k)]])}
 }
 return null
}
// 36. Turn the cold spot beneath three melon sectors. A player can correct undercooling.
games[36]=c=>{
 let a=c.shuffle([5,6,8]),moves=0;
 const min=v=>v>=4?Math.ceil((v-4)/2)+(v%2):4-v;
 const plan=()=>{const path=[];a.forEach((v,i)=>{
  if(i)path.push('turn');
  while(v>4){v-=2;path.push('ice')}
  if(v<4)path.push('warm')
 });return path};
 const draw=()=>c.render(c.note('汤温目标　'+gold('4 格')+'　·　当前只调节外层')+
  c.grid(3,a.map((v,i)=>panel(['外层','中层','内层'][i]+box(seq(9,j=>box('', 'height:6px;border-radius:3px;margin:4px 0;background:'+(8-j<v?(v===4?'#6bcaa1':'#d69440'):'#77695452')+';'+(j===5?'outline:2px solid #ffda89':'') )).join(''),'margin:7px 12px')+gold(v+' 格'),!i?'border-color:#f4c677':'')))+
  c.row(c.btn('ice','冰镇 −2','hot',a[0]<2),c.btn('warm','回温 +1','',a[0]===9),c.btn('turn','转盅 ↻'))+
  c.note('已调节 '+moves+' 手　·　7 手内满分'));
 c.solve=plan;c.hint(()=>a[0]===4?'外层刚好，转盅处理下一层。':a[0]<4?'先让外层回温一格。':'每次冰镇减两格。若温度为奇数，最后回温一格。');
 c.on(k=>{
  const prev=min(a[0]);moves++;
  if(k==='turn'){a.push(a.shift());c.sound('flip')}
  else{a[0]+=k==='warm'?1:-2;c.sound('pour')}
  if(moves>7)c.miss('多调节了一手',2);
  else if(k!=='turn'&&min(a[0])>=prev)c.msg('留心外层温度');
  else if(a[0]===4)c.msg('汤冻轻弹，正合适！','good');
  draw();if(a.every(v=>v===4))c.win();
 });draw()
};
// 37. Feed a fixed queue of buns through a directional chute into the four steam baskets.
games[37]=c=>{
 const gods=['北 · 玄武','东 · 青龙','南 · 朱雀','西 · 白虎'],colors=['#484259','#409375','#d45b3b','#efe3cc'],names=['黑','青','朱','白'];
 const queue=c.shuffle([0,0,1,1,2,2,3,3]),count=[0,0,0,0];
 let pointer=c.rand(4);
 const bun=i=>'<span class="hc-bun" style="--bun:'+colors[i]+';color:'+(i===3?'#54371b':'#fff')+'">'+names[i]+'</span>';
 const diff=(n,p)=>(n-p+4)%4;
 const arrows=['↑','→','↓','←'];
 function draw(){
  const spots=seq(4,i=>{
   const contents=gods[i]+box(bun(i)+' '+count[i]+' / 2','margin-top:1px');
   return marker('<div data-basket="'+i+'" class="hc-basket '+(pointer===i?'hc-facing':'')+'">'+contents+'</div>',50+35*Math.sin(i*Math.PI/2),50-34*Math.cos(i*Math.PI/2))
  });
  c.render(c.note('拖包子入笼　·　接着 '+(queue.slice(1,4).map(bun).join(' ')||'收笼'))+
   '<div class="hc-wheel">'+spots.join('')+marker('<div class="hc-hub">'+bun(queue[0])+gold(arrows[pointer])+'</div>',50,50)+'</div>'+
   c.grid(3,[c.btn('left','↶ 左转'),c.btn('in','入笼','hot'),c.btn('right','右转 ↷')]))
 }
 carry(c,'.hc-hub','[data-basket]',()=>bun(queue[0]),(_,dest)=>{
  const d=diff(+dest.dataset.basket,pointer);
  if(d===3)c.act('left');else for(let i=0;i<d;i++)c.act('right');
  c.act('in')
 });
 c.solve=()=>queue.flatMap((v,i)=>{
  const d=diff(v,i?queue[i-1]:pointer);return [...(d===3?['left']:Array(d).fill('right')),'in']
 });
 c.hint(()=>{const d=diff(queue[0],pointer);return names[queue[0]]+'色归'+gods[queue[0]]+'。'+['对准了，入笼！','右转一下。','再转两下。','左转一下。'][d]});
 c.on(k=>{
  if(k==='in'){
   if(queue[0]!==pointer){c.miss(names[queue[0]]+'色应该归'+gods[queue[0]]);return}
   count[pointer]++;queue.shift();c.sound('collect');c.pulse(queue.length?'P54':'F54',gods[pointer]+'入笼');
   if(!queue.length){c.win();return}
  }else{pointer=(pointer+(k==='left'?3:1))%4;c.sound('flip')}
  draw()
 });draw()
};
// 38. A growing call-and-response melody, with visual cues for muted players.
games[38]=c=>{
 const keys=['哈','嘿','嘻'],notes=['bunLow','bunMid','bunHigh'],song=[...c.shuffle([0,1,2]),c.rand(3),c.rand(3)];
 let length=3,pos=0,busy=true,light=-1;
 const draw=()=>c.render(c.note('第 '+(length-2)+' 轮　·　'+(busy?'看它们轮流开口':'轮到你了，按刚才的顺序点'))+
  c.grid(3,keys.map((key,i)=>c.btn(String(i),box(mini(c,'F55',56),'transform:translateY('+(light===i?-6:0)+'px);transition:transform .14s;filter:'+(light===i?'brightness(1.28)':'none'))+key,'tile '+(light===i?'on':''),busy)))+
  c.note(seq(length,i=>i<pos?gold(keys[song[i]]):'〇').join('　'))+c.row(c.btn('listen','再听一次','',busy)));
 function play(){
  busy=true;pos=0;light=-1;draw();
  for(let i=0;i<length;i++){
   c.later(()=>{light=song[i];c.sound(notes[light]);draw()},300+500*i);
   c.later(()=>{light=-1;draw()},625+500*i);
  }
  c.later(()=>{busy=false;draw()},250+500*length)
 }
 c.solve=async()=>{for(let n=3;n<=5;n++){while(busy)await c.wait(70);for(const v of song.slice(0,n))await c.testClick(String(v))}};
 c.hint(()=>keys.map((v,i)=>v+'在'+['左','中','右'][i]).join('，')+'。这轮是 '+song.slice(0,length).map(v=>keys[v]).join('、'));
 c.on(k=>{
  if(busy)return;
  if(k==='listen'){play();return}
  if(+k!==song[pos]){c.miss('笑声接岔了，重听这一轮');play();return}
  light=+k;c.sound(notes[light]);pos++;draw();
  if(pos===length){if(length===5)c.win();else{length++;play()}}
 });play()
};
// 39. Find one heavier slice with at most two balance comparisons.
games[39]=c=>{
 const slices=c.shuffle(seq(7)),heavy=c.rand(7);
 let step=0,left=slices.slice(0,3),right=slices.slice(3,6),choices=[],pair=[],history=[];
 const label=i=>(i+1)+'号';
 function draw(){
  const sign=step===1?0:step===0?0:left.includes(heavy)?-1:right.includes(heavy)?1:0;
  const plate=(group,dy)=>box(
   box(group.length?group.map(i=>gold(label(i))).join(' '):'空盘','border-bottom:5px solid #c68d44;background:#a6722e21;padding:12px 0 4px;border-radius:8px 8px 22px 22px'),
   'transform:translateY('+dy+'px);font-size:14px;min-height:45px');
  const pan=box(plate(left,-8*sign)+gold('▲')+plate(right,8*sign),'display:grid;grid-template-columns:1fr 20px 1fr;align-items:center;gap:6px;margin:16px 0');
  const pick=i=>c.btn(String(i),label(i),pair.includes(i)?'on':'');
  const prompt=step===0?'先比六片，留下 '+gold(label(slices[6])):step===1?'较重的三片中，任选两片分别放上秤盘':'点出唯一的厚片，修成透光薄片';
  c.render(c.note(prompt)+pan+
   history.map(t=>panel(t,'font-size:13px;margin:5px auto')).join('')+
   (step===0?c.row(c.btn('weigh','初称','hot')):step===1?
    c.grid(3,choices.map(pick))+c.row(c.btn('weigh','复称','hot',pair.length!==2)):c.grid(4,seq(7,pick))))
 }
 c.solve=()=>['weigh',...(heavy===slices[6]?[]:(left.includes(heavy)?left:right).slice(0,2).map(String).concat('weigh')),String(heavy)];
 c.hint(()=>step===0?'先称两盘。一样重的话，厚片就是没上秤的那一片。':step===1?'任选两片复称，一样重就取剩下的一片。':'据称重结果，选 '+label(heavy)+' 修薄。');
 c.on(k=>{
  if(k==='weigh'){
   const heavier=left.includes(heavy)?left:right.includes(heavy)?right:null;
   history.push(left.map(label).join('、')+(heavier===left?' ＞ ':heavier===right?' ＜ ':' ＝ ')+right.map(label).join('、'));
   if(step===0&&heavier){
    step=1;choices=heavier;left=[];right=[]
   }else step=2;
   pair=[];c.sound('flip')
  }else if(step===1){
   const i=+k;
   if(pair.includes(i))pair=pair.filter(v=>v!==i);
   else pair=[...pair.slice(-1),i];
   left=pair.slice(0,1);right=pair.slice(1)
  }else{
   if(+k===heavy){c.sound('crack');c.win()}
   else c.miss('这片已经够薄了，检查秤盘记录。');
   return
  }
  draw()
 });draw()
};
// 40. Seed-sowing on a circular serving platter. The reverse search gives an optimal route.
games[40]=c=>{
 const offset=c.rand(6);
 let a=seq(6,i=>[4,0,0,0,1,1][(i+offset)%6]),history=[];
 const use=(list,i)=>{const out=list.slice();let n=out[i];out[i]=0;for(let j=1;j<=n;j++)out[(i+j)%6]++;return out};
 const solved=v=>v.every(n=>n===1);
 const plan=()=>search(a,solved,v=>v.flatMap((n,i)=>n?[[i,use(v,i)]]:[]));
 const best=plan().length;
 function draw(){
  c.render(box(marker(mini(c,'I118',62),50,50)+a.map((v,i)=>{
   const angle=i*Math.PI/3;
   return marker(c.btn(String(i),'斗'+(i+1)+box('●'.repeat(v)||'○','color:'+(v?'#ffce76':'#c6c4af')+';font-size:11px;letter-spacing:-1px'),v===1?'done':v>1?'hot':'dim',!v),50+33*Math.sin(angle),50-36*Math.cos(angle))
  }).join(''),'margin:auto;position:relative;height:216px;width:min(100%,308px);border-radius:50%;background:radial-gradient(ellipse,#aa814c1a 55%,#e9c98744 56% 57%,transparent 58%)')+
  c.note('每斗一勺　·　已分 '+history.length+' 次　·　'+best+' 次满分')+c.row(c.btn('back','撤回一手','',!history.length)))
 }
 c.solve=plan;
 c.hint(()=>{const p=plan();return p?'按顺时针撒馅，依次端起 '+p.map(k=>'斗'+(+k+1)).join('、'):'这盘需要先撤回或重新开始。'});
 c.on(k=>{
  if(k==='back'){a=history.pop();c.miss('撤回一手',1)}
  else {history.push(a);a=use(a,+k);if(history.length>best)c.miss('又分了一轮',2);else c.sound('pour')}
  draw();if(solved(a))c.win()
 });draw()
};
// 41. Simulated comparison. Observe fatigue first, then contrast the two tastings.
games[41]=c=>{
 const dull=3+c.rand(3),power=8+c.rand(3),labels=['先试蟹肉蛋','先试炸蟹斗'];
 let round=0,tasted=0,mark=0;
 const target=()=>power-(round?0:dull);
 const draw=()=>c.render(c.note('试味 '+(round+1)+' / 2　·　'+gold(labels[round]))+
  c.grid(2,[round?'F57':'F58',round?'F58':'F57'].map((id,i)=>c.btn(String(i),mini(c,id,55)+(id==='F57'?'炸蟹斗':'蟹肉蛋'),'tile '+(tasted>i?'done':i===tasted?'on':''),i!==tasted)))+
  panel('蟹斗本味 '+gold(power)+' 格　·　先尝蟹肉蛋会迟钝 '+gold(dull)+' 格')+
  (tasted===2?c.note('点选味觉表，记录蟹斗鲜味')+
   c.grid(5,seq(10,i=>c.btn('mark'+(i+1),(i+1)+' 格',mark===i+1?'on':'')))+
   c.row(c.btn('record','落笔记录','hot',!mark)):c.note('依次点亮两道菜，尝过再落笔')));
 c.solve=()=>[power-dull,power].flatMap(v=>['0','1','mark'+v,'record']);
 c.hint(()=>round?'先尝蟹斗，原有的 '+power+' 格全都尝得出。':'先尝蟹肉蛋，蟹斗只能尝到 '+target()+' 格。');
 c.on(k=>{
  if(k==='record'){
   if(mark!==target()){c.miss(mark<target()?'还尝得到更多':'这一口没那么鲜');return}
   if(round){c.win();return}
   round++;mark=tasted=0;c.msg('换个次序，比较两次结果。','good')
  }else if(k.startsWith('mark'))mark=Number(k.slice(4));
  else {tasted++;c.sound('tap')}
  draw()
 });draw()
};
// 42. A one-stroke soy silk graph. The same bean may be revisited, never the same thread.
games[42]=c=>{
 const points=[[15,23],[50,23],[85,23],[15,77],[50,77],[85,77]],edges=[[0,1],[1,2],[2,5],[5,4],[4,3],[3,0],[1,4],[0,4],[1,5]];
 const start=c.rand(2)?0:5,path=[start],used=new Set();
 function plan(v,seen){
  if(seen.size===edges.length)return [];
  for(const [i,p] of edges.entries()){
   if(!p.includes(v)||seen.has(i))continue;
   const next=p[0]+p[1]-v,res=plan(next,new Set([...seen,i]));
   if(res)return [String(next),...res]
  }
  return null
 }
 function draw(){
  const art=edges.map(([i,j],k)=>line(...points[i],...points[j],used.has(k)?'#58af9c':'#ffc456',used.has(k)?.8:1.45)+
   (used.has(k)?'':line(...points[i],...points[j],'#fff8cd',.46))).join('');
  c.render(c.note('从亮豆拖起　·　余 '+gold(9-used.size)+' 根金丝　·　绿色已走过')+
   '<div class="hc-loom">'+svg(art+'<path class="hc-fiber" fill="none" stroke="#fff3a3" stroke-width="1.6" stroke-linecap="round"/>')+
   points.map(([x,y],i)=>marker(c.btn(String(i),i+1,'hc-bean '+(path.at(-1)===i?'on':'')),x,y)).join('')+'</div>'+
   c.row(c.btn('undo','退一步','',path.length<2)))
 }
 // Commit each bean as it is touched, without ending a continuous stroke on a redraw.
 let last;
 function trace({target,u,v,moved}){
  if(!moved)return;
  const hit=target?.closest('.hc-bean');
  if(hit&&c.root.contains(hit)){
   const i=+hit.dataset.act;
   if(last!==i&&path.at(-1)!==i)c.act(i);
   last=i
  }else last=null;
  const fiber=c.root.querySelector('.hc-fiber');
  if(!fiber||used.size===edges.length)return;
  const [x,y]=points[path.at(-1)];
  fiber.setAttribute('d','M'+x+' '+y+' Q'+(x+100*u)/2+' '+((y+100*v)/2+4)+' '+u*100+' '+v*100)
 }
 const stopTrace=()=>c.root.querySelector('.hc-fiber')?.removeAttribute('d');
 c.gesture('.hc-loom',{
  start({target}){last=path.at(-1);return target?.closest('.hc-bean')?.dataset.act===String(last)},
  move:trace,end(info){trace(info);stopTrace()},cancel:stopTrace
 });
 c.solve=()=>plan(start,new Set());c.hint(()=>{const p=plan(path.at(-1),used);return p?'下一步，走到豆 '+(+p[0]+1)+'。':'已经绕进死胡同，先退一步。'});
 c.on(k=>{
  const here=path.at(-1);
  if(k==='undo'){
   path.pop();used.delete(edges.findIndex(p=>p.includes(path.at(-1))&&p.includes(here)));c.miss('收回一根丝',1);
  }else{
   const i=edges.findIndex(p=>p.includes(+k)&&p.includes(here));
   if(+k===here||i<0||used.has(i)){c.miss('只能沿金色的丝前进');return}
   used.add(i);path.push(+k);c.sound('flip');
   if(used.size%3===0)c.pulse(used.size===9?'F59':'P59','绕豆 '+used.size+' / 9');
  }
  draw();if(used.size===edges.length)c.win();
  else if(!plan(path.at(-1),used))c.msg('这里接不下去了，试试退一步。')
 });draw()
};

// 43. The top thread at each crossing is shown in gold. Only uncovered threads pull free.
games[43]=c=>{
 const rows=c.shuffle([0,1,2]),cols=c.shuffle([3,4,5]),vertical=c.rand(2);
 const order=rows.flatMap((i,k)=>vertical?[cols[k],i]:[i,cols[k]]);
 const title=i=>(i<3?'横':'竖')+(i%3+1);
 function tile(y,x){
  const first=order.find(i=>i===y||i===x+3);
  const background=(x+y)%2?'linear-gradient(150deg,#46433f,#131218)':'linear-gradient(155deg,#fff9dd,#c8ae8a)';
  const silk=first===undefined?'':'<i class="hc-silk '+(first===y?'hc-across':'hc-down')+'" data-segment="'+(first===y?x:y)+'"></i>';
  return '<div class="hc-curd" '+(silk?'data-thread="'+first+'"':'')+' style="background:'+background+'">'+silk+'</div>'
 }
 function draw(){
  const end=i=>c.btn(String(i),order.includes(i)?title(i):'✓',order.includes(i)?'hc-knot':'done',!order.includes(i));
  const board=[box(gold('丝线'),'align-self:center'),end(3),end(4),end(5)];
  for(let row=0;row<3;row++)board.push(end(row),...seq(3,col=>tile(row,col)));
  c.render(c.note(order.length?'沿贯穿三格的金线滑动，或点线头抽出。':'黑白相间，准备揭模！')+
   box(c.grid(4,board),'width:min(100%,300px);margin:auto')+
   c.row(c.btn('lift','揭模','hot',!!order.length),gold('已抽 '+(6-order.length)+' / 6 根')))
 }
 let thread,pieces;
 const release=()=>pieces.forEach(p=>p.style.removeProperty('transform'));
 c.gesture('.hc-knot,[data-thread]',{
  start({el}){
   thread=+(el.dataset.thread??el.dataset.act);
   pieces=c.root.querySelectorAll('[data-thread="'+thread+'"] .hc-silk')
  },
  move({dx,dy,moved}){
   if(!moved)return;
   const d=thread<3?dx:dy;
   for(const p of pieces){
    const offset=d>0?+p.dataset.segment:2-p.dataset.segment;
    const amount=Math.max(0,Math.min(1,Math.abs(d)/18-offset));
    p.style.transform='translate'+(thread<3?'X':'Y')+'('+Math.sign(d)*amount*100+'%)'
   }
  },
  end({dx,dy,moved,el}){
   release();if(!moved||!el.isConnected)return;
   const [along,across]=thread<3?[Math.abs(dx),Math.abs(dy)]:[Math.abs(dy),Math.abs(dx)];
   if(along>=32&&along>across)c.act(thread);
   else c.msg('顺着金线的方向再拉远一点。')
  },
  cancel:release
 });
 c.solve=()=>[...order.map(String),'lift'];
 c.hint(()=>order.length?title(order[0])+'没有被压住，先抽它。':'丝线已抽完，请揭模。');
 c.on(k=>{
  if(k==='lift'){c.win();return}
  const i=+k,under=order.slice(0,order.indexOf(i)).find(j=>(j<3)!==(i<3));
  if(under!==undefined){c.miss(title(under)+'压住了这条线！');return}
  order.splice(order.indexOf(i),1);c.sound('flip');c.pulse(order.length?'P60':'F60',title(i)+'抽出');draw()
 });draw()
};
// 44. Transform each fraction of the bean. The second operation depends on the first.
games[44]=c=>{
 const parts=[
  ['豆腐泥','I121','拌入面粉','擀薄切丝','豆腐面'],
  ['豆浆','I120','点成嫩腐','切成方块','嫩豆腐'],
  ['豆渣','I119','搓成颗粒','炒香勾芡','豆渣卤']
 ];
 const order=c.shuffle([0,1,2]),work=[0,0,0],actions=[c.shuffle([0,1,2]),c.shuffle([0,1,2])];
 let selected=-1;
 function draw(){
  const current=work[selected]||0;
  c.render(c.note('一豆三用　·　完成 '+work.filter(v=>v===2).length+' / 3')+
   c.grid(3,order.map(i=>c.btn('pick'+i,mini(c,parts[i][1])+parts[i][work[i]===2?4:work[i]===1?2:0],'tile '+(work[i]===2?'done':selected===i?'on':''),work[i]===2)))+
   c.note(selected===-1?'请先点一份豆料':'要做'+gold(parts[selected][4])+'，下一步怎么做？')+
   c.grid(3,actions[current].map(i=>c.btn('do'+i,parts[i][2+current],'',selected<0)))+
   c.note('豆腐面要韧　·　豆腐块要嫩　·　豆渣卤要香'))
 }
 c.solve=()=>order.flatMap(i=>['pick'+i,'do'+i,'do'+i]);
 c.hint(()=>{const i=selected<0?work.findIndex(x=>x!==2):selected;return parts[i][0]+'先'+parts[i][2]+'，再'+parts[i][3]+'。'});
 c.on(k=>{
  const i=+k.at(-1);
  if(k.startsWith('pick')){selected=i;c.sound('tap')}
  else if(i!==selected){c.miss('这一步更适合'+parts[i][0]);return}
  else if(++work[i]===2){selected=-1;c.msg(parts[i][4]+'完成','good')}
  else c.sound('pour');
  draw();if(work.every(v=>v===2))c.win()
 });draw()
};
// 45. Shuttle four cooks to the rescue ship. Each leg is as slow as its slowest participant.
games[45]=c=>{
 const crew=c.shuffle(['雷恩','四郎','阿Q','解师傅']),time=[1,2,5,10];
 let side=0,bank=0,spent=0,aboard=[];
 const mask=i=>1<<i;
 const here=(s,b)=>seq(4).filter(i=>Number(!!(s&mask(i)))===b);
 const cost=party=>Math.max(...party.map(i=>time[i]));
 const cross=(s,party)=>party.reduce((v,i)=>v^mask(i),s);
 // A shortest route from the current banks also gives a useful hint after a detour.
 function plan(){
  const queue=[[side,bank,0,[]]],seen=new Set();
  while(queue.length){
   queue.sort((a,b)=>a[2]-b[2]);
   const [s,b,t,path]=queue.shift(),key=s*2+b;
   if(s===15)return path;
   if(seen.has(key))continue;
   seen.add(key);
   const choices=here(s,b);
   for(const i of choices){
    const parties=b?[[i]]:[[i],...choices.filter(j=>j>i).map(j=>[i,j])];
    for(const p of parties)queue.push([cross(s,p),1-b,t+cost(p),[...path,p]])
   }
  }
 }
 function draw(){
  const shore=b=>panel(gold((b?'接应船':'楼麟舰')+(b===bank?' · 船在此':''))+
   box(here(side,b).map(i=>c.btn(String(i),crew[i]+' · '+time[i]+' 刻',aboard.includes(i)?'on':b?'done':'',b!==bank)).join('')||'等待靠船','display:grid;gap:5px;margin-top:6px;font-size:13px'),
   'background:'+(b?'#16444380':'#672e2280'));
  c.render(c.note('已用 '+gold(spent+' / 17 刻')+'　·　已抵岸 '+here(side,1).length+' / 4')+
   c.grid(2,[shore(0),shore(1)])+
   c.row(c.btn('sail',(bank?'← 返航':'离舰 →')+(aboard.length?'　'+cost(aboard)+' 刻':''),'hot',!aboard.length),bank?'选一人回去接应':'选一至两人登艇'))
 }
 c.solve=()=>plan().flatMap(p=>[...p.map(String),'sail']);
 c.hint(()=>{const p=plan()[0];return '这一趟让'+p.map(i=>crew[i]).join('和')+(bank?'返航。':'过江。')});
 c.on(k=>{
  if(k==='sail'){
   const prev=spent;
   spent+=cost(aboard);side=cross(side,aboard);bank=1-bank;aboard=[];
   if(spent>17)c.miss('超出 '+(spent-17)+' 刻，继续接应！',Math.min(spent-17,spent-prev)*2);
   else c.sound('pour');
   draw();if(side===15)c.win();return
  }
  const i=+k;
  if(aboard.includes(i))aboard=aboard.filter(j=>i!==j);
  else if(bank)aboard=[i];
  else if(aboard.length===2){c.msg('小艇只能坐两人，再点名字可下船。');return}
  else aboard.push(i);
  draw()
 });draw()
};
// 46. A Hamiltonian chain of nine soup × noodle combinations.
games[46]=c=>{
 const noodles=['白面','绿面','黄面'],soups=['清汤','红汤','菜汤'];
 const name=i=>noodles[i%3]+'·'+soups[Math.floor(i/3)];
 const ok=(x,y)=>x%3===y%3||Math.floor(x/3)===Math.floor(y/3);
 const order=c.shuffle(seq(9)),path=[order[0]];
 function plan(p){
  if(p.length===9)return [];
  for(const n of order)if(!p.includes(n)&&ok(n,p.at(-1))){
   const more=plan([...p,n]);if(more)return [String(n),...more]
  }
  return null
 }
 const draw=()=>c.render(c.note('上一碗　'+gold(name(path.at(-1)))+'　·　'+path.length+' / 9')+
  c.grid(3,order.map(i=>{
   const served=path.indexOf(i),tint=['#f4d49f','#88c575','#e9b547'][i%3];
   const bowl=box(served<0?'≈':served+1,'width:46px;height:24px;line-height:20px;border-radius:2px 2px 26px 26px;border-top:4px solid '+tint+';margin:auto;color:white;background:'+['#67665b','#9f3825','#426352'][Math.floor(i/3)]);
   return c.btn(String(i),bowl+box(name(i),'font-size:12px;white-space:nowrap'),'tile '+(i===path.at(-1)?'on':served>=0?'done':''),served>=0)
  }))+c.row(c.btn('back','退回一碗','',path.length<2)));
 c.solve=()=>plan(path);c.hint(()=>{const p=plan(path);return p?'接下来端 '+name(+p[0])+'。先连出同色的面，再换汤。':'已经没有通路了，退一碗再试。'});
 c.on(k=>{
  if(k==='back'){path.pop();c.miss('重新安排上菜顺序',1)}
  else{
   if(!ok(+k,path.at(-1))){c.miss('面和汤不能同时变');return}
   path.push(+k);
   if(!plan(path))c.msg('后面接不上了，可以退一碗。','bad');else c.sound('collect')
  }
  draw();if(path.length===9)c.win()
 });draw()
};
// 47. Manhattan-distance triangulation. The first two corner readings determine a unique target.
games[47]=c=>{
 const goal=c.rand(25),opened=new Map(),distance=(i,j)=>Math.abs(i%5-j%5)+Math.abs(Math.floor(i/5)-Math.floor(j/5));
 const candidates=()=>seq(25).filter(i=>[...opened].every(([j,d])=>distance(i,j)===d));
 const draw=()=>c.render(c.note('山路 5 × 5　·　已闻香 '+opened.size+' 次')+
  box(c.grid(5,seq(25,i=>c.btn(String(i),opened.has(i)?String(opened.get(i)):'◇',opened.has(i)?(opened.get(i)<=2?'on':'done'):'',opened.has(i)))),'width:min(100%,335px);margin:auto')+
  c.note('数字越小越近　·　只数上下左右，不能斜走'));
 c.solve=()=>goal===0?['0']:goal===4?['0','4']:['0','4',String(goal)];
 c.hint(()=>{const v=candidates();if(v.length===1)return '汤源在第 '+(1+Math.floor(v[0]/5))+' 行、第 '+(1+v[0]%5)+' 列。';return '先看左右两个上角。两数相加减四再除二，就是汤源离第一行的距离。'});
 c.on(k=>{
  const i=+k;opened.set(i,distance(i,goal));draw();
  if(opened.size>4)c.miss('多闻了一处',3);
  if(i===goal){c.win();return}
  if(opened.size<=4)c.msg('离汤源还有 '+opened.get(i)+' 步。')
 });draw()
};
// 48. Flight preview is ballistic. The final drift is added to the launch distance.
games[48]=c=>{
 const winds=c.shuffle([-1,1,2,-2]),goals=winds.map(w=>4+c.rand(2)+Math.sign(w)),start=4;
 let strength=start,t=0,flying=false;
 const sky='<span class="hc-moon"></span>'+svg(
  '<path fill="#17393d" d="M0 60L11 42 20 51 29 38 46 54 57 36 81 61 89 43 100 51V100H0Z"/>'+
  '<path fill="#0e252c" d="M0 70L21 46 42 67 55 54 67 68 92 46 100 54V100H0Z"/>'+
  seq(9,i=>'<g transform="translate('+(13+i*10)+' 70)"><path fill="#142225" stroke="#c7935c" stroke-width=".24" d="M-5 3Q-3 4 0 -5Q3 4 5 3V30H-5Z"/><path stroke="#bc9866" stroke-width=".5" fill="none" d="M-5 4Q0 7 5 4"/></g>').join(''));
 const arc=s=>svg('<path d="M5 78Q'+(5+5*s)+' -42 '+(5+10*s)+' 78" stroke="#ffde8f" stroke-width="2.5" stroke-dasharray="1 7" vector-effect="non-scaling-stroke" stroke-linecap="round" fill="none"/>')+
  marker('<i class="hc-aim"></i>',5+10*s,73);
 function draw(){
  c.render(c.note('已送 '+t+' / 4　·　目标 '+gold(goals[t]+' 号窗')+'　·　'+(winds[t]>0?'顺风 +':'逆风 ')+winds[t])+
   '<div class="hc-sky">'+sky+seq(9,i=>marker('<span class="hc-window '+(i+1===goals[t]?'hc-lit':'')+'">'+(i+1)+'</span>',15+i*10,87)).join('')+
   '<div class="hc-arc">'+arc(strength)+'</div>'+marker('<span data-star>'+mini(c,'F64',42)+'</span>',5,78)+'</div>'+
   c.row(c.btn('-','−','',strength===1),gold('力度 <span class="hc-power">'+strength+'</span>'),c.btn('+','＋','',strength===9),c.btn('send','送出','hot'))+
   c.note('拖炒饭向右，松手抛出。虚线为无风落点。'))
 }
 let aimed;
 c.gesture('.hc-sky',{
  start({u}){aimed=strength;return !flying&&u<=.17},
  move({u,moved,el}){
   if(!moved||!el.isConnected||flying)return;
   const s=Math.max(1,Math.min(9,Math.round(10*(u-.05))));
   if(aimed===s&&el.classList.contains('hc-ready'))return;
   el.classList.add('hc-ready');aimed=s;
   el.querySelector('.hc-arc').innerHTML=arc(s);
   c.root.querySelector('.hc-power').textContent=s
  },
  end({u,v,dx,moved,el}){
   if(!moved||!el.isConnected||flying)return;
   if(dx<12||u>1.1||v<-.3||v>1.3){draw();return}
   aimed=Math.max(1,Math.min(9,Math.round(10*(u-.05))));
   const diff=aimed-strength;
   for(let j=0;j<Math.abs(diff);j++)c.act(diff>0?'+':'-');
   c.act('send')
  },
  cancel(){if(!flying)draw()}
 });
 c.solve=async()=>{for(let i=0;i<4;i++){
  const diff=goals[i]-winds[i]-strength;
  for(let j=0;j<Math.abs(diff);j++)await c.testClick(diff>0?'+':'-');
  await c.testClick('send');while(flying)await c.wait(70)
 }};
 c.hint(()=>'力度加上风力等于窗号。当前力度调到 '+(goals[t]-winds[t])+'。');
 c.on(k=>{
  if(flying)return;
  if(k!=='send'){strength+=k==='+'?1:-1;draw();return}
  flying=true;const x=strength+winds[t],star=c.root.querySelector('[data-star]');
  if(star.animate){
   const width=star.parentNode.parentNode.clientWidth;
   star.classList.add('hc-flying');
   star.animate(seq(31,i=>{const p=i/30;return {transform:'translate('+(p*(strength+winds[t]*p)*width*.10)+'px,'+(-384*p*(1-p))+'px) rotate('+(p*360)+'deg)'}}),{duration:750,fill:'forwards'})
  }
  c.sound('toss');c.later(()=>{
   flying=false;
   if(x!==goals[t])c.miss(x>goals[t]?'送远了，减点力':'离窗口还差一点');
   else {c.pulse('F64',goals[t]+' 号窗开饭了');t++;if(t===4){c.win();return} c.msg('又一家开饭了！','good')}
   draw()
  },770)
 });draw()
};
// 49. Evaporate in batches of three, condense two at a time with a small steam capacity.
games[49]=c=>{
 let steam=0,fresh=0;
 const mist='<span class="hc-mist"><i></i><i></i><i></i></span>';
 const draw=()=>c.render(c.grid(2,[
  '<div class="hc-vessel hc-pot" style="--vapor:'+steam/4+'"><div class="hc-fire"></div>'+mist+mini(c,'P65',94)+
  box('蒸汽 '+gold(steam+' / 4'))+c.bar(steam,4)+'</div>',
  '<div class="hc-vessel hc-water"><div class="hc-bowl">'+mini(c,'I054',88)+'<span style="height:'+fresh/6*100+'%"></span></div>'+
  box('淡水 '+gold(fresh+' / 6'))+c.bar(fresh,6)+'</div>'
 ])+c.note('汽锅上滑添火　蒸汽 +3<br>右拖到碗冷凝　蒸汽 −2　淡水 +2')+
 c.grid(3,[c.btn('heat','添火','hot'),c.btn('cool','冷凝'),c.btn('cook','下米',fresh===6?'on':'')]));
 function resetPot({el}){
  el.style.removeProperty('--fan');el.style.removeProperty('--roll');
  c.root.querySelector('.hc-water')?.classList.remove('hc-over')
 }
 c.gesture('.hc-pot',{
  move({el,dx,dy,target,moved}){
   if(!moved)return;
   const fan=-dy>Math.abs(dx);
   el.style.setProperty('--fan',fan?Math.min(1.6,-dy/40):0);
   el.style.setProperty('--roll',(fan?0:Math.max(0,Math.min(el.offsetWidth+5,dx)))+'px');
   c.root.querySelector('.hc-water').classList.toggle('hc-over',!!target?.closest('.hc-water'))
  },
  end(info){
   const {el,target,dx,dy,moved}=info;
   resetPot(info);if(!moved||!el.isConnected)return;
   if(target?.closest('.hc-water'))c.act('cool');
   else if(dy< -26&&-dy>Math.abs(dx))c.act('heat')
  },
  cancel:resetPot
 });
 c.solve=()=>['heat','cool','heat','cool','cool','cook'];
 c.hint(()=>fresh===6?'水已够，点下米。':steam>=2?'现在可以冷凝两滴水。':'汽锅刚好留出了空位，添火。');
 c.on(k=>{
  if(k==='heat'){
   if(steam>1){c.miss('汽锅要溢出了，先冷凝');return}
   steam+=3;c.sound('sizzle');c.pulse('P65','蒸汽升起')
  }else if(k==='cool'){
   if(steam<2||fresh>=6){c.miss(fresh>=6?'水已经够了':'还差一些蒸汽');return}
   steam-=2;fresh+=2;c.sound('pour');c.pulse('I054','收露 '+fresh+' / 6')
  }else if(fresh===6){c.pulse('I065','下米开煮');c.win();return}
  else {c.miss('淡水还不够，先别下米');return}
  draw()
 });draw()
};

// 50. Time advances only after moving. A patrol can be waited out at a safe corner.
games[50]=c=>{
 const walls=[12,14,16],route1=[5,6,11,10],route2=[9,8,13,8],phase=c.rand(4);
 let place=15,time=0;
 const guards=t=>[route1[t%4],route2[(t+phase)%4]];
 const close=(x,y)=>Math.abs(x%5-y%5)+Math.abs(Math.floor(x/5)-Math.floor(y/5))<=1;
 const next=([x,t])=>seq(20).filter(y=>close(x,y)&&!walls.includes(y)&&!guards(t+1).includes(y)&&!guards(t).includes(y)).map(y=>[String(y),[y,(t+1)%4]]);
 const plan=(p=place,t=time)=>search([p,t%4],a=>a[0]===4,next);
 const best=plan()?.length;
 function draw(){
  const now=guards(time),future=guards(time+1);
  c.render(c.note('第 '+time+' 步　·　'+gold(best+' 步以内满分'))+
   box(c.grid(5,seq(20,i=>{
    const wall=walls.includes(i),me=i===place;
    const label=me?'我':wall?'▧':i===4?'膳':now.includes(i)?'卫':future.includes(i)?'巡':'·';
    return c.btn(String(i),label,(future.includes(i)||now.includes(i))?'hot':me?'on':i===4?'done':'',wall||!close(i,place))
   })),'max-width:337px;margin:auto')+
   c.note('卫与巡都要避开。点相邻格移动，点「我」等待。'))
 }
 c.solve=()=>plan();c.hint(()=>{const step=+plan()[0];return step===place?'原地等一轮，让巡卫先过去。':'下一步，走到第 '+(1+Math.floor(step/5))+' 行、第 '+(step%5+1)+' 列。'});
 c.on(k=>{
  const i=+k;
  if(guards(time).includes(i)||guards(time+1).includes(i)){c.miss('巡卫在前面，先别过去');return}
  if(!plan(i,time+1)){c.miss('那里退不出来，先换一步');return}
  place=i;time++;if(time>best)c.miss('绕了一点路',1);else c.sound('tap');
  draw();if(place===4)c.win()
 });draw()
};
// 51. Independent parallel stations share no timer. The six batches are indivisible.
games[51]=c=>{
 const names=['汤羹','时蔬','蒸品','面点','粥品','凉菜'],counts=[18,20,16,18,13,15],times=[125,55,105,75,95,85],images=['I126','I007','I131','I020','I065','I130'];
 const order=c.shuffle(seq(6)),jobs=[[],[],[]];
 let pick=-1;
 const done=()=>jobs.flat(),sum=(arr,source)=>arr.reduce((a,i)=>a+source[i],0);
 function draw(){
  c.render(c.note('已分配 '+gold(sum(done(),counts)+' / 100 道')+'　·　拖入灶位，每灶 180 分')+
   c.grid(3,order.map(i=>c.btn(String(i),box(mini(c,images[i],31)+names[i],'white-space:nowrap')+box(counts[i]+' 道 · '+times[i]+' 分','font-size:12px;white-space:nowrap'),'tile hc-job '+(done().includes(i)?'done':pick===i?'on':''),done().includes(i))))+
   c.grid(3,jobs.map((batch,i)=>c.btn('to'+i,box(['甲','乙','丙'][i]+'灶 '+sum(batch,times)+' 分','font-size:13px;white-space:nowrap')+box(batch.map(j=>names[j]).join('·')||'空灶','font-size:12px')+box('<div style="background:#daa457;height:4px;width:'+100*sum(batch,times)/180+'%"></div>','width:100%;background:#64605866'),'tile hc-stove '+(sum(batch,times)===180?'done':''),pick<0)))+
   c.row(c.btn('reset','重新排灶','',!done().length),c.btn('fire','开火','hot',done().length!==6)))
 }
 carry(c,'.hc-job','.hc-stove',el=>mini(c,images[+el.dataset.act],52),
  (el,dest)=>{const key=dest.dataset.act;c.act(el.dataset.act);c.act(key)},
  (el,dest)=>{
   const total=sum(jobs[+dest.dataset.act.at(-1)],times)+times[+el.dataset.act];
   dest.dataset.preview=total>180?'超时 '+(total-180)+' 分':total+' / 180 分';
   return total<=180
  });
 c.solve=()=>[...seq(6,i=>[String(i),'to'+Math.floor(i/2)]).flat(),'fire'];
 c.hint(()=>'一共五百四十分钟，三口灶要刚好排满。把汤羹和时蔬、蒸品和面点、粥品和凉菜分别放在一起。');
 c.on(k=>{
  if(k==='reset'){jobs.forEach(j=>j.length=0);pick=-1;c.miss('重新分了一次工',2)}
  else if(k==='fire'){if(done().length===6)c.win();return}
  else if(k.startsWith('to')){
   const i=+k.at(-1);
   if(sum(jobs[i],times)+times[pick]>180){c.miss('这口灶来不及，换一口试试');return}
   jobs[i].push(pick);c.pulse(images[pick],names[pick]+'入'+['甲','乙','丙'][i]+'灶');pick=-1;c.sound('collect')
  }else{pick=+k;c.sound('tap')}
  draw()
 });draw()
};
// 52. Complete the imperial banquet, then harmonize all three found utensils for the final soup.
games[52]=c=>{
 const trays=['备羽盘','过渡盘','凤凰盘'],sizes=['短','中','长'],places=[0,0,0];
 let picked=-1,stage=0,changes=0;
 const light=c.shuffle([0,1,2]);
 const can=(a,i,j)=>i!==j&&a.includes(i)&&(!a.includes(j)||a.indexOf(j)>a.indexOf(i));
 const moves=()=>search(places,a=>a.every(v=>v===2),a=>seq(3).flatMap(i=>
  seq(3).filter(j=>can(a,i,j)).map(j=>[String(i)+j,a.map((v,k)=>k===a.indexOf(i)?j:v)])));
 const max=moves().length;
 const pulse=(a,j)=>a.map((v,i)=>i===j?v:(v+1)%4);
 const plan=()=>search(light,a=>a.every(v=>v===3),a=>seq(3,i=>['p'+i,pulse(a,i)]));
 // An odd total is required for the three lamps to reach three.
 const goal=plan().length;
 const tools=['T01','T02','T03'],toolNames=['永灵刀','转龙壶','魔圣铜器'];
 // The transparent dish has a centred head, two wings and a curling tail.
 const feather=k=>'<span class="hc-feather" style="--length:'+(54+22*k)+'%">'+svg(
  seq(5,i=>'<g transform="translate(0 '+(5+i*3)+') rotate('+(-4*i)+' 9 10)">'+
   '<path d="M4 9C35 -3 52 23 90 11" fill="none" stroke="#967237" stroke-width="4.4"/>'+
   '<path d="M4 8C35 -4 52 22 90 10" fill="none" stroke="#fff9d2" stroke-width="3.6"/>'+
   '<ellipse cx="91" cy="9" rx="6" ry="2.6" fill="#ffd566" stroke="#aa7924" stroke-width=".7"/></g>').join(''),'100 36')+
  '<b>'+sizes[k]+'</b></span>';
 function bird(layers=places){
  if(layers.every(p=>p===2))return '<div class="hc-bird"><span class="hc-complete">'+mini(c,'F69',106)+'</span></div>';
  return '<div class="hc-bird">'+mini(c,'F69',106)+
   '<span class="hc-head">'+mini(c,'F69',106)+'</span>'+
   layers.map((p,k)=>p===2?'<span class="hc-plume'+k+'">'+mini(c,'F69',106)+'</span>':'').join('')+'</div>'
 }
 function caption(dish,message){
  return '<div class="hc-banquet">'+dish+'<div>'+message+'</div></div>'
 }
 function draw(){
  if(stage===0){
   const fitted=places.filter(i=>i===2).length;
   const feathers=seq(3,i=>{
    const tiers=places.map((p,k)=>p===i?feather(k):'').join('');
    return c.btn('f'+i,'<span class="hc-plate">'+tiers+'</span>'+trays[i],'tile hc-tray '+(picked===i?'on':i===2?'done':''),picked<0&&!places.includes(i))
   });
   c.render(caption(bird(),gold('凤凰水晶　'+fitted+' / 3')+
    box(fitted===3?'双翼已齐，展翅上席！':picked<0?'拖最上层羽片到凤凰盘。<br>长羽不能压短羽。':'点另一盘放下羽片，<br>点原盘取消。'))+
    c.grid(3,feathers)+
    c.row(c.btn('serve','展翅上席','hot'),'移盘 '+changes+' / '+max+' 次'))
  }else{
   const ready=light.every(v=>v===3),total=light.reduce((a,b)=>a+b);
   const soup='<div class="hc-soup" style="--vapor:'+total/9+'"><span class="hc-mist"><i></i><i></i><i></i></span>'+mini(c,ready?'F70':'P70',94)+'</div>';
   c.render(c.note('药膳宴胜出！阿飞却受药物控制。')+caption(soup,gold('唤回阿飞　'+total+' / 9')+
    box(ready?'三宝同亮，合力煮汤！':'点一件厨具或拖入锅中，另两件各亮一格。满三格再亮归零。'))+
    c.grid(3,tools.map((tool,i)=>c.btn('p'+i,mini(c,tool,50)+box(toolNames[i],'font-size:13px;white-space:nowrap')+
     '<span class="hc-lamps" aria-label="已亮 '+light[i]+' 格">'+seq(3,j=>'<i class="'+(light[i]>j?'hc-glow':'')+'"></i>').join('')+'</span>','tile hc-relic '+(light[i]===3?'done':''))))+
    c.row(c.btn('soup',mini(c,'F70',33)+' 合力煮汤','hot'),'已点 '+changes+' / '+goal+' 次'))
  }
 }
 carry(c,'.hc-tray:has(.hc-feather)','.hc-tray',el=>feather(places.indexOf(+el.dataset.act[1])),(el,dest)=>{
  const from=+el.dataset.act[1],to=dest.dataset.act;
  if(!places.includes(from))return;
  if(picked>=0&&picked!==from)c.act('f'+picked);
  if(picked<0)c.act('f'+from);
  c.act(to)
 },(el,dest)=>{
  const from=+el.dataset.act[1],to=+dest.dataset.act[1];
  if(from===to)return true;
  if(!can(places,from,to))return false;
  const layers=[...places];layers[layers.indexOf(from)]=to;
  c.root.querySelector('.hc-bird').outerHTML=bird(layers);
  return true
 },()=>{
  const dish=c.root.querySelector('.hc-bird');
  if(dish)dish.outerHTML=bird()
 });
 function previewLights(next){
  c.root.querySelectorAll('.hc-relic').forEach((button,i)=>button.querySelectorAll('.hc-lamps i').forEach((lamp,j)=>lamp.classList.toggle('hc-glow',next[i]>j)));
  return true
 }
 carry(c,'.hc-relic','.hc-soup',el=>mini(c,tools[+el.dataset.act[1]],55),el=>c.act(el.dataset.act),
  el=>previewLights(pulse(light,+el.dataset.act[1])),()=>previewLights(light));
 c.solve=()=>[...moves().flatMap(m=>['f'+m[0],'f'+m[1]]),'serve',...plan(),'soup'];
 c.hint(()=>{
  if(stage===0){const m=moves()[0];return m?'把'+trays[+m[0]]+'最上面的羽片移到'+trays[+m[1]]+'。':'双翼已齐，点展翅上席。'}
  const p=plan();return p.length?'下一手点'+['永灵刀','转龙壶','魔圣铜器'][+p[0][1]]+'，其余两件各进一格。':'三宝已经齐亮，合力煮汤。'
 });
 c.on(k=>{
  if(k==='serve'){
   if(moves().length){c.miss('还没把三层羽片都移到凤凰盘');return}
   changes=0;stage=1;c.pulse('F69','凤凰展翅');c.msg('凤凰展翅，御前比试获胜！','good')
  }else if(k==='soup'){
   if(!light.every(v=>v===3)){c.miss('得让三件厨具同时亮满');return}
   c.win();return
  }else{
   const i=+k.at(-1);
   if(!stage){
    if(picked<0||picked===i){picked=picked===i?-1:i;draw();return}
    if(!can(places,picked,i)){c.miss('长羽不能压短羽，换一只盘。');return}
    const k=places.indexOf(picked);
    places[k]=i;picked=-1;c.pulse(places.every(p=>p===2)?'F69':'P69',sizes[k]+'羽入'+trays[i])
   }else{
    light.splice(0,3,...pulse(light,i));c.pulse(light.every(v=>v===3)?'F70':tools[i],toolNames[i]+'启灵')
   }
   if(++changes>(stage?goal:max))c.miss(stage?'多点了一次':'多移了一次',1);else c.sound(stage?'good':'flip')
  }
  draw()
 });draw()
};

})();
