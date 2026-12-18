// 菊下楼、阳泉酒家、广州赛场与修行初程。分支对白为本作改写。
(() => {
'use strict';
const mao='小当家',mei='嘟嘟',zhou='及第师傅',q='阿Q',lei='雷花',fei='阿飞',si='四郎';
const episodes=[];
function chapter(n,dish,before,paths,mid,after){
 const choices=paths.map(([label,...lines])=>({label,lines}));
 episodes.push({n,dish,before,choices,mid,after});
}
chapter(2,'D03',[
 ['李提督','我还想吃一回阿贝做的麻婆豆腐。那一盘，我尝出了六种滋味。'],
 ['绍安','麻、辣、烫、香、色。第六味嘛，我早就知道了。'],
 ['阿玲','阿昴，你怎么翻起咱家的粮缸来了？']
],[
 ['回想那脆生生的一口',[mao,'刚咬下去，豆腐滑得很。再嚼一下，齿间就有东西酥酥地裂开。'],['阿玲','酥！难怪你连豆腐都顾不上切。']],
 ['想想娘当年怎么待客',[mao,'娘最怕客人吃不尽兴。哪怕厨房里缺了肉，她也一定有办法。'],['阿玲','我想起来了，娘让我端过一大盆泡好的豆子！']]
],[
 ['绍安','听见肉末在油锅里作响了吗？这就是第六味，酥！'],
 [mao,'我用黄豆。留一点颗粒，炒酥以后拌进豆腐里。']
],[
 ['李提督','这股豆香……当年阿贝用黄豆代肉，竟叫我惦记了这么多年。'],
 ['李提督','阿昴，你赢了。要掌管菊下楼，还得去广州考取特级厨师资格。'],
 [mao,'姐，灶上的火先交给你。我一定戴着徽章回来！']
]);
chapter(3,'D04',[
 [mei,'你就是从四川来的阿昴？进了阳泉酒家，头一关可得听我爹的。'],
 [zhou,'炒一盘青江菜。'],
 [mao,'这就好！……咦？师傅，您只吃了一口，怎么把筷子放下了？']
],[
 ['尝一片菜叶',[zhou,'闭上眼再嚼嚼。'],[mao,'菜是脆的，可咽下去，舌根怎么有股土味？']],
 ['请嘟嘟尝一口',[mei,'你尝尝菜梗，像不像下过雨的泥地？'],[mao,'真的！我在四川也这么炒，从没吃出过这味道。']]
],[
 ['十全大师','小伙子，菜洗得干净，汆菜的那锅水，你尝过没有？'],
 [mao,'原来是水！加一点鸡油和花生油，让油衣护住菜叶。']
],[
 [zhou,'这回，筷子一夹就闻得到菜香。你可以留下了。'],
 [mao,'那位指点我的老爷爷，到底是什么人啊？'],
 [mei,'连十全大师都认不出？快跟上，后厨还有一大堆活儿呢！']
]);
chapter(4,'D05',[
 [q,'新来的，别挡着我干活！'],
 [mao,'嘟嘟，我一来，阿Q师兄就没给过我好脸色。'],
 [mei,'店里的老规矩，进来一个人，就得有人走。这回恐怕要轮到他了。']
],[
 ['夜里去灶间看看',[mao,'都这个时辰了，怎么还有切菜声？'],[q,'嘘！我再练完这筐青椒就走。']],
 ['帮忙收拾案板',[mao,'这盆肉丝切了又切，粗细都快挑不出毛病了。'],[q,'还差得远呢。白天腾不出手，我只能趁夜里练。']]
],[
 [mao,'他们都说你偷懒，可我还没见谁练到这么晚。'],
 [q,'师傅要的青椒肉丝，夹起来得根根一样细。我的手老是偏。']
],[
 [q,'这一排，连尾巴都齐了。你小子还真肯陪我熬。'],
 [mao,'光切得齐还不够。咱们一起做一盘，让师傅也舍不得放下筷子！'],
 [mei,'天都快亮了。要是能把那条老规矩也一道打破，该多好。']
]);
chapter(5,'D05',[
 [q,'我已经离开阳泉酒家了，你怎么还追出来？'],
 [mao,'昨晚说好了一起做青椒肉丝。怎么，想一个人把菜吃了？'],
 [mei,'瞧，这一筐刚熟透的柿子，甜得都要流出来啦。']
],[
 ['舀一点果肉尝尝',[q,'这柿子甜得柔和。加进酱里，肉丝还能留住鲜味。'],[mao,'那就把果肉压成泥，我来试咸淡。']],
 ['给酱汁找个搭档',[mao,'白糖一下锅就只剩一股甜。换成这时节才有的果香，怎么样？'],[q,'熟柿子！快，把最软的那两个递给我。']]
],[
 [q,'酱油压住青椒的生味，柿子又能托起肉香。'],
 [mao,'掌勺的交给你，师兄。今天做咱们自己的青椒肉丝。']
],[
 [zhou,'我还想再夹一筷子。阿Q，阳泉酒家欢迎你回来。'],
 [q,'师傅，我想回上海，去帮我爹。好久没觉得做菜这么痛快了！'],
 [mao,'下回见面，咱们再比比谁的肉丝切得细！']
]);
chapter(6,'D06',[
 [mei,'广州饺子大赛快到了！爹要带凤凰翡翠饺去参赛。'],
 [zhou,'菠菜揉进面皮，翡翠作羽。摆盘时，两翼得像要飞起来。'],
 ['广州饺子馆老板','那对饺子兄弟满街表演火焰绝活，好几家参赛的店却都出了事。']
],[
 ['守住酒家的招牌菜',[mao,'师傅，您再摆一回凤凰，让我记住每一片羽毛的位置。'],[zhou,'站在客人这边看，两翅一高一低，气势就散了。']],
 ['请嘟嘟一起摆盘',[mei,'我先摆左边，你照着摆右边。看谁先把凤尾接上！'],[mao,'来！翅尖朝外，靠近身子的饺子摆紧一点。']]
],[
 [mei,'不好了！饺子兄弟对我爹下了手，他的手受伤了！'],
 [mao,'师傅，您坐下。这一盘凤凰翡翠饺，让我替您摆完。']
],[
 [zhou,'这双手一时还握不稳锅。阿昴，阳泉酒家这次得靠你了。'],
 [mao,'我来参赛？可我连您的饺子都还没学全！'],
 ['十全大师','那就做你自己的饺子。明天，摆出能叫广州人停下脚步的味道！']
]);
chapter(7,'D08',[
 ['武雄','火焰一起，香气能飘过半条街！谁还会去吃那边的煎饺？'],
 [mei,'阿昴，客人全跑到饺子兄弟那儿了。刚才那一桌，连一只都没吃完！'],
 [mao,'给我尝尝。……这味道不对，有人动过我们的饺子！']
],[
 ['撤下整盘重做',[mao,'这批不能上桌。嘟嘟，帮我再擀一叠皮！'],[mei,'好！客人散了也能再请回来。']],
 ['从煎锅找回香气',[mao,'先停锅。咱们重包一批，还得让客人隔老远就闻见香味。'],[mei,'灶边还有一大锅骨汤，正冒着热气呢。']]
],[
 [mao,'把骨汤顺着锅边浇下去。水汽一散，鲜味全留在脆底上。'],
 ['朗文大师','小伙子，老头子能在这儿坐坐，讨一碟煎饺吃吗？']
],[
 ['朗文大师','咔嚓一声，汤香就从饺子底钻出来了！再给我来一碟。'],
 [mei,'阿昴，那位老人家是朗文大师！你看，后头的人都排到街口了。'],
 [mao,'好嘞！下一锅马上就来！']
]);
chapter(8,'D09',[
 ['饺子大赛主持人','昨天两边卖出的饺子一样多！今天加赛，一盘定胜负！'],
 ['武雄','睁大眼瞧瞧，我们兄弟把一整条巨龙搬上了桌！'],
 [mei,'糟了，咱们笼里的也是一条龙。连盘起来的样子都这么像。']
],[
 ['先请客人等等',[mao,'大师，先别急着动筷。我们这条龙还没睡醒呢。'],['朗文大师','哦？那我倒要看看，你准备怎么叫醒它。']],
 ['再给龙头一点热气',[mei,'你把两种不同的皮叠在龙头底下，难道就是为了这一刻？'],[mao,'对。待会儿揭开蒸笼，仔细瞧着它的眼睛。']]
],[
 [zhou,'两层面皮受热后胀得不一样多。差的那一截，正好能把龙头托起来。'],
 [mao,'让热气沿着龙身走，一直送到龙首！']
],[
 [mei,'抬起来了！它真的昂起头了！'],
 ['朗文大师','皮薄馅鲜，还让满桌的人都看呆了。这道升龙饺子当得起头名！'],
 [mao,'师傅，咱们赢了！这条龙，飞起来了！']
]);
chapter(9,'D11',[
 [zhou,'李提督和朗文大师都推荐你参加特级厨师考试。进了场，可没人替你答题。'],
 ['阿玲','阿昴！我从四川把娘留下的厨具和调料都带来了。'],
 ['初试评审长','初试做面。请用你们的面，讲清楚这四个字，国士无双！']
],[
 ['看看别人的案台',[mei,'有人搬来了山珍海味。你要怎么跟他们比？'],[mao,'再多的配料，要是让人忘了嘴里的面，还有什么意思呢？']],
 ['打开姐姐的包袱',['阿玲','娘留下的东西里，有好些外头的厨师看都不会看。'],[mao,'娘总说，碰上难题，先回头看看手里最平常的东西。']]
],[
 [mao,'题眼就在面上！只靠一根面条，能让人记它一辈子吗？'],
 [mei,'把题签拼好，放在案头，别让这些花哨的配料扰乱了心思。']
],[
 [mao,'我想好了。就做一碗光凭面条也能独一无二的面！'],
 [mei,'面粉、擀面杖……还缺什么？'],
 [mao,'石头！姐从四川带来的那块石头，怎么不见了？']
]);
chapter(10,'D11',[
 [mei,'我回去找！你先和面，别白白丢了时间！'],
 [mao,'偏偏少了它，我连面都和不了。'],
 ['初试评审长','小单的八宝面，合格！请下一位呈上作品。']
],[
 ['稳住灶上的水',[mao,'水先烧着。嘟嘟一回来，我就能开工。'],['小韩','我的超级浓缩面都盛好了，你锅里还只有清水？']],
 ['看看阿飞的面',[mao,'那么纤细的面条，在他手里一根也没断。'],['阿飞','我的绝代佳人面已经好了。你等的东西还没到吗？']]
],[
 [mei,'阿昴，接住！……你怎么把石头扔进锅里了？'],
 [mao,'我要的是四川老家的碱水。用它和出的面，咬下去才有弹性！']
],[
 ['初试评审长','小韩、芝琳、阿飞，合格！现在只剩最后一个名额。'],
 [mei,'你的面还没下锅，王虎已经举手了！'],
 [mao,'再给我一点时间。这团面，终于能在手心里弹回来了。']
]);
chapter(11,'D11',[
 ['王虎','最后一席归我了！各位，请尝尝这碗东坡肉面。'],
 ['初试评审长','肉炖得好，可离开这块肉，你的面还剩下什么？不合格。'],
 [mei,'该你了，阿昴。你真打算连一滴汤都不放？']
],[
 ['请评审只尝一根',[mao,'请先夹起一根。用筷子轻轻扯一扯。'],['初试评审长','哟，拉了这么长，还没断。']],
 ['让面条自己说话',[mao,'请趁热尝，先别放调料。'],['初试评审长','这碗里只剩下面了。你倒是把退路全堵死了！']]
],[
 [mao,'一根好面，伸出去能拉长，松了手还得能弹回来。'],
 [mei,'让我看看，那块不起眼的石头究竟有多大的能耐。']
],[
 ['初试评审长','越嚼越香，连最后一根也这么有劲道。最后一席，刘昴星！'],
 [mao,'嘟嘟，赶上了！多亏你把石头带回来。'],
 ['雷花','五位，欢迎来到斗味场。现在才是正式考试。']
]);
chapter(12,'D17',[
 ['雷花','这一场，交给我一碗面非面。看着像面，做法却要跳出面条的老路。'],
 [mao,'鲶鱼肉细，去掉骨头，捣成泥……奇怪，怎么一点味道都没有？'],
 ['阿飞','先放下勺子。你尝不出味道了，对不对？']
],[
 ['问阿飞为什么帮忙',[mao,'少一个对手，你拿到徽章的机会就大一分。为什么还要帮我？'],[fei,'我小时候挨饿，阿贝师傅给过我一顿饭。今天该轮到我了。']],
 ['听阿飞讲过去',[fei,'我饿得走不动的时候，是你娘给了我热饭。她可没问过我是谁。'],[mao,'原来你也吃过娘做的饭……谢谢你，阿飞。']]
],[
 [mao,'能尝出鲜味了！我还有时间，把鱼泥装进袋里。'],
 [mei,'一口气挤成细条，别让鱼泥断在半路！']
],[
 [mao,'瞧，白白的鱼面，在汤里一根根浮起来了！'],
 [fei,'再咬一口。光看形状，你觉得过得了雷花那一关吗？'],
 [mao,'糟了，牙齿还没使劲，整根就散了！']
]);
chapter(13,'D17',[
 [mao,'怎么才能留住鲶鱼的嫩，又让人越嚼越有劲？'],
 [mei,'你手里那片鱿鱼，扯了半天还没扯断呢。'],
 [mao,'就用它！我给每根鱼面穿一条筋。']
],[
 ['把鱿鱼切得更细',[mao,'芯要细，太粗了，一口咬下去只尝得到鱿鱼。'],[mei,'细到能藏进鱼肉里，又不怕一拉就断！']],
 ['试试鱼面的中心',[mao,'把鱿鱼丝放在正中间，四周裹满鲶鱼肉。'],[mei,'外面软，里面弹。嚼起来准有意思！']]
],[
 ['雷花','时间快到了。今天每个人都得试吃对手的面，给对方打分。'],
 [mao,'最后几根，得把鱿鱼丝从头穿到尾。']
],[
 [fei,'先尝到鲶鱼的鲜，再咬到有弹性的芯。你的面成了。'],
 ['雷花','芝琳的墨鱼汁炒米粉用了禁药。小单的猫耳朵仍然用了面粉。两人淘汰。'],
 ['雷花','小韩、阿飞、刘昴星，留在原位。把你们的评分交上来。']
]);
chapter(14,'D17',[
 ['雷花','互评的第一名是小韩。我想请你再看一眼这两张分数单。'],
 ['小韩','他们亲手给我打的分，难道还能收回去？'],
 ['雷花','我问的是，你给他们的分数。']
],[
 ['看小韩给鱼面的分',[mao,'他尝到鱿鱼芯时明明很惊喜，笔下却只肯给这么一点分。'],[fei,'你再看他给我的那张。']],
 ['看阿飞的马铃薯面',[fei,'做得好的地方，该给对手的分我一分也没扣。'],[mao,'可小韩给咱俩的分，都低得离谱！']]
],[
 ['雷花','为了赢就故意压低对手的分数。小韩，你失去了做评审的公正，淘汰。'],
 ['雷花','最后一题。把自己也当成坐在对面的厨师，公正地评一评自己的面。']
],[
 [mao,'今天这碗面，我已经尽了全力。明天，我还想做得更好！'],
 ['雷花','阿飞，刘昴星，你们都通过了。收好这枚特级厨师徽章。'],
 [fei,'下次再见面，我想尝尝你说的那碗更好的面。']
]);
chapter(15,'D23',[
 [mei,'阿昴，路边躺着个孩子！快拿个包子来！'],
 [si,'我叫四郎，也是一名特级厨师。刚才嘛……只是一时肚子饿。'],
 ['四郎母亲','你们来得正好。新来的鲍大人连着几顿饭都不满意，这可怎么办？']
],[
 ['去看看鲍大人',['鲍大人','撤了撤了！一看见这满桌油光，我就胸口发闷。'],[mao,'他手里的扇子一下都没停过。今天也太热了！']],
 ['问四郎今天的天气',[si,'这太阳底下走两步就一头汗。要有颗酸梅含着就好啦！'],[mao,'说得我嘴里都冒酸水了。大人也许正缺这个。']]
],[
 [mao,'暑气叫人没胃口。来盘轻快的炒饭，拌上酸梅试试！'],
 [si,'梅子都挤在一头可不成，得叫他每一勺都吃到酸香。']
],[
 ['鲍大人','酸溜溜的，吃着吃着，肚子居然饿了。再添一盘！'],
 [si,'我可服了！阿昴，你上路的时候带上我吧。'],
 [mei,'那你先把碗洗了，四郎大厨师！']
]);
chapter(16,'D24',[
 [mao,'这儿就是云南曲青村？及第师傅说，来这儿一定要拜访贾雄大师。'],
 ['颜丽','爷爷已经去世了。我叫颜丽，现在曲青菜馆交给我了。'],
 ['颜丽','偏偏连总督要来吃爷爷的锅巴。他没留下做法，只留下了这些东西。']
],[
 ['请颜丽拿出旧器具',['颜丽','你看，两半铁器合在一起，正好是个圆球。'],[mao,'里面这么光滑，爷爷一定常常拿它做菜。']],
 ['听听总督的要求',[si,'锅巴配热汁，浇上去嗞啦一声，谁不会呀？'],['颜丽','总督要的是爷爷当年的手艺。寻常锅巴哪儿瞒得过他。']]
],[
 [mei,'桌上连普通的锅巴模子都没有，倒是这铁球，怎么摆都能滚。'],
 [mao,'把两半的接缝对齐，试试能不能让一层饭贴满整个内壁。']
],[
 [mao,'成了！米饭贴着铁球受热，脱出来就是一个空心的锅巴球。'],
 ['颜丽','原来是这么回事……能不能把刚才的手法再教我一遍？'],
 [mei,'阿昴，你瞧她盯着铁球的样子，连我们说话都没听见。']
]);
chapter(17,'D24',[
 [si,'开门！颜丽，你学会了铁球的用法，怎么就把我们锁起来了！'],
 ['颜丽','连总督，锅巴球已经做好了。这就给您浇上热汁。'],
 ['连总督','慢着。贾雄当年端上来的锅巴，外面连一滴汁都没有。']
],[
 ['想想热汁藏在哪里',[mao,'外面干干的，敲开却有热汁。那就得把汁藏进球里。'],[mei,'可要是提早浇进去，锅巴不就整个泡软了？']],
 ['想想为什么得用铁球',[mao,'平底锅也能做锅巴。特地做成个空心球，是要留地方装东西！'],[si,'我明白啦！得让馅儿住到锅巴里去。']]
],[
 [mei,'总算赶上了。阿昴，连总督还在等！'],
 [mao,'先有一层酥壳，再把热馅封进去。这一回，让客人亲手敲开。']
],[
 ['连总督','咔的一声，热馅全涌出来了！就是它，贾雄的锅巴！'],
 ['颜丽','我以为只要做出那个圆球，就能重现爷爷的手艺……'],
 [mao,'你是他的传人。下次，让总督亲口尝到你做的这一盘吧。']
]);
chapter(18,'D26',[
 [si,'总算走出这片林子了！怎么这翡翠馆的人，脸上连一点血色都没有？'],
 ['小兰','粥……快把红粥给我！'],
 ['奇颜','你们看，我只要一端起这锅粥，全家人就都听我的。']
],[
 ['把小兰带离饭桌',[mei,'小兰，看看我。刚才你爹娘连碗都快抢破了，你们平时也这样吗？'],['小兰','我也不想抢。可一看见那抹红色，就什么都忘了。']],
 ['盯紧奇颜的粥锅',[si,'明明吃得那么急，怎么一离开桌子就没力气了？'],[mao,'奇颜在用这锅粥控制他们。得想办法让他们醒过来。']]
],[
 [mei,'他打的是这一家人的家产的主意！阿昴，咱们怎么办？'],
 [mao,'把红苋菜、南瓜和绿豆端来，再加松子和龙眼。给他们熬一锅五色彩虹粥！']
],[
 ['小兰','是南瓜的甜味！娘，爹，你们也来尝尝！'],
 ['胡夫人','小兰，你脸上终于有血色了。我们有多久没好好吃过一顿饭了？'],
 [mao,'奇颜的算盘落空了。现在，大家可以安安心心坐下来吃饭啦。']
]);
const games={};
for(const e of episodes) e.game=c=>games[e.n](c);
window.Arcs.push(...episodes);
const boards=[
 ['黄豆捣酥','轻捣每臼黄豆，让剩余次数恰好归零，再下锅炒酥。多捣会变成糊。'],
 ['双油护青','横划菜叶淋鸡油，竖划淋花生油。也可以点箭头切换整行或整列的油膜，给九片菜叶都覆上金边。'],
 ['刀下见齐','点刻度给青椒和肉丝下刀，再点一次可收回。按标出的份数均匀切完两条。'],
 ['熟柿量甜','用五勺盅和三勺盅，在大盅中量出正好四勺柿泥。上滑装满，下滑倒空，滑向另一盅倒到空或满。'],
 ['翠羽照影','对照左翼，轻点右侧的翡翠饺调整朝向。让四对凤羽沿中线互为镜像。'],
 ['骨汤脆底','每回合给一只浇汤降温，或把火候刚好到 5 的煎饺铲起。其余煎饺各升 1 格。'],
 ['蒸笼升龙','依次送入三股蒸汽，让双层皮的膨胀差达到标记，托起龙头。过高会撑破皮。'],
 ['初试拆题','把四枚题签排成「国士无双」。每次只能把一枚题签移到最前端。'],
 ['碱水和面','滴入碱水加一格，揉一回面筋度翻倍。用有限的手数正好达到目标筋度。'],
 ['拉面回弹','向右拖动面团，拉到金色区松手。也可以按住拉面键，或点一下开始、再点一下停住。完成三轮即可。'],
 ['鱼泥不断','沿凹槽按住滑动或逐格点击，经过全部白格再入汤。只能横竖前进，原路退一格可撤回。'],
 ['穿芯鱼面','移动鱿鱼丝，对准鱼面截面的空心再往前穿。穿过四片，留住弹牙的芯。'],
 ['秉公评面','考后复盘。三张练习评分单里藏着漏记和错记的分数，按照评语补全三栏，再逐张盖印。'],
 ['酸梅落点','在炒饭上摆四颗酸梅。每行每列都要一颗，避开已有配料的位置。'],
 ['铁球合缝','拨动铁球的三圈铜环，让所有金点回到正上方。拨外圈时会带动相邻的内圈。'],
 ['锅巴藏馅','铺饭做底，用两种不同的馅料装满中层，然后铺饭封顶。三层都要恰好装满。'],
 ['五色彩虹粥','从左上角开始，点选食材改变相连米粒的颜色，吸收相邻同色米粒。让整锅粥融为一色。']
];
episodes.forEach((e,i)=>{[e.task,e.rule]=boards[i]});
const seq=n=>Array.from({length:n},(_,i)=>i);
const turn=(v,N)=>(v%N+N)%N;
const ink='#ffd896',jade='#71dfbd';
const tint=(str,color=ink)=>`<b style="color:${color}">${str}</b>`;
const food=(c,id,title='')=>`<span style="display:flex;align-items:center;justify-content:center;gap:6px">${c.img(id)}${title||c.name(id)}</span>`;
const paper=(html,style='')=>`<div style="text-align:center;background:#090f0e59;border:1px solid #cca66647;border-radius:12px;padding:10px;margin:5px auto;${style}">${html}</div>`;
const vector=(w,h,body)=>`<svg style="display:block;width:100%;max-width:${w}px;margin:auto;overflow:visible" viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
const speak=(c,txt)=>c.msg(txt,'good');
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const ramp=(id,...colors)=>`<linearGradient id="${id}">${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;
function mortar(i,n){
 const beans=seq(44-6*n).map(k=>{
  const a=k*2.4,r=Math.sqrt((k+.4)/(44-6*n)),x=48+Math.cos(a)*r*31,y=41+Math.sin(a)*r*7;
  return `<ellipse cx="${x}" cy="${y}" rx="${1.4+n*.94}" ry="${1.2+n*.6}" transform="rotate(${(k*71)%116-58} ${x} ${y})" fill="${['#e3a546','#f8d47a','#d6a244','#ffdf94'][k%4]}" stroke="#b26a27" stroke-width=".6"/>`
 }).join('');
 return vector(96,64,`<defs>${ramp('clay'+i,'#534031','#ad8062','#e3c498','#9e7051','#5d3827','#332920')}${ramp('wood'+i,'#6f361b','#c17733','#ffdb94','#ae5e21','#5f3118')}</defs>
  <ellipse cx="48" cy="57" rx="35" ry="6" fill="#0004"/>
  <path d="M8 37Q12 61 48 61T88 37" fill="url(#clay${i})" stroke="#e6c197" stroke-width=".6"/>
  <ellipse cx="48" cy="37" rx="39" ry="12" fill="#49361e" stroke="#d7bb91" stroke-width="4"/>
  <ellipse cx="48" cy="40" rx="34" ry="8" fill="#bf8134"/>${beans}
  ${n?`<g class="ha-pestle"><g transform="rotate(29 47 29)">
   <path d="M42 2Q47 -2 52 2L53 16C53 21 59 22 57 32Q47 37 37 32C35 22 41 21 41 16Z" fill="url(#wood${i})" stroke="#7b441e"/>
   <path d="M41 13Q47 15 53 13M41 16Q47 18 53 16" stroke="#5d2c17" fill="none"/>
  </g></g>`:''}
  <path d="M8 37C9 54 87 54 88 37" fill="none" stroke="url(#clay${i})" stroke-width="4"/>`)
}
games[2]=c=>{
 const mill=c.shuffle([1,1,2,2,3,3]),steps=mill.reduce((s,n)=>s+n,0);
 c.solve=()=>mill.flatMap((n,i)=>Array(n).fill(String(i))).concat('pan');
 c.hint('每个小臼标着还要捣几下。变成青色后停手，全都松散再炒。');
 let high=0,low=0,lifted=true;
 function pound({el,dy}){
  const k=el.dataset.act;
  if(!lifted){
   low=Math.max(low,dy);
   if(low-dy<15)return;
   lifted=true;high=dy
  }
  high=Math.min(high,dy);
  const depth=clamp((dy-high)/20);
  c.root.querySelector(`[data-act="${k}"]`).style.setProperty('--depth',depth*8+'px');
  if(depth===1){lifted=false;low=dy;c.act(k)}
 }
 const reset=()=>c.root.querySelectorAll('.ha-mill').forEach(el=>el.style.removeProperty('--depth'));
 c.gesture('.ha-mill',{
  start(){high=low=0;lifted=true},
  move:pound,end(p){pound(p);reset()},cancel:reset
 });
 function draw(hit){
  const left=mill.reduce((s,n)=>s+n,0);
  const contents=(n,i)=>mortar(i,n)+(n?'再捣 '+n+' 下':tint('松散',jade));
  const caption=left?'还需捣 '+left+' 下':'炒酥 · 拌入豆腐';
  // Keep the original touch target mounted for repeated strokes in one hold.
  if(hit!==undefined){
   const tile=c.root.querySelector(`[data-act="${hit}"]`),pan=c.root.querySelector('[data-act="pan"]');
   tile.innerHTML=contents(mill[hit],hit);
   tile.classList.toggle('done',!mill[hit]);tile.classList.add('ha-hit');
   tile.style.removeProperty('--depth');
   c.root.querySelector('.mini-meter i').style.width=(steps-left)/steps*100+'%';
   pan.disabled=!!left;pan.className=left?'dim':'hot';pan.textContent=caption;
   return
  }
  c.render(c.row(food(c,'I009'),tint('上下捣动 · 也可点按'))+c.bar(steps-left,steps)+
   c.grid(3,mill.map((n,i)=>c.btn(i,contents(n,i),'tile ha-mill')))+
   c.row(c.btn('pan',caption,'dim',true)));
 }
 c.on(k=>{
  if(k==='pan'){
   if(mill.some(Boolean))return;
   c.sound('sizzle');c.pulse('P03','豆酥下锅');return c.win();
  }
  if(mill[k]){mill[k]--;c.sound('crack');if(!mill[k]){speak(c,'这样就好，豆末还留着颗粒。');c.pulse('I009','黄豆捣松')}}
  else{mill[k]=2;c.miss('捣过头啦！换一臼黄豆。')}
  draw(+k)
 });draw();
};
games[3]=c=>{
 const keys=seq(6),start=c.shuffle(keys).slice(0,3);
 let hand=start.slice(),cost=0;
 const covered=(i,j)=>hand.includes(i)===hand.includes(j+3);
 c.solve=()=>[...start.map(String),'blanch'];
 c.hint('看三行里不同的那一行，先把它调成和另两行一样，再沿纵列补掉暗格。');
 let axis;
 function oil({el,dx,dy}){
  const amount=Math.max(Math.abs(dx),Math.abs(dy));
  if(amount<5){wipe();return}
  axis=Math.abs(dx)>Math.abs(dy)?'row':'col';
  for(const tile of c.root.querySelectorAll('.ha-leaf')){
   const along=tile.dataset[axis]===el.dataset[axis];
   tile.classList.toggle('ha-wet',along);
   tile.style.setProperty('--oil',along?clamp(amount/48):0)
  }
 }
 function wipe(){
  for(const leaf of c.root.querySelectorAll('.ha-wet'))leaf.classList.remove('ha-wet')
 }
 c.gesture('.ha-leaf',{
  move:oil,cancel:wipe,
  end(p){
   if(Math.max(Math.abs(p.dx),Math.abs(p.dy))<28)return wipe();
   oil(p);c.act(+p.el.dataset[axis]+(axis==='row'?0:3))
  }
 });
 function draw(){
  const grid=[tint('油衣')];
  for(let i=1;i<4;i++)grid.push(c.btn(i+2,'↓ '+i));
  for(let y=0;y<3;y++){
   grid.push(c.btn(y,'→ '+(y+1)));
   for(let x=0;x<3;x++){
    const ok=covered(y,x);
    grid.push(`<span class="piece ha-leaf ${ok?'ha-gilt':''}" data-row="${y}" data-col="${x}"><img aria-label="${ok?'已裹油':'缺油'}" src="${c.url('I007')}"></span>`)
   }
  }
  c.render(c.row(food(c,'I013','横划鸡油'),food(c,'I014','竖划花生油'))+c.grid(4,grid)+c.row(tint('淋油 '+cost+' 次'),c.btn('blanch','下水汆烫','hot')))
 }
 c.on(k=>{
  if(k==='blanch'){
   if(hand.length===0||hand.length===6){c.sound('sizzle');return c.win(Math.max(0,cost-3)*2)}
   return c.miss('暗色的格子还没裹住油，检查剩下的行列。')
  }
  const id=Number(k);hand=hand.includes(id)?hand.filter(v=>v!==id):[...hand,id];cost++;c.sound('pour');
  c.pulse(id<3?'I013':'I014',id<3?'横淋鸡油':'纵淋花生油');draw();
 });draw()
};
games[4]=c=>{
 let round=0,cuts=[];
 const plans=c.shuffle([[8,4],[9,3]]);
 c.solve=()=>plans.flatMap(([len,count])=>[...seq(count-1).map(x=>String((x+1)*len/count)),'check']);
 c.hint(()=>{const [len,count]=plans[round];return '把 '+len+' 格分成 '+count+' 份，每隔 '+len/count+' 格切一次。'});
 let tick;
 function trace({el,dy}){
  const guide=el.querySelector('.ha-slice'),d=clamp(Math.abs(dy)/40);
  guide.setAttribute('transform',`translate(${300*tick/plans[round][0]} ${dy<0?78:9}) scale(1 ${dy<0?-1:1})`);
  guide.setAttribute('visibility','visible');
  guide.lastElementChild.setAttribute('d','M0 0v'+69*d)
 }
 const clear=({el})=>el.querySelector('.ha-slice').setAttribute('visibility','hidden');
 c.gesture('.ha-cut',{
  start(p){const len=plans[round][0];tick=clamp(Math.round(p.u*len),1,len-1);trace(p)},
  move:trace,cancel:clear,
  end(p){clear(p);if(Math.abs(p.dy)>=30&&Math.abs(p.dy)>Math.abs(p.dx))c.act(tick)}
 });
 function draw(){
  const [len,count]=plans[round],veg=!round;
  const x=i=>i*300/len;
  const marks=[0,...cuts,len].sort((a,b)=>a-b);
  const slivers=marks.slice(1).map((i,k)=>{
   const w=x(i)-x(marks[k])-5;
   return `<g transform="translate(${x(marks[k])+2.5} 16)">
    <rect y="6" rx="6" width="${w}" height="52" fill="#24100099"/>
    <rect rx="6" width="${w}" height="53" fill="url(#ha-flesh)" stroke="${veg?'#acd57d':'#f4ac93'}"/>
    <path d="M5 8 Q${w/2} 2 ${w-5} 8 M5 44Q${w*.73} 53 ${w-5} 42" fill="none" stroke="#ffefbe7d" stroke-width="3" stroke-linecap="round"/>
    ${veg?'':seq(i-marks[k]).map(j=>`<path d="M${w*j/(i-marks[k])+6} 3q18 18 14 43" fill="none" stroke="#ffebd08c" stroke-width="3"/>`).join('')}
    <circle cx="${w/2}" cy="26" r="11.5" fill="#151809b3"/><text x="${w/2}" y="31" fill="#fff6df" font-size="15" text-anchor="middle">${i-marks[k]}</text>
   </g>`
  }).join('');
  const ticks=seq(len-1).map(i=>`<path d="M${x(i+1)} 1v85" stroke="${cuts.includes(i+1)?ink:'#ffe8c199'}" stroke-width="1.4" stroke-dasharray="${cuts.includes(i+1)?'none':'4 4'}"/>`).join('');
  const board=vector(300,88,`<defs><linearGradient id="ha-flesh" x2="0" y2="1"><stop stop-color="${veg?'#31571a':'#af4832'}"/><stop offset=".28" stop-color="${veg?'#93c83c':'#ed9077'}"/><stop offset=".8" stop-color="${veg?'#42781f':'#be5346'}"/><stop offset="1" stop-color="${veg?'#184120':'#8e2817'}"/></linearGradient></defs>
   ${slivers}${ticks}<g class="ha-slice" visibility="hidden"><path d="M0 0V69" stroke="#080600a6" stroke-width="5"/><path stroke="#fff5bc" stroke-width="3" stroke-linecap="round"/></g>`);
  c.render(c.row(food(c,veg?'I016':'I017'),tint(len+' 格 · 平分 '+count+' 份'))+
   `<div class="ha-block"><div class="ha-cut">${board}</div><div class="ha-ruler" style="margin-inline:${50/len}%;grid-template-columns:repeat(${len-1},1fr)">${seq(len-1).map(i=>c.btn(i+1,String(i+1),cuts.includes(i+1)?'on':'')).join('')}</div></div>`+
   c.note('竖划食材或点刻度 · 已切 '+cuts.length+' 刀')+c.row(c.btn('check',veg?'检查青椒':'检查肉丝','hot')))
 }
 c.on(k=>{
  if(k==='check'){
   const [len,count]=plans[round];
   if(cuts.length!==count-1||cuts.some(x=>x%(len/count)))return c.miss('每段上面的数字要相同，看看份数对不对。');
   c.pulse(round?'I017':'I016',round?'肉丝切匀':'青椒切匀');
   if(++round===2)return c.win();
   cuts=[];speak(c,'青椒整齐！接着练肉丝。')
  }else{const v=+k;cuts=cuts.includes(v)?cuts.filter(x=>x!==v):[...cuts,v];c.sound('crack')}
  draw()
 });draw()
};
games[5]=c=>{
 const max=[5,3],v=[0,0];
 let moves=0;
 c.solve=()=>['f0','p0','e1','p0','f0','p0'];
 c.hint('先装满大盅，倒满小盅。腾空小盅，再接走余下两勺。接下来只差一勺就能装满小盅。');
 function preview({el,dx,dy}){
  const i=+el.dataset.cup,j=1-i,levels=v.slice();
  const transfer=Math.abs(dx)>Math.abs(dy),dir=i?-1:1;
  const d=clamp((transfer?dx*dir:Math.abs(dy))/42);
  if(transfer){
   const amount=Math.min(v[i],max[j]-v[j])*d;
   levels[i]-=amount;levels[j]+=amount
  }else levels[i]+=(dy<0?max[i]-v[i]:-v[i])*d;
  c.root.querySelectorAll('.ha-cup').forEach((cup,k)=>{
   cup.style.setProperty('--level',levels[k]/max[k]*100+'%');
   cup.style.setProperty('--tilt',(transfer&&k===i?dir*d*20:0)+'deg');
   cup.classList.toggle('ha-filling',levels[k]>v[k])
  });
  return d>=.65?(transfer?'p':dy<0?'f':'e')+i:null
 }
 const reset=({el})=>preview({el,dx:0,dy:0});
 c.gesture('.ha-cup',{
  move:preview,cancel:reset,
  end(p){const key=preview(p);if(!key||!c.act(key))reset(p)}
 });
 function draw(){
  const cups=v.map((n,i)=>paper(`<div style="font-size:14px">${i?'小盅':'大盅'}　${tint(n+' / '+max[i])}</div>
    <div class="ha-cup" data-cup="${i}" style="--level:${n/max[i]*100}%"><div class="ha-glass" style="width:${i?62:88}px">
    <div class="ha-puree"></div>
    ${seq(max[i]-1).map(k=>`<div class="ha-grad" style="bottom:${(k+1)*100/max[i]}%;width:${!i&&k===3?'100%':'24%'}"></div>`).join('')}</div></div>`+
    c.grid(2,[c.btn('f'+i,'装满','',n===max[i]),c.btn('e'+i,'倒空','',!n)])+
    c.row(c.btn('p'+i,i?'← 倒给大盅':'倒给小盅 →','hot',!n||v[1-i]===max[1-i])),'width:100%;box-sizing:border-box;padding:7px'));
  c.render(c.row(food(c,'I018','<span>大盅量四勺 · '+moves+' 步<br>'+tint('上滑装满 · 下滑倒空 · 横划互倒')+'</span>'))+c.grid(2,cups))
 }
 c.on(k=>{
  const i=+k[1],j=1-i;
  if(k[0]==='p'){const n=Math.min(v[i],max[j]-v[j]);v[i]-=n;v[j]+=n}
  else v[i]=k[0]==='f'?max[i]:0;
  c.sound('pour');c.pulse('I018','柿泥 · 大盅 '+v[0]+' 勺');moves++;draw();
  if(v[0]===4)return c.win();
  if(moves>6)c.miss('多倒了一次。大盅剩 '+v[0]+' 勺。',2)
 });draw()
};
games[6]=c=>{
 const left=seq(4).map(()=>c.rand(3)),right=left.map(n=>turn(n+1+c.rand(2),3));
 c.hint('看凤羽的尖端。左边向左上，右边就向右上；平着的羽毛，另一边也要平着。');
 c.solve=()=>left.flatMap((n,i)=>Array(turn(n-right[i],3)).fill(String(i))).concat('serve');
 const feather=(n,side)=>`<span style="display:inline-flex;align-items:center;gap:5px;flex-direction:${side?'row':'row-reverse'}">
  <span style="display:block;width:56px;height:27px;transform:scaleX(${side?1:-1}) rotate(${(n-1)*28}deg);border-radius:55% 6% 55% 55%;background:repeating-linear-gradient(100deg,#0000 0 5px,#ffeba051 5px 6px),radial-gradient(ellipse at 24% 20%,#def28f,#55b470 52%,#286747);box-shadow:inset 0 -3px 5px #122a1b70;border:1px solid #d7f798"></span>
  <b style="font-size:23px;color:${ink}">${(side?['↗','→','↘']:['↖','←','↙'])[n]}</b></span>`;
 function draw(){
  const rows=left.map((n,i)=>`<div style="display:grid;grid-template-columns:1fr 24px 1fr;align-items:center;gap:7px;margin:4px 0">
   ${feather(n,false)}<span style="color:${ink};text-align:center">${['凤','凰','翡','翠'][i]}</span>${c.btn(i,feather(right[i],true))}</div>`).join('');
  c.render(c.row(food(c,'I021','菠菜作翠羽'),tint('轻点右侧转动'))+paper(rows,'max-width:380px;padding:4px 9px')+c.row(c.btn('serve','展翅 · 摆盘','hot')))
 }
 c.on(k=>{
  if(k==='serve'){
   const i=left.findIndex((n,i)=>n!==right[i]);
   if(i<0)return c.win();return c.miss('第 '+(i+1)+' 对凤羽还没有对称。')
  }
  c.sound('flip');right[k]=(right[k]+1)%3;draw();
 });draw()
};
function pan(n,i){
 const dough=`<g class="ha-dumpling">
  <ellipse cx="56" cy="58" rx="34" ry="10" fill="${n===5?'#bc6122':'#79411e'}"/>
  <path d="M20 55Q28 30 44 29Q76 19 92 54Q87 66 56 63Q25 66 20 55Z" fill="url(#dough${i})" stroke="#9c6029"/>
  <path d="M23 49Q53 22 89 49M25 57Q53 65 88 57" fill="none" stroke="#fff9ed9c" stroke-width="2"/>
  ${seq(9).map(k=>`<path d="M${24+7*k} ${50-18*Math.sin(k*.39)}q-6 -10 4 -7l7 6q-7 -3 -8 3" fill="#f9dfae" stroke="#bf894d" stroke-width="1"/>`).join('')}
  <path d="M23 55Q35 64 60 60T88 57Q78 69 48 66T23 55" fill="#ba5912" opacity="${n/5}"/>
 </g>`;
 return `<div class="ha-pan ${n<0?'ha-served':''}" data-pan="${i}">${vector(112,86,`<defs>
  ${ramp('iron'+i,'#4b4542','#c5baa1','#675d56','#2b2c2a','#988372')}
  <radialGradient id="dough${i}" cx=".47" cy=".27" r=".8"><stop stop-color="#fffae6"/><stop offset=".62" stop-color="#efd5a7"/><stop offset="1" stop-color="${n===5?'#ce6513':'#bf9058'}"/></radialGradient>
 </defs>
 <ellipse cx="56" cy="61" rx="48" ry="23" fill="url(#iron${i})"/>
 <ellipse cx="56" cy="55" rx="50" ry="23" fill="#221d14" stroke="url(#iron${i})" stroke-width="5"/>
 ${n<0?'':`<ellipse cx="56" cy="60" rx="41" ry="14" fill="#73401d" opacity="${n/5}"/>
  ${seq(16).map(k=>`<circle cx="${56+39*Math.sin(k*1.7)}" cy="${58+13*Math.cos(k*1.7)}" r="${.6+k%3*.5}" fill="#ffcf7899"/>`).join('')}
  ${dough}
  <g class="ha-broth"><ellipse cx="56" cy="54" rx="25" ry="6" stroke="#ffda84" fill="#f6c96696"/><path d="M45 3Q55 19 56 53" stroke="#ffe29c" stroke-width="5" stroke-linecap="round" fill="none"/></g>`}
 `)}</div>`
}
games[7]=c=>{
 const heat=[4,4,1];
 c.hint('先给左边浇汤，再铲起中间。第三回合再给左边浇汤，左右就错开了。');
 c.solve=()=>['b0','p1','b0','wait','p2','wait','wait','p0'];
 function clear({el}){el.style.removeProperty('--rise');el.style.removeProperty('--broth')}
 c.gesture('.ha-pan:not(.ha-served)',{
  move({dy,el}){
   el.style.setProperty('--rise',-clamp(-dy/35)*20+'px');
   el.style.setProperty('--broth',clamp(dy/30))
  },
  cancel:clear,
  end(p){
   clear(p);
   if(Math.abs(p.dy)>=24&&Math.abs(p.dy)>Math.abs(p.dx))c.act((p.dy<0?'p':'b')+p.el.dataset.pan)
  }
 });
 function draw(){
  c.render(c.note('下滑浇汤 · 火候到 5 时上滑铲起')+
   c.grid(3,heat.map((n,i)=>paper(pan(n,i)+
    tint(n<0?'已出锅':n+' / 5',n===5?ink:n<0?jade:'#faf1d5')+c.bar(Math.max(n,0),5)+
    c.grid(1,[c.btn('b'+i,'浇汤 −2','',n<0),c.btn('p'+i,'铲起',n===5?'hot':'',n<0)]),'width:100%;box-sizing:border-box;padding:6px')))+c.row(c.btn('wait','再煎一回合 →')))
 }
 c.on(k=>{
  const i=k==='wait'?-1:+k[1];
  if(k[0]==='p'){
   if(heat[i]!==5)return c.miss('底还没脆。等到五格再铲起。');
   heat[i]=-1;speak(c,'金黄脆底，盛出来！');c.pulse('F08','脆底出锅')
  }else if(k[0]==='b'){heat[i]=Math.max(0,heat[i]-2);c.sound('pour');c.pulse('I026','淋入骨汤')}
  else c.sound('sizzle');
  for(let j=0;j<3;j++)if(j!==i&&heat[j]>=0&&++heat[j]>5){
   heat[j]=3;c.miss('有一只煎糊了，换个半熟的接着煎。')
  }
  draw();if(heat.every(x=>x<0))c.win()
 });draw()
};
games[8]=c=>{
 const flow=c.shuffle([1,2,3]),goal=4+c.rand(2);
 let h=0,i=0;
 c.solve=()=>flow.map(x=>x===6-goal?'both':'lift');
 c.hint(()=>`把 ${6-goal} 格的那股蒸汽送入双层，其余全送到托起龙头的一层。`);
 function valve(dx){
  const d=clamp(dx/48,-1,1),height=h+Math.max(0,d)*flow[i];
  const knob=c.root.querySelector('.ha-valve');
  knob.style.setProperty('--offset',d*40+'%');
  knob.classList.toggle('ha-ready',Math.abs(dx)>=30);
  const gauge=c.root.querySelector('.ha-rise');
  gauge.setAttribute('height',height*20);
  gauge.setAttribute('y',137-height*20);
  gauge.setAttribute('fill',height>goal?'#e87659':jade);
  const steam=c.root.querySelector('.ha-steam');
  steam.setAttribute('opacity',Math.abs(d)*.65);
  steam.setAttribute('transform',`translate(${d*49} 0)`)
 }
 c.gesture('.ha-valve',{
  move({dx}){valve(dx)},cancel(){valve(0)},
  end({dx}){
   if(Math.abs(dx)>=30)c.act(dx<0?'both':'lift');
   else valve(0)
  }
 });
 function draw(){
  const stand=vector(350,166,`<rect x="31" y="17" width="19" height="120" rx="5" fill="#050e0d" stroke="#ab8150"/>
   <rect class="ha-rise" x="32" y="${137-h*20}" width="17" height="${h*20}" rx="4" fill="${jade}"/>
   ${seq(5).map(k=>`<path d="M31 ${37+k*20}h19" stroke="#6a6c53"/>`).join('')}
   <path d="M23 ${137-goal*20}h35" stroke="${ink}" stroke-width="3"/>
   <text x="40" y="160" text-anchor="middle" fill="${ink}" font-size="16">高度 ${h}/${goal}</text>
   <image href="${c.url(h===goal?'F09':'F09-flat')}" x="79" y="0" width="190" height="164"/>
   <g class="ha-steam" fill="none" stroke="#fff7de" stroke-width="6" stroke-linecap="round" opacity="0">
    ${seq(3).map(k=>`<path d="M${148+k*24} 135q18 -22 0 -42t0 -44"/>`).join('')}
   </g>
   <text x="310" y="30" text-anchor="middle" fill="${ink}" font-size="16">蒸汽</text>
   ${flow.map((n,j)=>`<text x="310" y="${62+j*34}" text-anchor="middle" fill="${j===i?ink:j<i?jade:'#a7b8b4'}" font-size="17">${j===i?'▶ ':j<i?'✓ ':''}${n} 格</text>`).join('')}`);
  c.render(stand+c.note('左右拖动铜阀 · 松手送汽')+
   '<div class="ha-valve"><span></span></div>'+
   c.grid(2,[c.btn('both','双层齐胀　＋0'),c.btn('lift','单层托起　＋'+(flow[i]??0),'hot')]))
 }
 c.on(k=>{
  c.sound('pour');if(k==='lift')h+=flow[i];i++;
  if(h>goal||i===3){
   if(h===goal&&i===3){draw();speak(c,'龙头抬起来了！');c.pulse('F09','龙头昂起');return c.win()}
   c.miss(h>goal?'升得太高，重新调蒸汽。':'还差一口气，再蒸一笼。');i=h=0
  }
  draw()
 });draw()
};
games[9]=c=>{
 const target=Array.from('国士无双'),order=c.shuffle([0,1,2]);
 order.push(3);order.reverse();
 let steps=0;
 const valid=()=>order.every((v,i)=>i===v);
 c.hint('想让「国」最后落到第一位，就倒着提字。依次提起「无」「士」「国」。');
 c.solve=()=>['2','1','0'];
 function draw(){
  c.render(c.note('题面　国 士 无 双')+paper(`<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${order.map((n,i)=>c.btn(n,`<span style="display:grid;place-content:center;height:107px;color:#ffe1a0;font:36px KaiTi,serif">${target[n]}</span>`,i===n?'done':'')).join('')}</div>`)+
  c.note('轻点题签，移到最左方 · 已提 '+steps+' 次')+c.row(food(c,'I020','面粉'),food(c,'I032','石头')))
 }
 c.on(k=>{
  steps++;order.splice(order.indexOf(+k),1);order.unshift(+k);c.sound('flip');draw();
  if(valid())return c.win(Math.max(0,steps-3)*2);
  if(steps===4)c.msg('先安排最后面那个字的位置。')
 });draw()
};
games[10]=c=>{
 const goal=[13,19,21,22][c.rand(4)],operations=goal.toString(2).split('').slice(1).flatMap(b=>b==='1'?['knead','add']:['knead']);
 let n=1,used=0;
 c.hint(()=>`倒推目标。偶数除二，奇数减一。顺着做是 ${operations.map(x=>x==='add'?'滴':'揉').join('、')}。`);
 c.solve=()=>operations;
 dragFood(c,'.ha-alkali','.ha-knead',()=>c.act('add'));
 function dough(d){
  const l=38-21*d,r=162+21*d,y=18+27*d;
  return `M${l} 75Q${l-4} ${y} 100 ${y}T${r} 75Q${r-5} 99 100 99T${l} 75Z`
 }
 function knead(d){
  c.root.querySelector('.ha-dough').setAttribute('d',dough(d));
  c.root.querySelector('.ha-folds').setAttribute('transform',`translate(0 ${d*24})`)
 }
 c.gesture('.ha-knead',{
  move({dy}){knead(clamp(dy/34))},cancel(){knead(0)},
  end({dy}){if(dy>=24)c.act('knead');else knead(0)}
 });
 function draw(){
  const ball=vector(200,111,`<defs>
   <radialGradient id="ha-wheat" cx=".43" cy=".29" r=".76"><stop stop-color="#fff6d9"/><stop offset=".64" stop-color="#f9dc9e"/><stop offset="1" stop-color="#ae6d31"/></radialGradient>
   </defs><ellipse cx="100" cy="86" rx="82" ry="20" fill="#06070458"/>
   <path class="ha-dough" d="${dough(0)}" fill="url(#ha-wheat)" stroke="#c28e49"/>
   <g class="ha-folds" fill="none" stroke-linecap="round">
    <path d="M69 39 Q89 57 111 47 T138 47 M59 60 Q77 48 91 60" stroke="#d9a567" stroke-width="4"/>
    <path d="M69 36 Q89 54 111 44 T138 44 M59 57 Q77 45 91 57" stroke="#fff8da" stroke-width="3"/>
   </g>`);
  const station=`<div class="ha-kitchen">
   <div class="ha-alkali">${c.img('I031')}<span>拖入碱水 →</span></div>
   <div class="ha-knead">${ball}<span>下压揉面 ↓</span></div>
  </div>`;
  c.render(`<div class="ha-work">`+c.note('第 '+(used+1)+' 手　·　共 '+operations.length+' 手')+
   paper(`<div class="lead">筋度　${n} / ${goal}</div>${c.bar(n,goal)}${station}`,'max-width:372px')+
   c.grid(2,[c.btn('add','滴碱水　＋1'),c.btn('knead','揉面　×2','hot')])+'</div>')
 }
 c.on(k=>{
  c.sound(k==='add'?'pour':'toss');
  n=k==='add'?n+1:n*2;used++;
  if(n<=goal)c.pulse(k==='add'?'I031':'I023',k==='add'?'滴入碱水':'折叠面团');
  if(n===goal)return c.win();
  if(n>goal||used>=operations.length){c.miss(n>goal?'筋度过高了，重新和一团。':'手数用尽。先揉一揉再滴碱水。');n=1;used=0}
  draw()
 });draw()
};
games[11]=c=>{
 const marks=c.shuffle([47,62,78]);
 let step=0,t=0,holding=false,swallow=0,dragging=false;
 c.hint('长按拉面键，提前一点松手。也可点一次开始、再点一次松手。');
 const position=val=>36+2.42*val;
 function draw(){
  const goal=marks[step];
  const field=vector(300,120,`<defs>${ramp('ha-rod','#653417','#e4a35d','#8b491e')}</defs>
   <rect x="${position(goal-10)}" y="1" width="48.4" height="115" rx="6" fill="#f6bb3625" stroke="#f4c266" stroke-dasharray="4 4"/>
   <path d="M36 108H278" stroke="#070e0c" stroke-width="9" stroke-linecap="round"/>
   <path d="M${position(goal-10)} 108h48.4" stroke="#e6a73c" stroke-width="9"/>
   <path data-needle d="M0 99v18" stroke="#fff7cb" stroke-width="3" stroke-linecap="round"/>
   <g data-noodle></g>`);
  c.render(c.row(food(c,'I031','弹性测试'),tint((step+1)+' / 3'))+
   paper(`<div class="ha-pull">${field}</div>`,'max-width:326px;width:100%')+
   c.note('向右拖到金色区松手 · 或按住拉面键')+c.row(c.btn('pull',holding?'停住':'拉面','hot').replace('<button','<button style="touch-action:none;user-select:none;min-width:148px"')))
  update()
 }
 function update(){
  const x=position(t),ready=Math.abs(t-marks[step])<=10;
  c.root.querySelector('[data-needle]').setAttribute('transform',`translate(${x} 0)`);
  c.root.querySelector('[data-noodle]').innerHTML=`<path d="M16 9v43M${x} 9v43" stroke="url(#ha-rod)" stroke-width="12" stroke-linecap="round"/>`+
   seq(8).map(i=>`<path d="M15 ${14+3.5*i} Q${(x+16)/2} ${129-t*.96+5*i} ${x} ${14+i*3.5}" stroke="${['#d79e54','#ffefc5','#edc990','#ffe6a6'][i%4]}" stroke-width="${4.5-t*.02}" fill="none" stroke-linecap="round"/>`).join('')+
   `<circle cx="${x}" cy="26" r="15" fill="${ready?'#2d7156':'#76361e'}" stroke="${ready?jade:ink}" stroke-width="2"/>
   <path d="${ready?`M${x-7} 26l5 5 10 -11`:`M${x-7} 26h14m-5 -5l5 5 -5 5`}" stroke="#fff3bf" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
 }
 function stop(){
  if(!holding&&!dragging)return;
  holding=dragging=false;
  if(Math.abs(t-marks[step])<=10){c.pulse('I037','面条回弹');if(++step===3)return c.win();speak(c,'回弹有力，再试一根。')}
  else c.miss(t<marks[step]?'还没拉开，再长些。':'拉得太远，下回早点松手。');
  t=0;draw()
 }
 function stretch({u}){t=clamp((u*300-36)/2.42,0,100);update()}
 function reset(){dragging=false;t=0;update()}
 c.gesture('.ha-pull',{
  start(){if(holding)return false;dragging=true},
  move(p){if(p.moved)stretch(p)},
  end(p){if(p.moved){stretch(p);stop()}else reset()},
  cancel:reset
 });
 const control=()=>c.root.querySelector('[data-act="pull"]');
 function start(){holding=true;control().textContent='停住';c.sound('tap')}
 let pressed=false;
 c.root.addEventListener('pointerdown',e=>{
  if(dragging||!e.target.closest('[data-act="pull"]'))return;
  e.preventDefault();pressed=true;swallow=performance.now()+300;
  if(holding){pressed=false;stop()}else start()
 },{signal:c.signal});
 function release(){
  if(!pressed)return;pressed=false;swallow=performance.now()+300;
  if(holding&&t>=10)stop()
 }
 window.addEventListener('pointerup',release,{signal:c.signal});
 window.addEventListener('pointercancel',release,{signal:c.signal});
 c.on(()=>{if(!dragging&&performance.now()>=swallow)holding?stop():start()});
 c.every(()=>{if(holding){t+=2;if(t>100)stop();else update()}},40);
 c.solve=async()=>{for(const mark of marks){await c.testClick('pull');for(let i=0;i<140&&holding&&t<mark-3;i++)await c.wait(25);await c.testClick('pull')}};
 draw()
};
games[12]=c=>{
 const route=c.shuffle([[0,1,2,3,7,11,15,14,13,9,5,4,8,12],[0,4,8,12,13,14,15,11,7,3,2,6,5,1],[0,1,5,4,8,12,13,14,10,6,2,3,7,11]])[0];
 const mirror=c.rand(2),path=mirror?route.map(i=>i+3-2*(i%4)):route;
 let placed=[path[0]];
 const end=path[path.length-1];
 const near=(a,b)=>Math.abs(a%4-b%4)+Math.abs((a>>2)-(b>>2))===1;
 c.solve=()=>path.slice(1).map(String);
 c.hint('沿着这条路线走。'+path.slice(1).map((v,i)=>({'1':'→','-1':'←','4':'↓','-4':'↑'})[v-path[i]]).join(' '));
 const point=n=>[n%4+.5,(n>>2)+.5];
 let box,previous;
 function feed(n){
  if(n===previous)return;
  previous=n;
  const tail=placed.at(-1);
  if(tail===end||!path.includes(n)||!near(tail,n))return;
  c.act(n===placed.at(-2)?'back':n)
 }
 function sweep({x,y,moved}){
  if(!moved)return;
  const u=(x-box.left)/box.width*4,v=(y-box.top)/box.height*4;
  if(u<0||u>=4||v<0||v>=4)return;
  // Sample the full stroke so a fast swipe still visits intermediate cells.
  const [a,b]=point(placed.at(-1));
  if(Math.floor(a)===Math.floor(u)||Math.floor(b)===Math.floor(v)){
   const dx=Math.floor(u)-Math.floor(a),dy=Math.floor(v)-Math.floor(b);
   const from=placed.at(-1);
   for(let j=1;j<=Math.abs(dx+dy);j++)feed(from+j*(Math.sign(dx)+4*Math.sign(dy)))
  }
  const n=Math.floor(v)*4+Math.floor(u);
  if(n===placed.at(-1))previous=n;
  const [sx,sy]=point(placed.at(-1));
  c.root.querySelector('.ha-tip')?.setAttribute('d',`M${sx} ${sy}L${u} ${v}`)
 }
 const clear=()=>c.root.querySelector('.ha-tip')?.removeAttribute('d');
 c.gesture('.ha-trace [data-act]',{
  start({el}){
   if(+el.dataset.act!==placed.at(-1))return false;
   previous=placed.at(-1);box=el.parentElement.getBoundingClientRect()
  },
  move:sweep,end(p){sweep(p);clear()},cancel:clear
 });
 function draw(){
  const options=seq(16).map(n=>{
   if(!path.includes(n))return '<span class="piece" style="background:#161e1c;opacity:.48">封</span>';
   const p=placed.indexOf(n);
   const label=p===0?'鱼泥':p===placed.length-1?'●':p>0?({'1':'→','-1':'←','4':'↓','-4':'↑'})[placed[p+1]-n]:n===end?'入汤':'○';
   return c.btn(n,`<span>${label}</span>`,p===placed.length-1?'hot':p>=0?'done':n===end?'on':'')
  });
  const thread=`<svg class="ha-thread" viewBox="0 0 4 4" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
   <polyline points="${placed.map(point).join(' ')}" stroke="#d59566" stroke-width="9" vector-effect="non-scaling-stroke"/>
   <polyline points="${placed.map(point).join(' ')}" stroke="#fff0ce" stroke-width="5" vector-effect="non-scaling-stroke"/>
   <path class="ha-tip" stroke="#ffefc9bb" stroke-width="5" vector-effect="non-scaling-stroke"/></svg>`;
  c.render(c.note('按住红格铺鱼泥 · '+placed.length+' / '+path.length)+paper(`<div class="ha-trace">${c.grid(4,options)}${thread}</div>`,'width:100%;max-width:360px;padding:6px')+
   c.row(c.btn('back','撤一步','',placed.length<2),c.btn('clear','重新铺面')))
 }
 c.on(k=>{
  if(k==='clear'){placed=[path[0]];draw();return}
  if(k==='back'){if(placed.length>1)placed.pop();draw();return}
  const n=+k,last=placed[placed.length-1];
  if(!near(last,n)||placed.includes(n))return c.miss('从红色格接着走，不能压住之前的鱼泥。');
  if(n===end&&placed.length+1<path.length)return c.miss('汤碗放在最后，先把白圈铺满。');
  placed.push(n);draw();c.sound('pour');
  if(n===end){c.pulse('F17','鱼面入汤');return c.win()}
  if(!path.some(s=>!placed.includes(s)&&s!==end&&near(s,n))&&placed.length+1<path.length)c.msg('前面走不通，可以撤一步。')
 });draw()
};
games[13]=c=>{
 const sites=c.shuffle([0,2,3,5,6,8]).slice(0,4);
 const x=n=>n%3,y=n=>Math.floor(n/3),coord=n=>[39+x(n)*43,36+y(n)*43];
 let pos=4,step=0;
 function route(a,b){
  const dx=x(b)-x(a),dy=y(b)-y(a);
  return [...Array(Math.abs(dx)).fill(dx<0?'L':'R'),...Array(Math.abs(dy)).fill(dy<0?'U':'D'),'thread']
 }
 c.solve=()=>sites.flatMap((n,i)=>route(i?sites[i-1]:4,n));
 c.hint(()=>`红点是鱿鱼丝，青圈是鱼面的孔。这一截朝第 ${y(sites[step])+1} 行第 ${x(sites[step])+1} 列移动。`);
 function draw(){
  const [tx,ty]=coord(sites[step]),[px,py]=coord(pos);
  const fish=vector(306,161,`<defs><radialGradient id="coreA"><stop stop-color="#fffbef"/><stop offset="1" stop-color="#cdbb9a"/></radialGradient></defs>
   <circle cx="82" cy="79" r="76" fill="url(#coreA)" stroke="#9d7845" stroke-width="2"/>
   ${seq(9).map(n=>`<circle cx="${coord(n)[0]}" cy="${coord(n)[1]}" r="13" fill="none" stroke="#95714c88" stroke-dasharray="2 3"/>`).join('')}
   <circle cx="${tx}" cy="${ty}" r="17" stroke="${jade}" stroke-width="4" fill="#193b36"/>
   <circle cx="${px}" cy="${py}" r="10" fill="#b33d27" stroke="#ffe8ad" stroke-width="2"/>
   <path d="M168 77H298" stroke="#ac422e" stroke-width="5"/>
   ${seq(4).map(n=>`<ellipse cx="${185+n*32}" cy="77" rx="12" ry="31" fill="${n<step?'#e0cb9f':'#2d352d'}" stroke="#c6aa76" stroke-width="2"/>`).join('')}
   <text x="234" y="137" font-size="15" text-anchor="middle" fill="#ffdea4">穿入 ${step} / 4</text>`);
  c.render(fish+c.note('红点 · 鱿鱼丝　　青圈 · 鱼面孔')+
   c.grid(3,[c.btn('L','← 左','',!x(pos)),c.btn('U','↑ 上','',!y(pos)),c.btn('R','右 →','',x(pos)===2),
    '<span></span>',c.btn('D','↓ 下','',y(pos)===2),c.btn('thread','穿入','hot')]))
 }
 c.on(k=>{
  if(k==='thread'){
   if(pos!==sites[step])return c.miss('还偏了一点，把红点对准青色的圈。');
   if(++step===sites.length)return c.win();
   speak(c,'正中鱼芯，顺着下一截穿。')
  }else pos+=({L:-1,R:1,U:-3,D:3})[k];
  draw();
 });draw()
};
games[14]=c=>{
 const bowls=c.shuffle([
  ['D20','蛋花馅牛肉面','牛筋成条','蛋花藏馅','汤底浓郁'],
  ['D21','马铃薯面','薯香清楚','面条有劲','配菜爽脆'],
  ['D17','鲶鱼面','鱼肉细滑','鱿鱼弹牙','摆盘明快']
 ]),names=['密合题意','味道层次','成菜表现'];
 const tasks=bowls.map(([dish,title,...marks],n)=>{
  const expected=c.shuffle([1,2,3]);
  const scores=expected.map(v=>turn(v+1+c.rand(2),4));
  const tickets=c.shuffle(marks.map((mark,i)=>({mark,i,qty:expected[i]})));
  return{dish,title,marks,tickets,scores,expected}
 });
 let r=0;
 function changes(t){return t.scores.flatMap((g,i)=>Array(turn(t.expected[i]-g,4)).fill(String(i)))}
 c.solve=()=>tasks.flatMap(t=>changes(t).concat('seal'));
 c.hint(()=>`每栏分值从零到三循环。本碗按左到右调成 ${tasks[r].expected.join('、')} 即可。`);
 function draw(){
  const t=tasks[r],columns=['题意','味道','成菜'];
  c.render(c.note('考后练习　'+(r+1)+' / 3　·　点击分栏 +1，三分后回零')+
   c.row(food(c,t.dish,t.title))+paper(t.tickets.map(x=>`<div style="display:flex;justify-content:space-between;align-items:center;font-size:14px;padding:3px 5px"><span>${columns[x.i]}　${x.mark}</span>${tint('◆'.repeat(x.qty))}</div>`).join(''),'max-width:346px')+
   c.grid(3,t.scores.map((score,i)=>c.btn(i,`${columns[i]}<strong style="font-size:20px;color:${ink}">${score}</strong>`,'tile')))+
   c.row(c.btn('seal','落印复核','hot')))
 }
 c.on(k=>{
  const t=tasks[r];
  if(k==='seal'){
   const i=t.expected.findIndex((n,i)=>t.scores[i]!==n);
   if(i!==-1)return c.miss(names[i]+'一栏和评语上的金印数不一致。');
   if(++r===3)return c.win();
   speak(c,'评分无误。换下一碗。')
  }else{t.scores[k]=turn(t.scores[k]+1,4);c.sound('tap')}
  draw()
 });draw()
};
// Keep the dragged food inside the board, clear of the actual hit-test target.
function dragFood(c,source,destination,drop){
 let ghost,hover;
 function clear(){
  ghost?.remove();hover?.classList.remove('ha-over');ghost=hover=null
 }
 function move({el,moved,x,y,target}){
  if(!moved)return;
  if(!ghost){
   ghost=el.querySelector('img').cloneNode();
   ghost.className='ha-ghost';ghost.alt='';
   el.closest('.ha-work').append(ghost)
  }
  const rect=ghost.parentElement.getBoundingClientRect();
  ghost.style.transform=`translate(${x-rect.left}px,${y-rect.top}px) translate(-50%,-85%)`;
  hover?.classList.remove('ha-over');
  hover=target?.closest(destination);
  if(!c.root.contains(hover))hover=null;
  hover?.classList.add('ha-over')
 }
 c.gesture(source,{
  move,cancel:clear,
  end(p){
   move(p);
   const to=hover;
   clear();
   if(to)drop(p.el,to)
  }
 })
}
games[15]=c=>{
 const cols=c.shuffle(seq(4)),solution=cols.map((x,y)=>x+y*4);
 const blocks=seq(4).flatMap(row=>c.shuffle(seq(4).map(x=>x+4*row).filter(i=>!solution.includes(i))).slice(0,2));
 let placed=[];
 c.hint(()=>`从上到下，试试第 ${cols.map(x=>x+1).join('、')} 列。点已放的梅子可以收回。`);
 c.solve=()=>solution.map(String);
 dragFood(c,'.ha-plums','[data-act]:not(:disabled,.hot)',(_,to)=>c.act(to.dataset.act));
 function draw(){
  const board=seq(16).map(i=>{
   const active=placed.includes(i),block=blocks.includes(i),src=c.url(active?'I061':block?'I025':'I001');
   return c.btn(i,`<img src="${src}" alt="${active?'酸梅':block?'葱花':'米饭'}" style="width:40px;height:35px;object-fit:contain;opacity:${active?1:.63}">`,active?'hot':block?'dim':'',block).replace('<button','<button style="padding:2px"')
  });
  const tray=`<div class="ha-plums">${c.img('I061')}<span>拖酸梅到白饭 · 还剩 ${4-placed.length} 颗</span></div>`;
  c.render(`<div class="ha-work">${tray}${paper(c.grid(4,board),'max-width:350px;padding:7px')}${c.note('每行每列各一颗 · 点梅子收回')}</div>`)
 }
 c.on(k=>{
  const n=+k;
  if(placed.includes(n))placed=placed.filter(x=>x!==n);
  else if(placed.some(v=>Math.floor(v/4)===Math.floor(n/4)||v%4===n%4))return c.miss('这一排已有酸梅，不要挤在一起。');
  else{placed.push(n);c.sound('collect');c.pulse('I061','点上酸梅')}
  draw();if(placed.length===4)return c.win()
 });draw()
};
games[16]=c=>{
 const angle=[c.rand(3)+1,c.rand(4),c.rand(4)],names=['外','中','内'];
 let moves=0;
 function solve(){
  const copy=angle.slice(),out=[];
  for(let i=0;i<3;i++)while(copy[i]){
   copy[i]=(copy[i]+1)%4;copy[i+1]=((copy[i+1]||0)+1)%4;out.push(String(i))
  }
  return out
 }
 const best=solve().length;
 c.solve=solve;
 c.hint(()=>`从最外圈开始。接下来依次拨 ${solve().map(n=>names[n]).join('、')}。`);
 function draw(){
  const svg=vector(272,195,`<defs><radialGradient id="ball16" cx=".35" cy=".21" r=".78"><stop stop-color="#667683"/><stop offset="1" stop-color="#151d20"/></radialGradient></defs><circle cx="136" cy="98" r="96" fill="url(#ball16)"/>
   <path d="M136 4V98" stroke="${jade}" stroke-dasharray="4 3"/>
   ${angle.map((n,i)=>`<g transform="rotate(${90*n} 136 98)"><circle cx="136" cy="98" r="${81-i*28}" fill="none" stroke="#916946" stroke-width="10"/><circle cx="136" cy="98" r="${81-i*28}" fill="none" stroke="#d3b781" stroke-width="5" stroke-dasharray="1 4"/><circle cx="136" cy="${17+28*i}" r="8" fill="${ink}" stroke="${n?'#914816':jade}" stroke-width="3"/></g>`).join('')}`);
  c.render(svg+c.note('顺时针转动四分之一圈　·　已拨 '+moves+' 次')+
    c.grid(3,names.map((name,i)=>c.btn(i,name+'圈 ↻',!angle[i]?'done':''))))
 }
 c.on(k=>{
  const i=+k;moves++;
  angle[i]=turn(angle[i]+1,4);
  if(i<2)angle[i+1]=turn(angle[i+1]+1,4);
  c.sound('crack');draw();
  if(angle.every(v=>!v))return c.win(Math.min(25,(moves-best)*2))
 });draw()
};
games[17]=c=>{
 const base=2+c.rand(2),crust=base===2?3:2;
 const plan=[base,5,crust],layers=['底壳','热馅','顶壳'];
 let placed=[0,0,0],step=0,inside=[];
 const sizes=[1,...c.shuffle([2,3,4])],ingredients=['I001','I062','I028','I063'];
 const fillings=()=>[2,3].map(n=>String(sizes.indexOf(n)));
 c.solve=()=>[...Array(base).fill('0'),'set',...fillings(),'set',...Array(crust).fill('0'),'set'];
 c.hint(()=>`米饭做两层外壳，中间放一份${c.name(ingredients[sizes.indexOf(2)])}和一份${c.name(ingredients[sizes.indexOf(3)])}，正好五格。`);
 dragFood(c,'.ha-fill','.ha-shell',el=>c.act(el.dataset.act));
 function press(dy){
  const d=clamp(dy/24);
  c.root.querySelector('.ha-press').setAttribute('transform',`translate(0 ${d*16})`);
  c.root.querySelector('.ha-ring').setAttribute('stroke-dasharray',`${d*100} 100`)
 }
 const release=()=>press(0);
 c.gesture('.ha-shell',{
  move({dy}){press(dy)},
  cancel:release,
  end(p){release();if(p.dy>=24)c.act('set')}
 });
 function band(k,i){
  const y=151-i*16,base=['#d8861c','#9c321d','#da6747','#3c6525'][k],grain=['#ffdfa0','#e58b68','#ffd0a3','#acce51'][k];
  return `<rect x="8" width="164" y="${y}" height="17" fill="${base}"/>`+
   seq(37).map(j=>{
    const x=10+j*41%159,cy=y+2+(j*31+i*13)%12;
    return `<ellipse cx="${x}" cy="${cy}" rx="${k?5.5:6.5}" ry="${k?4.5:2.5}" fill="${grain}" fill-opacity="${.54+j%4*.15}" transform="rotate(${(j*31)%77-38} ${x} ${cy})"/>`
   }).join('')
 }
 function draw(){
  const full=placed[step]===plan[step];
  const rows=[...Array(placed[0]).fill(0),...inside,...Array(placed[2]).fill(0)];
  const level=167-plan.slice(0,step+1).reduce((sum,n)=>sum+n,0)*16;
  const fig=vector(312,178,`<defs><clipPath id="mould17"><circle cx="90" cy="87" r="80"/></clipPath></defs>
   <defs>${ramp('ha-brass','#735235','#fae0a4','#674128','#ddab5d','#9e7957')}
    <radialGradient id="ha-shade"><stop offset=".66" stop-color="#56371a00"/><stop offset="1" stop-color="#281404a8"/></radialGradient></defs>
   <circle cx="90" cy="87" r="81" fill="#16201e" stroke="url(#ha-brass)" stroke-width="7"/>
   <g clip-path="url(#mould17)">${rows.map(band).join('')}
    <circle cx="90" cy="87" r="80" fill="url(#ha-shade)"/>
    ${seq(10).map(i=>`<path d="M6 ${7+i*16}H176" stroke="#fffae64a" stroke-width="1"/>`).join('')}
    <path d="M6 ${level}H176" stroke="${jade}" stroke-width="2" stroke-dasharray="5 4"/>
    <g class="ha-press"><rect x="4" width="172" y="${146-rows.length*16}" height="5" rx="2" fill="url(#ha-brass)"/></g>
   </g>
   <circle class="ha-ring" cx="90" cy="87" r="81" fill="none" pathLength="100" transform="rotate(-90 90 87)" stroke="${jade}" stroke-dasharray="0 100" stroke-width="5"/>
   <circle class="ha-shell" cx="90" cy="87" r="83" fill="transparent"/>
   ${layers.map((name,i)=>`<text x="194" y="${116-i*36}" font-size="16" fill="${step===i?ink:'#e3e5cf'}">${name}　${placed[i]} / ${plan[i]}</text>`).join('')}
   <text x="194" y="154" font-size="15" fill="${jade}">${full?'下滑压实 ↓':'← 拖入食材'}</text>`);
  const tray=c.grid(4,ingredients.map((id,i)=>c.btn(i,`${c.img(id)}<span>${['饭','肉泥','虾','豆'][i]}+${sizes[i]}</span>`,'tile ha-fill')));
  c.render(`<div class="ha-work">${fig}${tray}${c.row(c.btn('reset','清空本层'),c.btn('set',step===2?'封顶':'压实','hot'))}</div>`)
 }
 c.on(k=>{
  if(k==='set'){
   if(placed[step]!==plan[step])return c.miss('这一层还有空隙，补满再压实。');
   if(++step===3)return c.win();
   speak(c,'这一层合好了，接着铺'+layers[step]+'。')
  }else if(k==='reset'){placed[step]=0;if(step===1)inside=[]}
  else if((step===1)===(k==='0'))return c.miss('弄反了，眼下该铺'+layers[step]+'。');
  else if(placed[step]+sizes[k]>plan[step])return c.miss('盛不下了，可以先清空本层。');
  else{
   placed[step]+=sizes[k];
   if(step===1)inside.push(...Array(sizes[k]).fill(+k));
   c.sound('pour');c.pulse(ingredients[k],'铺入'+layers[step])
  }
  draw()
 });draw()
};
games[18]=c=>{
 const colors=['#b84851','#d68b32','#4f965e','#eee0bd','#8e513a'],labels=['苋菜','南瓜','绿豆','松子','龙眼'];
 const pantry=['I067','I068','I069','I070','I071'];
 const board=c.shuffle(seq(25).map(n=>n%5));
 let moves=0;
 function lake(a){
  const group=new Set([0]);
  for(const n of group)for(const i of [n-5,n+5,n%5?n-1:-1,n%5!==4?n+1:-1])if(a[i]===a[0])group.add(i);
  return group
 }
 function pour(a,k){
  const b=a.slice();for(const n of lake(a))b[n]=k;return b
 }
 function solve(){
  const out=[];let a=board.slice();
  while(lake(a).size<25){
   const choices=seq(5).map(n=>({n,next:pour(a,n)}));
   choices.sort((x,y)=>lake(y.next).size-lake(x.next).size);
   a=choices[0].next;out.push(String(choices[0].n))
  }
  return out
 }
 const par=solve().length;
 c.solve=solve;
 c.hint(()=>`先选${labels[+solve()[0]]}。尽量选一倒就能连上更多米粒的食材。`);
 dragFood(c,'.ha-topping','.ha-pot',el=>c.act(el.dataset.act));
 function draw(){
  const area=lake(board);
  const grains=board.map((v,n)=>`<span class="${area.has(n)?'ha-joined':''}" style="color:${v===3?'#45301f':'#fff'};background-color:${colors[v]}">${n?'':'起'}${'红金绿白棕'[v]}</span>`).join('');
  const pot=`<div class="ha-pot">${grains}</div>`;
  const tray=c.grid(5,labels.map((s,i)=>c.btn(i,`${c.img(pantry[i])}<span style="border-color:${colors[i]}">${s}</span>`,'tile ha-topping',board[0]===i)));
  c.render('<div class="ha-work">'+c.note('已融合 '+area.size+' / 25　·　'+moves+' 手　·　目标 '+par+' 手')+
   pot+c.note('拖食材入锅或点按 · 连接金边米粒')+tray+'</div>')
 }
 c.on(k=>{
  const next=pour(board,+k);
  if(lake(next).size===lake(board).size)return c.miss('这种米粒还没挨着金边，换一种颜色。');
  board.splice(0,25,...next);moves++;c.sound('pour');c.pulse(pantry[k],labels[k]+'入粥');draw();
  if(lake(board).size===25)c.win(Math.max(0,moves-par)*2)
 });draw()
};
})();
