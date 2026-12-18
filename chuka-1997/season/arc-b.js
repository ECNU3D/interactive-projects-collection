// 第 19 至 35 集。分集稿改编对白；每一条分支都有对应角色的现场反应。
(() => {
'use strict';
const games = {};
const episodes = [];
function chapter(n,dish,task,rule,before,choices,mid,after) {
  episodes.push({n,dish,task,rule,before,choices:choices.map(([label,...lines])=>({label,lines})),mid,after,game:c=>games[n](c)});
}
chapter(19,'D27','银星渡河','点击星星移入空位。金星只能向右，银星只能向左。前进一步，或跳过一颗异色星，让两队交换彼岸。',
 [
  ['四郎','这顿饭真香！咦，钱袋呢？刚才进星汉村的时候还在呀！'],
  ['杨大师','那就留下来帮工。蕾雅和哈里的婚事近了，店里正缺人。'],
  ['嘟嘟','小当家，你看。每次哈里提起成亲，蕾雅就往厨房里瞧。']
 ],
 [
  ['听听蕾雅的心事',['蕾雅','我盼着他开口。可伊格尔见到我，只会低头揉面。']],
  ['去厨房找伊格尔',['伊格尔','我只是个三等厨师。老爷又怎么肯把蕾雅嫁给我呢？']]
 ],
 [
  ['小当家','七夕那天，隔着银河的牛郎织女，还有一座桥能走到一起呢。'],
  ['嘟嘟','你把面染得这么黑，是要把夜空装进碗里？'],
  ['小当家','嗯。还缺一条星光铺成的路。']
 ],
 [
  ['蕾雅','这碗银河面里，两颗星终于见面了。伊格尔，我也一直在等你。'],
  ['伊格尔','蕾雅！这一次，我要亲口告诉你父亲。'],
  ['杨大师','哈里惦记的是杨家的家业。我糊涂啊，差点拆散了你们。']
 ]);
chapter(20,'D28','白米吸金汤','点米钵将汤道顺时针转九十度。让中间的鸡汁沿金色汤道流到八钵白米中，全部浸润即可。',
 [
  ['提亚','哥哥走后，镇上都说是这些黑鸡招来的不幸。如今连黑羽馆的门都没人进了。'],
  ['小当家','能让我看看你养的鸡吗？连骨头也是黑的？'],
  ['提亚','嗯。哥哥从前最疼它们，哪怕剩我一个人，我也舍不得丢下它们。']
 ],
 [
  ['说出黑鸡的来历',['小当家','这是乌骨鸡啊！提亚，你哥哥留给你的可是好东西。']],
  ['邀请提亚参加评鉴',['嘟嘟','镇上的鸡料理评鉴会快开始了。让大伙儿先尝一口再说！']]
 ],
 [
  ['小当家','一看见黑色，他们就放下筷子。那就让白米饭先上桌。'],
  ['四郎','我明白了！饭底下藏着鸡，鸡的鲜味全跑到饭里去啦！']
 ],
 [
  ['董大人','才吃了几口饭，满嘴都是鸡肉的醇香。这锅里到底放了什么？'],
  ['小当家','请看，锅底正是黑羽馆的乌骨鸡。'],
  ['提亚','大家都来添饭了！哥哥，以后我会把黑羽馆的灶火一直生下去。']
 ]);
chapter(21,'D30','一刻三鲜','十五分钟内完成三蛋烧卖。先选一项开工，两双手可以同时忙活。点「等到下一步」推进时间，三样备齐再上笼。',
 [
  ['及第师傅','我和十全大师要上京一趟。小当家，阳泉酒家就交给你了。'],
  ['四郎','有我帮忙呢！客人要的炒什锦蔬菜，我已经端过去了。'],
  ['解师傅','这火候，也敢端给客人？把掌厨的叫来！']
 ],
 [
  ['替四郎担起责任',['小当家','是我没看好厨房。这盘菜，我来补。']],
  ['先听客人怎么说',['解师傅','有意思。小伙子，我倒想试试你在一刻钟里能做出什么。']]
 ],
 [
  ['解师傅','我只等十五分钟。端上一道让我服气的点心来！'],
  ['小当家','鸡蛋和进面皮，蟹黄包在里面……嘟嘟，还有皮蛋吗？'],
  ['嘟嘟','有！你忙你的，另一份交给我。']
 ],
 [
  ['解师傅','皮蛋的香气跟着蟹黄一起涌出来，外头还有鸡蛋的柔软。好一个三蛋烧卖！'],
  ['四郎','这下客人总算消气了吧？'],
  ['小当家','奇怪，他盯着蒸笼的眼神，倒像在等下一场比试。']
 ]);
chapter(22,'D31','钢棍走面','每笼十张面皮。向上推擀面杖，或点一下，两边各薄一层。把五笼都擀到一层，凑齐五十张。',
 [
  ['解师傅','三蛋烧卖，够资格！我姓解，江湖上的朋友叫我钢棍解师傅。'],
  ['嘟嘟','那个走遍各地、专找名厨比试的特级面点师？'],
  ['解师傅','小当家，我要跟你比烧卖。咱们各做五十人份，怎么样？']
 ],
 [
  ['请师父们作主',['十全大师','这么难得的对手，可别让他白跑一趟。']],
  ['打听五十人的分量',['解师傅','五十个人，都得吃上。可别把最后一笼做得比第一笼差！']]
 ],
 [
  ['及第师傅','接下吧。好好看看，面点师是哪一步开始计较分量的。'],
  ['小当家','五十人份……光是把面皮一张张擀匀，也得花不少工夫。']
 ],
 [
  ['四郎','快看那根钢棍！面皮一排排地飞出来啦！'],
  ['小当家','这么快，薄厚还一模一样！'],
  ['解师傅','看够了吗？我的烧卖，可要进笼了！']
 ]);
chapter(23,'D32','合拢大宇宙','把褶口往蒸笼中央捏，或点一下，它和左右两褶都会切换松紧。让八道褶同时收紧，封住巨型烧卖。',
 [
  ['四郎','解师傅只花了一半时间！可他的烧卖全歪了，怎么回事？'],
  ['解师傅','肉、虾、菜、蛋，各有各的分量。四格一般大，反倒坏了味道。'],
  ['小当家','原来这就是黄金比例！偏偏我选的材料，和他一样。']
 ],
 [
  ['仔细看肉馅',['小当家','同一头猪，肥瘦不同，嚼劲也不同。要是能把这些滋味都保留下来……']],
  ['再数一遍食客',['嘟嘟','五十个人都在等。你把所有面皮合到一块儿，难道要做一只？']]
 ],
 [
  ['小当家','对！把五十人的分量包在同一张皮里，每个部位各显其味。'],
  ['嘟嘟','这么大的皮，哪边收得太紧，旁边都会被扯开。']
 ],
 [
  ['十全大师','同一笼里，这边鲜嫩，那边醇厚。换个位置，又有新滋味！'],
  ['解师傅','我把分量算进一口，你却把整头猪包进一只。大宇宙烧卖，这回我输了！'],
  ['小当家','下次再见，我还想吃你的黄金比例烧卖！']
 ]);
chapter(24,'D34','异人馆席位','依照请帖上的三条线索，把四只盘子拖进对应席位，也可以先点盘，再点座位。全部摆妥后验席。',
 [
  ['嘟嘟','今天是娘的忌日。这封送给爹的请帖，怎么约在荒废的异人馆？'],
  ['及第师傅','到了。里头竟然点着灯……广州厨界的前辈们都在。'],
  ['小当家','送菜的人连声招呼也不打，转身就走。']
 ],
 [
  ['查看宴席上的盘子',['嘟嘟','每席都摆好了，连咱们三个人的位置都留着。']],
  ['找一找发请帖的人',['小当家','大厅尽头站着一个人。奇怪，他脸上为什么戴着面具？']]
 ],
 [
  ['旁白','主菜撤下，席间忽然传来一声闷响。'],
  ['李严','各位刚吃下的赤蛙肉有毒。想要解药，就请及第再跟我比一场。'],
  ['及第师傅','这席面，这几道菜……我记得当年的次序。']
 ],
 [
  ['李严','拼盘、油炸、汤锅。十六年前那场龙虾三争霸，今晚重来！'],
  ['嘟嘟','爹，你认识这个人？'],
  ['及第师傅','嘟嘟，退后。小当家，替我看顾好大家。']
 ]);
chapter(25,'D35','豆皮藏汁','把虾卷拖到对应工序，进度相同的虾卷会一起处理。也可逐个点选，再点工序。藏汁、收边、封口、裹糠，越少次越好。',
 [
  ['嘟嘟','爹！龙虾拼盘还在案上，你怎么了？'],
  ['小当家','师父遭了暗算。第一场我们输了，往后两场我替他上！'],
  ['李严','第二场比炸龙虾。谁先把完整的一道菜端上来，谁就赢。']
 ],
 [
  ['留意对手的酱碟',['小当家','他的凤尾虾快出锅了，可旁边的酱碟还是空的。']],
  ['把豆皮铺开',['四郎','这么薄的豆皮，包住虾仁还有空隙呢。你还要往里放什么？']]
 ],
 [
  ['小当家','把酱汁一起包进去。等虾炸好，就连最后一道工夫也省下了。'],
  ['嘟嘟','两边都收紧，千万别让汁流出来。']
 ],
 [
  ['李严','我的凤尾虾已经炸好了！只差……'],
  ['小当家','只差酱汁吧？我的云龙炸虾仁，咬开就有了！'],
  ['四郎','赶上啦！一人赢了一场，最后就看那口锅了。']
 ]);
chapter(26,'D37','山珍入锅','为清汤选山货。每列选一份，三份合起来要刚好达到鲜香目标，浓度也不能超线。点同一列可换料。',
 [
  ['李严','十六年了。这些干货总算能派上用场了。'],
  ['嘟嘟','十六年前……你就是当年和爹比试，要娶我娘的李严？'],
  ['李严','梅香等不到我的菜，及第却如愿以偿。这锅海龙锅，我一直留到今天。']
 ],
 [
  ['看清海龙锅的汤色',['小当家','瑶柱、海参、干鲍鱼，光是这锅汤就厚得惊人。']],
  ['先尝一片龙虾',['小当家','龙虾本身的甜味这么轻，太浓的汤会把它淹没的。']]
 ],
 [
  ['嘟嘟','对手尽用海味，咱们到哪儿找比他更好的干货？'],
  ['小当家','往山里找。香菇、山菌、野菜，留下清香，好让龙虾唱主角。']
 ],
 [
  ['李严','几样山菜，就想和我十六年的心血一较高下？'],
  ['小当家','宝山飞龙锅，请趁热尝尝。'],
  ['四郎','两口锅都揭开了，这一票到底交给谁啊？']
 ]);
chapter(27,'D37','四郎辨鲜','两锅汤各尝三口。每口同时出现两种滋味，点更强的一味留下记录，最后选出虾味胜出次数更多的一锅。',
 [
  ['李严','小鬼，最后这一票归你。好好尝，席上这些人的命都在你手里。'],
  ['四郎','我？这两锅是谁煮的，我连看都没看见啊！'],
  ['小当家','四郎，闭上眼睛。你只要记得，今天比的是什么。']
 ],
 [
  ['从汤底尝起',['四郎','这汤真厚，海味一层叠一层，喝一口还想再喝。']],
  ['从虾肉尝起',['四郎','咦？这一片刚入口还很清淡，越嚼倒越甜了。']]
 ],
 [
  ['嘟嘟','别催他，让他慢慢分辨。'],
  ['四郎','是龙虾！我要找出哪一锅把龙虾的鲜甜留到了最后。']
 ],
 [
  ['四郎','我选有山菜的这一锅。吃完以后，我还记得虾的味道。'],
  ['及第师傅','李严，当年那件事，梅香一直没有告诉你真相。'],
  ['旁白','众人终于获救。听完梅香隐瞒的往事，李严才明白，自己恨错了人。']
 ]);
chapter(28,'D39','溪谷捕鱼','从小筏向左前、正前或右前划，或点下方方向。每划一桨，筏子会再随水流横移一格。接上鲤鱼和油菜花，避开河石。',
 [
  ['四郎','阳泉酒家难得放假。跟我往上游走，保准钓条大家伙！'],
  ['嘟嘟','四郎！都怪你带的好路，咱们三个全摔到河谷底下了！'],
  ['解师傅','哟，这不是大宇宙烧卖的小师傅吗？今天也来钓鱼？']
 ],
 [
  ['邀解师傅一起做饭',['解师傅','上回咱俩比手艺，今天倒可以合伙开顿饭。']],
  ['问四郎钓到什么',['四郎','鱼还没钓着。倒是河弯那儿，开了好大一片油菜花！']]
 ],
 [
  ['小当家','鲤鱼的鲜，油菜花的香。解师傅，你那儿还有面粉吗？'],
  ['解师傅','面皮我来擀。你们看准水流，把馅料带回来！']
 ],
 [
  ['嘟嘟','热腾腾的原野水饺，一咬开，连河谷的春天都吃进去了。'],
  ['解师傅','这顿吃得痛快！下回有好料，记得叫上我。'],
  ['旁白','回城后，解师傅突然遇袭。对方要找的人，却是小当家。']
 ]);
chapter(29,'D40','水牛归盘','把三块牛肉拼满方盘。选好肉块，按需旋转，拖到盘里放下白点所在的一角。也可点选落格，点已摆好的肉能取回。',
 [
  ['十全大师','小当家，今天有位客人要回来。替我备下一头大水牛吧。'],
  ['小当家','这么大一头，要收拾到什么时候……咦？怎么连肉都分好了！'],
  ['嘟嘟','雷恩！你一走就是四年，今天总算回来了！']
 ],
 [
  ['观察盘里的纹理',['小当家','筋和肉分得这么清楚，盘里居然连一小块都没落下。']],
  ['问嘟嘟旧日的雷恩',['嘟嘟','从前在阳泉酒家，他连只小动物受了伤都舍不得。']]
 ],
 [
  ['雷恩','四年前的事，你倒还记得。'],
  ['十全大师','小当家，先把这些肉按部位归好盘，再看看他的本领。']
 ],
 [
  ['小当家','每一块都各得其所。雷恩，你这四年究竟去了哪里？'],
  ['雷恩','我从黑暗料理界来。大师，我要带走那件传说中的厨具。'],
  ['嘟嘟','你……还是我认识的那个雷恩吗？']
 ]);
chapter(30,'D41','银鳞一扫','沿鱼身横刮或竖刮，清去整行或整列鱼鳞。也可点行尾、列底的箭头。尽量在三次内清干净。',
 [
  ['十全大师','永灵刀由谁继承，就在大仙寺分个高下。题目是真鲷！'],
  ['雷恩','这一尾鱼，从头到尾，每一处都有它的滋味。'],
  ['四郎','七星刀！一转眼，雷恩那边竟然快做完两道菜了！']
 ],
 [
  ['看看小当家的案板',['嘟嘟','奇怪，你只拿出一根钢丝。咱们的菜呢？']],
  ['先观察整尾真鲷',['小当家','得先记清鱼原来的样子。等一会儿，我还得让它好好躺在盘子里。']]
 ],
 [
  ['小当家','这身银鳞得去得干净。鱼身却一点也不能散。'],
  ['四郎','都这个时候了，你到底还在等什么啊？']
 ],
 [
  ['解师傅','让一让！小当家，你等的百穴菜刀，我给你送来了！'],
  ['小当家','好，接下来可以动手了。'],
  ['嘟嘟','这么薄、这么软……你想把真鲷变成什么模样呢？']
 ]);
chapter(31,'D42','四味合图','四大风味藏在八片鱼身中。拖动或依次点选横竖相邻的两片来交换位置。参照右下角的盘位，拼回完整的大陆图。',
 [
  ['雷恩','鱼身能做生鱼片，鱼下巴也能红烧、清蒸。请尝尝这四道真鲷料理。'],
  ['关长老','连平常容易漏掉的地方，也有这样好的滋味！'],
  ['四郎','小当家，你怎么端了条完整的鱼上来？刚才忙了半天，什么都没做吗？']
 ],
 [
  ['让四郎再靠近些',['小当家','你瞧鱼头和鱼尾之间，藏着几种颜色？']],
  ['请长老们站起来看',['嘟嘟','原来要从上往下看，整盘的图案才看得清！']]
 ],
 [
  ['小当家','原先是一尾鱼。等它展开，诸位就可以从一地尝到另一地。'],
  ['解师傅','好小子，你把四方风味全藏在鱼身里啦！']
 ],
 [
  ['苏长老','这是真鲷大陆图！同一尾鱼走遍四方，各有性情。'],
  ['关长老','两边各有四种滋味，我们四个老头子也难分高下。'],
  ['雷恩','既然如此，我要求加赛。还用真鲷！']
 ]);
chapter(32,'D48','冰火同席','沿火力条滑动，观察春卷上色，松手加热一轮。也可直接点选火力。让皮色与馅温恰好同时达到目标，再起锅。',
 [
  ['雷恩','真鲷的口感有个最好的时刻。过了那一刻，再好的手艺也追不回来。'],
  ['四郎','他的北辰天狼刃居然是冰做的！整座鱼山都在冒冷气。'],
  ['嘟嘟','烈冰鲜鲷山已经端上去了。咱们的鱼，赶得上吗？']
 ],
 [
  ['听听评审的反应',['关长老','鱼片一入口就弹了回来，冰凉的鲜味在舌头上化开了！']],
  ['留意灶上的火',['解师傅','人家正端冰山，你却把火生得这么旺。好大的胆子！']]
 ],
 [
  ['小当家','雷恩抓住的是鱼最鲜的那一刻。我想把那一刻留到客人咬开春卷的时候。'],
  ['嘟嘟','皮要酥，里面的真鲷还得嫩。咱们得一边看火，一边看馅。']
 ],
 [
  ['小当家','趁热，请尝尝转生春卷！'],
  ['关长老','脆皮刚破，热气就把鱼的鲜味送了出来！'],
  ['雷恩','一个用冰，一个用火。现在，就等长老们的判决了。']
 ]);
chapter(33,'D48','双印霸龙纹','观察小当家一侧点亮的纹样。雷恩一侧是镜像，按左右对称的位置逐行点出第二道纹。两枚印记必须完全相合。',
 [
  ['十全大师','加赛的胜者是小当家。不过，还得看永灵刀认不认你。'],
  ['嘟嘟','亮起来了！那道纹路，是一条龙！'],
  ['十全大师','霸龙纹。只有得到这件厨具认可的人，才能让它显现。']
 ],
 [
  ['让雷恩也试一试',['小当家','雷恩，你对料理的心意，我在那座鲷鱼山里尝到了。你也来吧。']],
  ['问大师纹样的意思',['十全大师','论厨艺，我能判出高下。可这道纹样，认的是掌厨人的心。']]
 ],
 [
  ['雷恩','你就不怕我真把它带回黑暗料理界？'],
  ['小当家','我相信刚才跟我比试的那位厨师。']
 ],
 [
  ['嘟嘟','雷恩那里也有霸龙纹！两道纹一模一样！'],
  ['雷恩','我早就离开黑暗料理界了。这次回来，是不想让厨具落在他们手里。'],
  ['旁白','一场抢夺过后，永灵刀失去了灵力。'],
  ['十全大师','其余七件也有危险。你们一道出发，一定要赶在他们前面！']
 ]);
chapter(34,'D49','一线扎五节','左右拖动绳结，每次移动一格，也可点绳结对应的箭头。左右两节会一长一短，让五节香肠的长度相同。',
 [
  ['四郎','上海人怎么一见到咱们，就喊什么黑暗料理界？'],
  ['阿Q','让开，让开！这是我在阳泉酒家的朋友。小当家，好久不见！'],
  ['小当家','阿Ｑ！幸亏你来得快，差点连接风饭都吃不上了。']
 ],
 [
  ['向阿Ｑ打听消息',['阿Q','最近城里风声很紧，厨界的长老们一直放心不下。']],
  ['请阿Ｑ露一手',['阿Q','在广州咱们一起炒过青椒肉丝。今天换我做道拿手菜给你。']]
 ],
 [
  ['旁白','接风宴上突然传来噩耗。阿Ｑ的父亲和长老们被挟持了。'],
  ['阿Q','他们要厨具地图，还要我们凑齐四个人应战。算我一个！'],
  ['雷恩','到场上，没有人能替你掌勺。先让我们看看你的手艺。']
 ],
 [
  ['阿Q','请尝尝我的鱼翅香肠。每一节，肉馅和细丝都得一样匀。'],
  ['雷恩','这份细心，我认了。第四个位置是你的。'],
  ['小当家','咱们四个一起去，把人平安带回来！']
 ]);
chapter(35,'D50','澄清五鸡汤','汤面会分三轮浮起泡沫。沿汤面滑动，连续撇去乳白浮沫，也可逐个点掉。避开金色油珠，每轮撇净后再收汤。',
 [
  ['四郎','这条船廊黑漆漆的，还要走多久啊？'],
  ['小当家','前面有光……好大！他们竟在楼麟舰上搭了这么大一座赛场。'],
  ['张总管','宴席的第一道，汤！人质和地图的去向，就看你们的表现了。']
 ],
 [
  ['先看对方的汤锅',['雷恩','锦毛虎骆可。他那双铁腕，最拿手的就是把鲜味全逼进一锅汤里。']],
  ['问阿Ｑ准备好了没有',['阿Q','第一场让我来。爹还在他们手里，我一定得赢下来。']]
 ],
 [
  ['骆可','寻常的一碗鸡汤，能有多鲜？那就让五只整鸡，一起为这碗汤出力！'],
  ['解师傅','五只鸡浓缩成一碗，连一点浑浊都不留。这锅得盯得真紧。']
 ],
 [
  ['骆可','这碗顶汤，喝一口，满嘴都是鲜味。你拿什么来比？'],
  ['小当家','好浓！喝完这碗，还能吃得下后面的菜吗？'],
  ['阿Q','对了，这是整桌宴席的第一道。我知道该端什么汤了！']
 ]);
window.Arcs.push(...episodes);

const range=n=>Array.from({length:n},(_,i)=>i);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const adjacent=(i,j,w)=> Math.abs(i%w-j%w)+Math.abs(Math.floor(i/w)-Math.floor(j/w))===1;
const tiny=(s,col='#efcd8b')=>`<span style="color:${col};font-size:12px;line-height:1.5">${s}</span>`;
const cap=(body,width=390)=>`<div style="width:100%;max-width:${width}px;margin:0 auto">${body}</div>`;
const picture=(c,id,size=52)=>`<img draggable="false" src="${c.url(id)}" alt="${c.name(id)}" style="width:${size}px;height:${size}px;object-fit:contain;filter:drop-shadow(0 2px 4px #0907046b)">`;
const strip=(s,color)=>`<div style="height:7px;width:100%;border-radius:1em;background:#0006;margin:5px 0;overflow:hidden"><div style="height:100%;width:${Math.min(100,s)}%;background:${color};border-radius:1em"></div></div>`;

// 银河上的七个落脚点。金银两队各向对岸移动，滑步或越过一颗异色星。
games[19]=c=>{
 const opening=[1,1,1,0,-1,-1,-1],goal=opening.slice().reverse().join();
 const history=[opening],state=()=>history.at(-1);
 function step(x,i){
  const j=x.indexOf(0),d=x[i];
  if(!d||!(i+d===j||(i+d*2===j&&x[i+d]===-d)))return null;
  const y=x.slice();y[j]=d;y[i]=0;return y
 }
 function plan(x){
  if(x.join()===goal)return [];
  for(const i of range(7)){
   const y=step(x,i);if(!y)continue;
   const trail=plan(y);
   if(trail)return [String(i),...trail]
  }
 }
 function draw(){
  const x=state();
  const pieces=x.map((d,i)=>{
   const color=d>0?'#ffe4a2':'#b6e2ff',arrow=d>0?'→':'←';
   const star=`<span aria-hidden="true" style="font-size:23px;color:${color};text-shadow:0 0 12px ${color}b8;line-height:1.05">✦</span>`;
   const text=d>0?'金星向右':'银星向左';
   return c.btn(i,d?star+'<b style="color:'+color+'">'+arrow+'</b>':tiny('空'),d>0?'tile on':d<0?'tile':'tile dim',!d)
    .replace('<button','<button aria-label="第'+(i+1)+'格'+(d?text:'空位')+'"')
  });
  c.render(cap(c.note('金星向右　·　银星向左　·　已走 '+(history.length-1)+' 步')+
   `<div style="min-height:155px;padding:15px 0 6px;border-radius:14px;background:radial-gradient(ellipse at center,#05172ccc,#10192935),url('${c.url('D27')}') center / cover;box-shadow:inset 0 0 20px #050611">
    <div style="display:flex;justify-content:space-between;padding:0 10px;text-shadow:0 1px 5px black;font-weight:bold"><span>牛郎</span><span>织女</span></div>
    ${c.grid(7,pieces)}
    <div style="font-size:12px;letter-spacing:.1em;color:#fff4d6;text-shadow:0 1px 3px #000">目标　← ← ←　空　→ → →</div>
   </div>`+c.note('可往前走一格，或跳过一颗异色星')+c.row(c.btn('back','退回一步','',history.length<2)),403))
 }
 c.solve=()=>plan(opening);
 c.hint(()=>{const path=plan(state());return path?'让第 '+(1+Number(path[0]))+' 格的星落入空位。':'这里过不去，先退回上一步。'});
 c.on(a=>{
  if(a==='back'){if(history.length>1){history.pop();c.miss('让两色的星相互穿插。',1);draw()}return}
  const y=step(state(),Number(a));
  if(!y)return c.miss('要朝箭头方向走，一次只能跳过一颗异色星。');
  history.push(y);draw();c.sound('collect');
  if(y.join()===goal)c.win();
  else if(!plan(y))c.msg('星路塞住了，试试退回上一步。','bad')
 });
 draw()
};

// 用以中心为根的生成树确定可通畅浸润的米粒，随后独立旋转各处沟槽。
games[20]=c=>{
 const slots=range(9),dirs=range(4),next=(i,d)=>i+[-3,1,3,-1][d];
 const valid=(i,d)=>{const j=next(i,d);return j>=0&&j<9&&adjacent(i,j,3)};
 const opposite=d=>(d+2)%4;
 const target=slots.map(()=>0),wet=[4];
 while(wet.length<9){
  const options=wet.flatMap(i=>dirs.filter(d=>valid(i,d)&&!wet.includes(next(i,d))).map(d=>[i,d]));
  const [i,d]=options[c.rand(options.length)],j=next(i,d);
  target[i]|=1<<d;target[j]|=1<<opposite(d);wet.push(j)
 }
 const turn=x=>((x<<1)&15)|(x>>3),masks=target.map((v,i)=>i===4?v:range(c.rand(4)).reduce(x=>turn(x),v));
 function water(){
  const q=[4];
  for(const i of q)for(const d of dirs){
   const j=next(i,d);
   if(valid(i,d)&&!q.includes(j)&&(masks[i]&(1<<d))&&(masks[j]&(1<<opposite(d))))q.push(j)
  }
  return q
 }
 function plan(){
  return slots.flatMap(i=>{
   const clicks=[];
   for(let x=masks[i];x!==target[i];x=turn(x))clicks.push(String(i));
   return clicks
  })
 }
 // 连通九格至少需八条边，恰好使用全部十六个端点，故不存在额外的漏口。
 if(water().length===9||plan().length<5)for(const i of slots)if(i!==4)masks[i]=turn(target[i]);
 if(water().length===9){const i=slots.find(i=>i!==4&&turn(masks[i])!==masks[i]);masks[i]=turn(masks[i])}
 const budget=plan().length;
 let moves=0;
 function draw(){
  const live=water();
  const tiles=masks.map((mask,i)=>{
   const active=live.includes(i),pipe=active?'#ffcc6f':'#829589';
   const lines=dirs.filter(d=>mask&(1<<d));
   const shape=lines.map(d=>`<path d="M 50 50 V 0" transform="rotate(${90*d} 50 50)" stroke="${pipe}" stroke-width="6" vector-effect="non-scaling-stroke"/>`).join('');
   const label='第'+(i+1)+'格，'+lines.map(d=>'上右下左'[d]).join('、')+(active?'，已浸润':'，待浸润');
   const visual=`<span style="display:grid;place-items:center;position:relative;width:100%;height:62px">
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;width:100%;height:100%;inset:0">${shape}</svg>
    <span style="position:relative;filter:${active?'none':'grayscale(.9)'};opacity:${active?1:.72}">${picture(c,i===4?'I073':'I065',40)}</span></span>`;
   return c.btn(i,visual,active?'on':'',i===4).replace('<button',`<button aria-label="${label}" style="padding:0"`)
  });
  c.render(cap(c.note('浸润 '+(live.length-1)+' / 8 钵　·　已转 '+moves+' 次')+c.grid(3,tiles)+
   c.note('从中心向外接通汤道　·　'+budget+' 次内满分'),278))
 }
 c.solve=plan;
 c.hint(()=>{const i=Number(plan()[0]);return '把第 '+(1+Math.floor(i/3))+' 行第 '+(1+i%3)+' 格顺时针旋转 '+plan().filter(v=>+v===i).length+' 次。'});
 c.on(a=>{
  const n=water().length;masks[+a]=turn(masks[+a]);moves++;draw();
  if(moves>budget)c.miss('超出预计次数，注意接口。',1);
  const size=water().length;
  if(size>n)c.sound('pour');
  if(size===9)c.win()
 });
 draw()
};

games[21]=c=>{
 const jobs=c.shuffle([['鸡蛋和面','I002',7+c.rand(2)],['备蟹黄','I076',5],['切皮蛋','I075',4]]);
 const order=range(3).sort((a,b)=>jobs[b][2]-jobs[a][2]).map(String);
 let t=0,ends=[0,0,0];
 const busy=()=>ends.filter(x=>x>t);
 const ready=()=>ends.every(x=>x>0&&x<=t);
 function draw(){
  c.render(c.note('剩 '+(15-t)+' 分钟　·　空闲 '+(2-busy().length)+' 人')+c.bar(15-t,15)+
   c.grid(3,jobs.map(([name,id,d],i)=>c.btn(i,picture(c,id,44)+`<span style="font-size:13px">${name}</span>`+
    tiny(!ends[i]?d+' 分钟':ends[i]>t?'还需 '+(ends[i]-t)+' 分钟':'备妥'),!ends[i]?'tile':ends[i]>t?'on tile':'done tile',!!ends[i])))+
   c.row(c.btn('wait','等到下一步','',!busy().length),c.btn('steam','上笼蒸 6 分钟','hot',!ready())))
 }
 c.solve=()=>[...order.slice(0,2),'wait',order[2],'wait','wait','steam'];
 c.hint('先让一人和面，另一人连续处理蟹黄和皮蛋。上笼必须留足六分钟。');
 c.on(a=>{
  if(a==='steam'&&ready()){c.sound('sizzle');c.win();return}
  if(a==='wait'&&busy().length)t=Math.min(...busy());
  else if(!ends[+a]&&jobs[+a]){
   if(busy().length===2)return c.miss('两个人都在忙，先等一项做完。');
   ends[+a]=t+jobs[+a][2];c.sound('tap')
  }
  if(t>9||ends.some(x=>x>9)){
   t=0;ends=[0,0,0];c.miss('来不及蒸了！重新分工，让和面的人先开工。',6)
  }
  draw()
 });
 draw()
};

// Only the preview changes during a gesture. Reuse the corresponding button
// actions on release so scoring, undo, hints and keyboard play stay identical.
function handle(c,selector,begin){
 let op;
 c.gesture(selector,{
  start(p){op=begin(p);return !!op},
  move(p){if(p.moved)op.move(p)},
  end(p){
   const last=op;op=null;
   if(p.moved)last.move(p);
   last.clear();
   if(p.moved&&p.el.isConnected)last.commit(p)
  },
  cancel(){op?.clear();op=null}
 })
}
const limit=(n,min,max)=>Math.max(min,Math.min(n,max));

// Use the drop targets' rectangles, including disabled recipe steps which
// become available only once their ingredients have been selected.
function transfer(c,source,dest,prepare){
 handle(c,source,({el})=>{
  const op=prepare(el.dataset.act);
  if(!op)return;
  const targets=[...c.root.querySelectorAll(dest)].filter(b=>b!==el)
   .map(b=>({b,box:b.getBoundingClientRect()}));
  let over=null;
  return {
   move({x,y,dx,dy}){
    el.classList.add('hb-lift');
    el.style.setProperty('--carry',`translate(${dx}px,${dy}px)`);
    const hit=targets.find(({box:t})=>x>=t.left&&x<=t.right&&y>=t.top&&y<=t.bottom)?.b;
    op.preview?.(hit?.dataset.act);
    if(hit===over)return;
    over?.classList.remove('hb-slot','hb-warn');over=hit;
    if(hit)hit.classList.add(op.valid(hit.dataset.act)?'hb-slot':'hb-warn')
   },
   clear(){
    op.clear?.();
    el.classList.remove('hb-lift');el.style.removeProperty('--carry');
    over?.classList.remove('hb-slot','hb-warn')
   },
   commit(){if(over)op.place(over.dataset.act)}
  }
 })
}

games[22]=c=>{
 const roll=range(4).map(()=>1+c.rand(2)),h=range(5).map(i=>1+(roll[i-1]||0)+(roll[i]||0));
 const history=[];
 function draw(){
  c.render(c.note('每份十张　·　已擀好 '+10*h.filter(x=>x===1).length+' / 50 张')+
  c.grid(5,h.map(x=>`<div class="hb-dough">
  <div>${range(x).map(j=>`<span style="bottom:${j*9+4}px"></span>`).join('')}</div>
  ${tiny(x===1?'擀好':x+' 层',x===1?'#9ce0af':'#efd9ab')}</div>`))+
  '<div style="padding:0 10%">'+c.grid(4,range(4).map(i=>c.btn(i,`<span aria-label="向上擀第${i+1}、${i+2}笼">↑</span><i></i>`,'hb-pin',h[i]===1||h[i+1]===1)))+'</div>'+
  c.row(tiny('向上推杖，左右各薄一层'),c.btn('undo','撤回一擀','',!history.length)))
 }
 handle(c,'.hb-pin',({el})=>{
  const i=+el.dataset.act,stacks=[...c.root.querySelectorAll('.hb-dough')].slice(i,i+2);
  return {
   move({dy}){
    const push=limit(-dy,0,112),t=Math.min(1,push/68);
    el.style.setProperty('--push',-push+'px');
    for(const stack of stacks){
     stack.firstElementChild.style.transform=`scale(${1+t*.16},${1-t*.35})`;
     stack.classList.toggle('hb-slot',push>=26)
    }
   },
   clear(){
    el.style.removeProperty('--push');
    for(const stack of stacks){stack.firstElementChild.style.transform='';stack.classList.remove('hb-slot')}
   },
   commit({dy}){if(dy<=-26)c.act(i)}
  }
 });
 c.solve=()=>roll.flatMap((n,i)=>Array(n).fill(String(i)));
 c.hint(()=>{const left=roll.map((n,i)=>n-history.filter(x=>x===i).length);
   return left.some(x=>x<0)?'有一处擀多了，先撤回，再从两端朝中间擀。':'从左数第 '+(left.findIndex(x=>x>0)+1)+' 把擀面杖还可以擀。'});
 c.on(a=>{
  if(a==='undo'&&history.length){const i=history.pop();h[i]++;h[i+1]++;c.miss('这次换个方向擀。',2)}
  else if(h[+a]>1&&h[+a+1]>1){
   const i=+a;history.push(i);h[i]--;h[i+1]--;c.sound('tap');c.pulse('I077','两笼面皮各薄一层')
  }
  draw();if(h.every(x=>x===1))c.win();
  else if(!h.some((v,i)=>v>1&&h[i+1]>1))c.msg('薄厚不均，撤回一擀再试。','bad')
 });
 draw()
};

games[23]=c=>{
 const toggle=(mask,i)=>mask^(1<<i)^(1<<((i+1)%8))^(1<<((i+7)%8));
 const plan=c.shuffle(range(8)).slice(0,3+c.rand(2));
 let mask=plan.reduce(toggle,255),moves=0;
 function draw(){
  const nodes=range(8).map(i=>{
   const a=i*Math.PI/4,on=!!(mask&(1<<i));
   return `<span class="hb-pleat" style="left:${50+40*Math.sin(a)}%;top:${50-40*Math.cos(a)}%;--axis:${i*45}deg">${c.btn(i,String(i+1),on?'done':'')}</span>`
  }).join('');
  c.render(c.note('青色已收紧　·　'+mask.toString(2).replaceAll('0','').length+' / 8 褶')+
   `<div class="hb-basket">${picture(c,'D32',137)}${nodes}</div>`+c.note('朝笼心捏，左右两褶一起变'))
 }
 handle(c,'.hb-pleat button',({el})=>{
  const i=+el.dataset.act,basket=el.closest('.hb-basket'),pleats=basket.querySelectorAll('.hb-pleat');
  const trio=[i,(i+7)%8,(i+1)%8];
  let reach=0;
  return {
   move({dx,dy}){
    reach=limit(dy*Math.cos(i*Math.PI/4)-dx*Math.sin(i*Math.PI/4),0,50);
    for(const j of trio){
     const a=j*Math.PI/4,d=j===i?reach:reach*.34;
     pleats[j].style.translate=`${-Math.sin(a)*d}px ${Math.cos(a)*d}px`;
     pleats[j].classList.toggle('hb-squeeze',reach>=18)
    }
    basket.firstElementChild.style.scale=1-reach/350
   },
   clear(){
    for(const j of trio){pleats[j].style.translate='';pleats[j].classList.remove('hb-squeeze')}
    basket.firstElementChild.style.scale=''
   },
   commit(){if(reach>=18)c.act(i)}
  }
 });
 c.solve=()=>plan.map(String);
 c.hint(()=>{for(let k=1;k<256;k++){
   const path=range(8).filter(i=>(1<<i)&k);
   if(path.reduce(toggle,mask)===255)return '按下第 '+path.map(i=>i+1).join('、')+' 褶，每处一次。'
  }return '褶口已经合拢。'});
 c.on(a=>{mask=toggle(mask,+a);moves++;c.sound('flip');draw();c.pulse('P32','已收紧 '+range(8).filter(i=>mask&(1<<i)).length+' 道褶');
  if(moves>plan.length)c.miss('多收了一道褶，留意相邻两边。',1);
  if(mask===255)c.win()
 });
 draw()
};


games[24]=c=>{
 const dishes=['D34','D33','I081','I083'],titles=['龙虾','主菜','青叶','白盏'];
 const seats=c.shuffle(range(4)),[a,b,d,e]=seats,pool=c.shuffle(range(4));
 const clues=[titles[a]+'在最左',titles[d]+'紧挨'+titles[e]+'的左边',titles[b]+'不挨'+titles[e]];
 // 若第三条仅说不挨 e，d e b 的排列无法满足。唯一解为 a b d e。
 let active=-1,placed=[-1,-1,-1,-1];
 function draw(){
  c.render(c.note(clues.map(s=>`<span style="white-space:nowrap">${s}</span>`).join(' · '))+
   c.grid(4,pool.map(i=>c.btn('d'+i,picture(c,dishes[i],38)+tiny(titles[i]),active===i?'on tile':placed.includes(i)?'done tile':'tile')))+
   c.note(active<0?'拖盘入席　·　从左往右排列':'点一下要放「'+titles[active]+'」的位置')+
   c.grid(4,placed.map((i,k)=>c.btn('s'+k,i===-1?'第'+(k+1)+'席':picture(c,dishes[i],39)+tiny(titles[i]),i===-1?'':'tile')))+
   c.row(c.btn('ok','验席','hot',placed.includes(-1))))
 }
 transfer(c,'button.tile','[data-act^="s"]',key=>{
  const pos=+key.slice(1),item=key[0]==='d'?pos:placed[pos];
  if(item<0)return;
  return {
   valid:()=>true,
   place(slot){c.act('d'+item);c.act(slot)}
  }
 });
 c.solve=()=>seats.flatMap((i,k)=>['d'+i,'s'+k]).concat('ok');
 c.hint('从左到右是 '+seats.map(i=>titles[i]).join('、')+'。放错位置可以直接交换。');
 c.on(v=>{
  let i=+v.slice(1);
  if(v==='ok'){
   if(placed[0]!==a)return c.miss('先看看最左边应摆什么。');
   if(placed.indexOf(d)+1!==placed.indexOf(e))return c.miss(titles[d]+'要挨着'+titles[e]+'，而且得在左边。');
   if(placed.join()!==seats.join())return c.miss(titles[b]+'不能挨着'+titles[e]+'。');
   return c.win()
  }
  if(v[0]==='d')active=i;
  else if(active<0){if(placed[i]!==-1)active=placed[i];else c.msg('请先选一只盘子。')}
  else{
   const k=placed.indexOf(active);if(k!==-1)placed[k]=placed[i];
   placed[i]=active;c.pulse(dishes[active],titles[active]+' · 第'+(i+1)+'席');active=-1;c.sound('tap')
  }
  draw()
 });
 draw()
};

games[25]=c=>{
 const jobs=['藏酱汁','收两边','封豆皮','裹炸衣'],ids=['I082','P35','P35','P35','D35'];
 const stages=c.shuffle([0,1,2]),chosen=new Set();
 const roll=s=>`<span class="hb-roll" data-fold="${s}">${picture(c,ids[s],52)}</span>`;
 let actions=0;
 function draw(){
  c.render(c.note('拖到对应工序，同步处理　·　已做 '+actions+' 次')+
   c.grid(3,stages.map((s,i)=>c.btn('r'+i,`<span class="hb-portion">${roll(s)}${s<4?roll(s+1):''}</span>`+tiny('第'+(i+1)+'卷')+
   `<span style="font-size:13px">${s===4?'已完成':'待'+jobs[s]}</span>`,s===4?'done tile':chosen.has(i)?'on tile':'tile',s===4)))+
   c.grid(2,jobs.map((s,i)=>c.btn('j'+i,picture(c,['I085','I084','P35','I086'][i],32)+(i+1)+' '+s,'hb-job',!chosen.size)))+c.note('也可逐卷点选再点工序，四次做完可得满分'))
 }
 transfer(c,'[data-act^="r"]','.hb-job',key=>{
  const i=+key.slice(1);
  const group=chosen.has(i)?[...chosen]:range(3).filter(j=>stages[j]===stages[i]);
  const cards=group.map(j=>c.root.querySelector(`[data-act="r${j}"]`));
  const valid=k=>group.every(j=>+k.slice(1)===stages[j]);
  return {
   valid,
   preview(k){
    for(const card of cards){
     card.classList.add('hb-batch');
     card.classList.toggle('hb-fold',!!k&&valid(k))
    }
   },
   clear(){for(const card of cards)card.classList.remove('hb-batch','hb-fold')},
   place(k){
    // Respect a manual selection when dragging one of its items.
    for(const j of range(3))if(chosen.has(j)!==group.includes(j))c.act('r'+j);
    c.act(k)
   }
  }
 });
 c.solve=()=>jobs.flatMap((_,j)=>[...range(3).filter(i=>stages[i]<=j).map(i=>'r'+i),'j'+j]);
 c.hint(()=>{const min=Math.min(...stages);return '一起选中所有「待'+jobs[min]+'」的虾卷，再点对应工序。让慢的追上快的。'});
 c.on(v=>{
  const i=+v.slice(1);
  if(v[0]==='r'){
   if(chosen.has(i))chosen.delete(i);else chosen.add(i);
   draw();return
  }
  if(!chosen.size)return;
  if([...chosen].some(k=>stages[k]!==i)){chosen.clear();draw();return c.miss('选中的虾卷工序不合，请重新选。')}
  for(const k of chosen)stages[k]++;
  c.pulse(i===3?'D35':'P35',jobs[i]+' · '+chosen.size+' 卷');
  actions++;chosen.clear();draw();c.sound('flip');
  if(actions>4)c.miss('可以将同一步的虾卷一起处理。',2);
  if(stages.every(x=>x===4))c.win()
 });
 draw()
};

games[26]=c=>{
 const kind=['I033','I089','I090'];
 const baskets=[[[1,1],[3,2],[5,4]],[[2,1],[3,3],[5,3]],[[1,2],[4,2],[6,5]]].map(row=>c.shuffle(row));
 const pos=range(3).map(()=>c.rand(3)),sel=[-1,-1,-1];
 const total=(s,n)=>sum(s.map((j,i)=>baskets[i][j]?.[n]||0));
 const taste=total(pos,0),limit=total(pos,1);
 function draw(){
  const fresh=total(sel,0),strong=total(sel,1);
  c.render(c.note('鲜香 '+fresh+' / '+taste+'　·　浓度 '+strong+'，上限 '+limit)+
  c.grid(3,kind.map((id,i)=>`<div style="text-align:center">${picture(c,id,40)}<br>${tiny(c.name(id))}</div>`))+
   c.grid(3,range(9).map(k=>{
    const i=k%3,j=Math.floor(k/3),[x,y]=baskets[i][j];
    return c.btn('p'+k,`<span style="font-size:13px">鲜 ${x}　浓 ${y}</span>`,sel[i]===j?'on':'')
   }))+c.row(c.btn('soup','入清汤','hot',sel.includes(-1))))
 }
 c.solve=()=>pos.map((j,i)=>'p'+(3*j+i)).concat('soup');
 c.hint('从左往右，依次选第 '+pos.map(x=>x+1).join('、')+' 行的山货。');
 c.on(a=>{
  if(a==='soup'){
   if(total(sel,0)!==taste)return c.miss('鲜香要正好达到 '+taste+'，换一份山货看看。');
   if(total(sel,1)>limit)return c.miss('汤底太浓，虾的甜味要被盖住了。');
   c.win();return
  }
  const k=+a.slice(1);sel[k%3]=Math.floor(k/3);c.sound('tap');draw()
 });
 draw()
};

games[27]=c=>{
 const soup=c.shuffle(['D37','D38']),winner=soup.indexOf('D37');
 const flavors=soup.flatMap(id=>c.shuffle(id==='D37'?[1,1,0]:[0,0,1]).map(right=>{
  const lo=c.rand(4)+3,hi=lo+c.rand(3)+1;
  return c.shuffle([{name:'虾甜',score:right?hi:lo},{name:'汤底',score:right?lo:hi}])
 }));
 const bigger=i=>flavors[i][0].score>flavors[i][1].score?0:1;
 let k=0,count=[0,0];
 function draw(){
  const pots=c.grid(2,soup.map((id,i)=>{
   const head=`<div style="text-align:center">${picture(c,id,68)}<br>第${'一二'[i]}锅　${tiny('虾甜 '+count[i]+' 次')}</div>`;
   return k===6?c.btn('p'+i,head,'tile'):`<div style="padding:4px 0;border-radius:8px;border:1px solid ${Math.floor(k/3)===i?'#ddb46d':'#ffffff22'}">${head}</div>`
  }));
  const card=k===6?c.note('比的是龙虾，选虾甜胜出的次数更多的一锅。'):
   c.note('第'+'一二'[Math.floor(k/3)]+'锅　·　第 '+(k%3+1)+' 口，点较长的一条')+
    c.grid(1,flavors[k].map(({name,score},i)=>c.btn('f'+i,
     `<span style="display:grid;width:100%;align-items:center;grid-template-columns:3em 1fr;gap:8px"><span>${name}</span>${strip(score*10,name==='虾甜'?'#ed9680':'#f8d483')}</span>`)));
  c.render(cap(pots+card))
 }
 c.solve=()=>range(6).map(i=>'f'+bigger(i)).concat('p'+winner);
 c.hint(()=>k<6?'这一口的'+flavors[k][bigger(k)].name+'更强。':'第'+'一二'[winner]+'锅有两次是虾甜占上风。');
 c.on(a=>{
  if(k===6){
   if(a==='p'+winner)c.win();else c.miss('这是汤底占了上风的一锅。');
   return
  }
  if(a!=='f'+bigger(k))return c.miss('留意条形长度，选味道更强的。');
  if(flavors[k][bigger(k)].name==='虾甜')count[Math.floor(k/3)]++;
  k++;draw();c.sound('good')
 });
 draw()
};

games[28]=c=>{
 const mirror=c.rand(2)?1:-1;
 const paths=[
  [[1,-1,-1,1,1],[1,1,0,-1,-1]],
  [[-1,1,1,-1,-1],[0,1,0,-1,1]],
  [[-1,1,-1,-1,1],[-1,1,1,-1,0]],
  [[1,1,-1,-1,1],[-1,0,-1,1,1]]
 ];
 const [wind,course]=paths[c.rand(paths.length)].map(p=>p.map(x=>x*mirror));
 const shore=course.map((x,i)=>i===1?'I094':i===4?'I095':'');
 const targets=[];let tx=2;
 course.forEach((x,i)=>{tx+=x+wind[i];targets.push(tx)});
 let x=2,row=0;
 const names=['左划','直行','右划'],arrow=d=>d<0?'←':'→';
 function draw(){
  const next=[row+1,row].map(y=>y>=wind.length?'<div class="hb-current"></div>':c.grid(5,range(5).map(i=>{
   const open=i===targets[y];
   const label=open?(shore[y]?picture(c,shore[y],40):tiny('水道')):'<i></i>';
   return `<div class="hb-current ${open?'hb-channel':'hb-rock'}" style="opacity:${y===row?1:.67}">${label}</div>`
  }))).join('');
  const water=c.grid(5,range(5).map(i=>i===x?'<div class="hb-raft"><i>小筏</i></div>':'<div class="hb-wave"></div>'));
  c.render(cap(c.note('第 '+(row+1)+' 段　·　水流 '+arrow(wind[row])+' 一格　·　食材 '+(row>=2?1:0)+' / 2')+
   `<div class="hb-river">${next}${water}<svg aria-hidden="true"><path/><path/></svg></div>`+
   c.grid(3,names.map((s,i)=>c.btn(String(i),s)))+c.note('从小筏向前划，留意水流把筏子推向哪边。')))
 }
 handle(c,'.hb-raft',({el})=>{
  const river=el.closest('.hb-river'),box=river.getBoundingClientRect(),raft=el.getBoundingClientRect();
  const lanes=[...river.querySelectorAll('.hb-current')].slice(-5);
  const gap=lanes[1].getBoundingClientRect().left-lanes[0].getBoundingClientRect().left;
  const ox=raft.left-box.left+raft.width/2,oy=raft.top-box.top+raft.height/2;
  const lane=lanes[x].getBoundingClientRect(),height=oy-(lane.top-box.top+lane.height/2);
  const paths=river.querySelectorAll('path'),buttons=c.root.querySelectorAll('[data-act]');
  let stroke;
  return {
   move({dx,dy}){
    const d=limit(Math.round(dx/(gap*.65)),-1,1),dest=x+d+wind[row];
    stroke=dy<=-14?d+1:null;
    const tx=limit(dx,-gap,gap),ty=limit(dy,-height,0);
    el.firstChild.style.transform=`translate(${tx}px,${ty}px) rotate(${tx*.35}deg)`;
    paths[0].setAttribute('d',`M${ox} ${oy}L${ox+tx} ${oy+ty}`);
    paths[1].setAttribute('d',stroke===null?'':`M${ox+tx} ${oy+ty}L${ox+(dest-x)*gap} ${oy-height}`);
    buttons.forEach((b,i)=>b.classList.toggle('hb-slot',i===stroke));
    lanes.forEach((cell,i)=>cell.classList.toggle('hb-land',stroke!==null&&i===dest))
   },
   clear(){
    el.firstChild.style.transform='';
    paths.forEach(p=>p.removeAttribute('d'));
    buttons.forEach(b=>b.classList.remove('hb-slot'));
    lanes.forEach(cell=>cell.classList.remove('hb-land'))
   },
   commit(){if(stroke!==null)c.act(stroke)}
  }
 });
 c.solve=()=>course.map(d=>String(d+1));
 c.hint(()=>names[course[row]+1]+'，水流会再把筏子推向'+(wind[row]>0?'右':'左')+'边一格。');
 c.on(a=>{
  const dest=x+Number(a)-1+wind[row];
  if(dest!==targets[row])return c.miss(dest<0||dest>4?'要碰岸了，算上水流再划。':'前面有河石，留意水流的方向。');
  x=dest;c.sound(shore[row]?'collect':'pour');
  if(shore[row])c.pulse(shore[row],'捞起'+c.name(shore[row]));
  if(++row===course.length)c.win();else draw()
 });
 draw()
};

games[29]=c=>{
 const forms=[[[0,0],[0,1],[0,2],[1,2]],[[0,0],[1,0],[0,1],[1,1]],[[1,0],[1,1],[1,2],[0,2]]];
 const names=['腿肉','牛腱','厚肉'],colors=['#d99276','#e2b583','#b7624a'];
 const cuts=['I096','I097','P40'];
 const turns=[1+c.rand(3),0,1+c.rand(3)],board=range(12).map(()=>-1);
 let pick=0;
 function shape(k){
  let cells=forms[k];
  for(let i=0;i<turns[k];i++)cells=cells.map(([x,y])=>[-y,x]);
  const left=Math.min(...cells.map(v=>v[0])),top=Math.min(...cells.map(v=>v[1]));
  return cells.map(([x,y])=>[x-left,y-top]).sort(([a,b],[x,y])=>(b-y)*4+a-x)
 }
 function placement(k,i){
  const s=shape(k);
  return s.map(([x,y])=>[x+i%4-s[0][0],y+Math.floor(i/4)])
 }
 const inside=([x,y])=>x>=0&&x<4&&y<3;
 const fits=cells=>cells.every(p=>inside(p)&&board[p[1]*4+p[0]]===-1);
 const blocked=()=>c.miss('放不下这块，试试旋转或换个落点。');
 function thumbnail(k){
  return `<svg aria-hidden="true" viewBox="0 0 33 33" width="38" height="38" style="display:block">${shape(k).map(([x,y])=>`<rect x="${x*11}" y="${y*11}" width="10" height="10" rx="2" fill="${colors[k]}"/>`).join('')}<circle cx="${shape(k)[0][0]*11+5}" cy="5" r="2.5" fill="#fff9d4"/></svg>`
 }
 function draw(){
  c.render(cap(c.grid(3,names.map((name,k)=>c.btn('p'+k,`<span class="hb-cut">${picture(c,cuts[k],34)}${thumbnail(k)}</span>`+tiny(name),board.includes(k)?'tile done':pick===k?'tile on':'tile',board.includes(k))))+
  c.row(c.btn('rot','旋转九十度','hot',pick===1),tiny('拖肉入盘，白点对准落格'))+
   c.grid(4,board.map((v,i)=>c.btn('b'+i,v<0?'·':`<span class="hb-steak" style="--piece:${colors[v]};--cut:url('${c.url(cuts[v])}')">${names[v]}</span>`,v<0?'':'done'))),345))
 }
 transfer(c,'[data-act^="p"]','[data-act^="b"]',key=>{
  const piece=+key.slice(1),slots=[...c.root.querySelectorAll('[data-act^="b"]')];
  const cells=k=>placement(piece,+k.slice(1));
  const clear=()=>slots.forEach(b=>b.classList.remove('hb-fit','hb-block'));
  return {
   valid:k=>fits(cells(k)),
   preview(k){
    clear();if(!k)return;
    const area=cells(k),state=fits(area)?'hb-fit':'hb-block';
    for(const [x,y] of area.filter(inside))slots[y*4+x].classList.add(state)
   },
   clear,
   place(k){
    if(pick!==piece)c.act(key);
    // A tap on placed beef removes it. Dropping onto it should never do so.
    if(board[+k.slice(1)]!==-1)return blocked();
    c.act(k)
   }
  }
 });
 c.solve=()=>[0,1,2].flatMap((i)=>['p'+i,...Array((4-turns[i])%4).fill('rot'),'b'+[0,1,3][i]]);
 c.hint('牛腱占上方中央四格。另两块的长边沿左右盘沿摆，短边在盘底相向。');
 c.on(a=>{
  const i=+a.slice(1);
  if(a==='rot')turns[pick]=(turns[pick]+1)%4;
  else if(a[0]==='p')pick=i;
  else if(board[i]!==-1){
   pick=board[i];board.forEach((v,k)=>{if(v===pick)board[k]=-1});c.miss('取回后可以重新旋转。',1)
  }else{
   const cells=placement(pick,i);
   if(!fits(cells))return blocked();
   cells.forEach(([x,y])=>board[y*4+x]=pick);c.sound('collect');
   c.pulse(cuts[pick],names[pick]+'入盘');
   pick=range(3).find(k=>!board.includes(k));
   if(pick===undefined){draw();c.win();return}
  }
  draw()
 });
 draw()
};


games[30]=c=>{
 const cols=c.rand(2)?1:2;
 const picks=[...c.shuffle(range(4)).slice(0,3-cols),...c.shuffle(range(4)).slice(0,cols).map(i=>4+i)];
 const inLine=(k,act)=>act>=4?k%4===act-4:Math.floor(k/4)===act;
 const scales=new Set(range(16).filter(k=>picks.some(a=>inLine(k,a))));
 let strokes=0;
 function draw(){
  const grid=range(25).map(k=>{
   const y=Math.floor(k/5),x=k%5;
   if(y===4&&x===4)return '<span></span>';
   if(y===4||x===4){
    const a=y===4?x+4:y;
    return c.btn(a,y===4?'↑':'←','',![...scales].some(k=>inLine(k,a)))
   }
   const live=scales.has(4*y+x);
   return `<div class="hb-scale" data-scale="${4*y+x}">${live?'<b></b>':''}</div>`
  });
  c.render(cap(c.note('余 '+scales.size+' 片银鳞　·　已扫 '+strokes+' 次')+
   `<div class="hb-fish" style="--fish:url('${c.url('I098')}')">${c.grid(5,grid)}<i class="hb-scraper"></i></div>`+c.note('横刮一行，竖刮一列'),348))
 }
 handle(c,'.hb-scale',({el})=>{
  const origin=+el.dataset.scale,fish=el.closest('.hb-fish'),tool=fish.lastElementChild,area=fish.getBoundingClientRect();
  const cells=[...fish.querySelectorAll('.hb-scale')];
  let act=-1;
  return {
   move({dx,dy,x,y}){
    const vertical=Math.abs(dy)>Math.abs(dx),d=vertical?dy:dx;
    const line=vertical?origin%4+4:Math.floor(origin/4);
    const valid=[...scales].some(k=>inLine(k,line));
    act=valid&&Math.abs(d)>=22?line:-1;
    tool.style.transform=`translate(${limit(x-area.left,0,area.width*.8)}px,${limit(y-area.top,0,area.height*.8)}px) rotate(${vertical?90:0}deg)`;
    tool.style.opacity=1;
    cells.forEach((cell,k)=>{
     const onLine=valid&&inLine(k,line);
     cell.classList.toggle('hb-slot',onLine);
     if(!cell.firstChild)return;
     const offset=(k-origin)/(vertical?4:1),travel=Math.abs(d)/(vertical?49:area.width/5);
     const lift=onLine?limit((travel-Math.max(0,Math.sign(d)*offset)*.65)*.85,0,1):0;
     cell.firstChild.style.transform=`translateY(${-lift*6}px) rotate(${Math.sign(d)*lift*23}deg) scale(${1-lift*.32})`;
     cell.firstChild.style.opacity=1-lift*.7
    })
   },
   clear(){
    tool.removeAttribute('style');
    for(const cell of cells){cell.classList.remove('hb-slot');cell.firstChild?.removeAttribute('style')}
   },
   commit(){if(act>=0)c.act(act)}
  }
 });
 c.solve=()=>picks.map(String);
 c.hint(()=>{const p=picks.find(a=>[...scales].some(k=>inLine(k,a)));return p<4?'从右侧扫第 '+(p+1)+' 行。':'从下方扫第 '+(p-3)+' 列。'});
 c.on(a=>{
  const before=scales.size;
  for(const k of scales)if(inLine(k,+a))scales.delete(k);
  c.pulse('I098','刮下 '+(before-scales.size)+' 片银鳞');
  strokes++;if(strokes>3)c.miss('多扫了一次。先找银鳞最多的整行或整列。',3);
  c.sound('flip');draw();if(!scales.size)c.win()
 });
 draw()
};

games[31]=c=>{
 const tiles=range(8),moves=[],solved=()=>tiles.every((v,i)=>v===i);
 const swap=(a,b)=>{[tiles[a],tiles[b]]=[tiles[b],tiles[a]]};
 // 每次洗牌都让距离和增加 2，倒放即可保证有五步解。
 const dist=(piece,k)=>Math.abs(piece%4-k%4)+Math.abs(Math.floor(piece/4)-Math.floor(k/4));
 for(let i=0;i<5;i++){
  const candidates=[];
  for(const a of range(8))for(const b of range(8))if(a<b&&adjacent(a,b,4)&&
   dist(tiles[a],a)+dist(tiles[b],b)+2===dist(tiles[a],b)+dist(tiles[b],a))candidates.push([a,b]);
  if(!candidates.length)break;
  const pair=candidates[c.rand(candidates.length)];swap(...pair);moves.unshift(pair)
 }
 const optimal=moves.length;
 let chosen=-1,steps=0;
 function draw(){
  const tray=tiles.map((v,k)=>{
   const img=`<span style="display:block;position:relative;width:100%;height:100%;background-image:url('${c.url('D42')}');background-size:400% 200%;background-position:${v%4*100/3}% ${Math.floor(v/4)*100}%">
   <b style="position:absolute;right:2px;bottom:2px;padding:1px 6px;border-radius:4px;background:#180f0bc9;color:${v===k?'#aef5d2':'#ffd797'};font-size:13px">${v+1}</b></span>`;
   return `<button data-act="${k}" type="button" style="padding:0;display:block;min-width:0;aspect-ratio:1/1.5;width:100%;height:auto;border:2px solid ${k===chosen?'#ffcf57':k===v?'#5ab589':'#ac794b77'};border-radius:6px;background:${k===chosen?'#98662e':'#151b1e'}">${img}</button>`
  }).join('');
  c.render(c.note('拖动相邻两片　·　上排 1 至 4，下排 5 至 8')+
   cap(`<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px">${tray}</div>`,284)+
   c.note('已交换 '+steps+' 次　·　'+optimal+' 次内拼好可得满分'))
 }
 transfer(c,'[data-act]','[data-act]',key=>({
  valid:k=>adjacent(+key,+k,4),
  place(k){
   if(chosen!==+key){
    if(chosen>=0)c.act(chosen);
    c.act(key)
   }
   c.act(k)
  }
 }));
 c.solve=()=>moves.flat().map(String);
 c.hint(()=>{const [a,b]=moves[0];return '交换标着 '+(tiles[a]+1)+' 和 '+(tiles[b]+1)+' 的两片，绿色框表示位置正确。'});
 c.on(a=>{
  const k=+a;
  if(k===chosen){chosen=-1;draw();return}
  if(chosen<0){chosen=k;draw();return}
  if(!adjacent(k,chosen,4)){chosen=k;draw();return c.miss('只能横竖交换相邻的两片。',2)}
  if(moves[0]?.includes(chosen)&&moves[0]?.includes(k))moves.shift();else moves.unshift([chosen,k]);
  swap(chosen,k);chosen=-1;steps++;c.sound('tap');c.pulse('D42','已归位 '+tiles.filter((v,i)=>v===i).length+' / 8 片');
  if(steps>optimal)c.miss('超过最佳步数，尽量让两片同时归位。',2);
  draw();if(solved())c.win()
 });
 draw()
};

games[32]=c=>{
 const fire=[['小火',1,2],['中火',3,2],['旺火',5,1]];
 const path=c.shuffle(c.rand(2)?[2,1,0,1]:[2,1,2,0]);
 const target=idx=>sum(path.map(i=>fire[i][idx]));
 const gold=target(1),fresh=target(2);
 let skin=0,meat=0,last=1;
 function paint(pan,nextSkin,nextMeat,heat){
  const color=limit(nextSkin/gold,0,1);
  pan.style.setProperty('--toast',color);
  pan.style.setProperty('--heat',heat);
  pan.classList.toggle('hb-hot',nextSkin>gold||nextMeat>fresh);
  pan.classList.toggle('hb-ready',nextSkin===gold&&nextMeat===fresh)
 }
 function meter(label,x,goal,color){
  return `<div class="hb-temp" style="display:grid;grid-template-columns:3em 1fr 4em;align-items:center;gap:8px;padding:5px 0"><span style="font-size:14px">${label}</span>${strip(x*100/goal,color)}${tiny(x+' / '+goal)}</div>`
 }
 function draw(){
  c.render(cap(`<div class="hb-wok">
   <span>${picture(c,'I107',38)}${tiny('春卷皮')}</span>
   <div class="hb-pan"><b></b><b></b><b></b>${range(7).map(i=>`<i style="--n:${i}"></i>`).join('')}</div>
   <span>${picture(c,'I100',38)}${tiny('真鲷肉')}</span></div>`+
   meter('皮色',skin,gold,'linear-gradient(90deg,#ffe6a8,#ed9638)')+
   meter('馅温',meat,fresh,'linear-gradient(90deg,#e5cca1,#ef8c70)')+
   `<div class="hb-stove"><div class="hb-valve"><i style="left:${(last+.5)*100/3}%"></i></div>`+
   c.grid(3,fire.map(([name,x,y],i)=>c.btn(i,name+tiny('皮 +'+x+'　馅 +'+y),'tile')))+
   '</div>'+c.note('滑动调火，松手加热一轮')+c.row(c.btn('lift','起锅','hot'),c.btn('retry','重新调火'))))
  paint(c.root.querySelector('.hb-pan'),skin,meat,last)
 }
 handle(c,'.hb-stove',({el})=>{
  const pan=c.root.querySelector('.hb-pan'),knob=el.querySelector('.hb-valve i');
  const buttons=el.querySelectorAll('button'),bars=c.root.querySelectorAll('.hb-temp');
  let level=last;
  function preview(a,b,heat,pos){
   paint(pan,a,b,heat);
   knob.style.left=pos*100+'%';
   bars.forEach((bar,i)=>{
    const value=i?b:a,goal=i?fresh:gold;
    bar.children[1].firstElementChild.style.width=Math.min(100,value*100/goal)+'%';
    bar.lastElementChild.textContent=value+' / '+goal;
    bar.lastElementChild.style.color=value>goal?'#fb967a':value===goal?'#9be8ac':'#efcd8b'
   })
  }
  return {
   move({u}){
    level=limit(Math.floor(u*3),0,2);
    const [,dx,dy]=fire[level];
    preview(skin+dx,meat+dy,level,limit(u,1/6,5/6));
    buttons.forEach((b,i)=>b.classList.toggle('hb-slot',i===level))
   },
   clear(){
    preview(skin,meat,last,(last+.5)/3);
    buttons.forEach(b=>b.classList.remove('hb-slot'))
   },
   commit(){c.act(level)}
  }
 });
 c.solve=()=>path.map(String).concat('lift');
 c.hint('每轮的火候都影响外皮和内馅。重新调火后试试 '+path.map(i=>fire[i][0]).join('、')+'。');
 c.on(a=>{
  if(a==='lift'){
   if(skin===gold&&meat===fresh)c.win();else c.miss('皮色和馅温都得恰好达到目标。');
   return
  }
  if(a!=='retry'){
   last=+a;skin+=fire[last][1];meat+=fire[last][2];c.sound('sizzle')
  }
  if(a==='retry'||skin>gold||meat>fresh||(skin===gold)!==(meat===fresh)){
   c.miss(a==='retry'?'换一份重新试火。':'皮和馅错过了同一刻，换一份再试。',a==='retry'?2:5);
   skin=0;meat=0;last=1
  }else c.pulse(skin===gold?'D48':'P48',fire[last][0]+' · '+(skin===gold?'可以起锅':'春卷上色'));
  draw()
 });
 draw()
};

games[33]=c=>{
 const patterns=[[[0,2],[1,3],[3,4],[2,3],[0,1]],[[1,4],[1,2],[0,1],[1,3],[3,4]],[[2,4],[1,2],[0,2],[0,1],[1,4]]];
 const original=patterns[c.rand(patterns.length)],echo=original.map(row=>row.map(x=>4-x));
 let y=0,marks=[];
 function seal(rows,n,interactive){
  const dots=rows.flatMap((row,i)=>row.map(x=>`<circle cx="${x*12+8}" cy="${i*10+7}" r="3.4" fill="${i===y?'#fff7da':'#e9b765'}"/>`)).join('');
  return `<div style="display:grid;justify-items:center;gap:4px"><svg viewBox="0 0 64 54" width="86" height="76" aria-hidden="true">
  <rect width="62" x="1" y="1" height="52" rx="8" fill="#761e16" stroke="#d89767" stroke-width="1.5" />
  <rect x="2" y="${2+y*10}" width="60" height="10" fill="${interactive?'#ffffff22':'#fff3c735'}"/>
  ${dots}</svg>${tiny(n)}</div>`
 }
 function draw(){
  const trace=range(5).map((_,j)=>j<y?echo[j]:j===y?marks:[]);
  c.render(cap(c.row(seal(original,'小当家',false),tiny('镜像'),seal(trace,'雷恩',true))+
   c.note('第 '+(y+1)+' 行　·　上方是原纹，点下方镜像位置')+
   c.grid(5,range(5).map(i=>`<div style="font-size:22px;color:${original[y].includes(i)?'#ffda8b':'#74533a'};text-align:center;padding:6px">${original[y].includes(i)?'◆':'◇'}</div>`))+
   c.grid(5,range(5).map(i=>c.btn(i,marks.includes(i)?'◆':String(i+1),marks.includes(i)?'done':'',marks.includes(i)))),344))
 }
 c.solve=()=>echo.flat().map(String);
 c.hint(()=>'左右翻过来，点第 '+echo[y].filter(x=>!marks.includes(x)).map(x=>x+1).join('、')+' 格。');
 c.on(a=>{
  if(!echo[y].includes(+a))return c.miss('两边左右相反，第一格对应第五格。');
  if(marks.includes(+a))return;
  marks.push(+a);c.sound('collect');
  if(marks.length===2){marks=[];if(++y===5){c.win();return}}
  draw()
 });
 draw()
};

games[34]=c=>{
 const knots=range(4).map(i=>4*(i+1)+(c.rand(2)?1:-1)),plan=knots.map((pos,i)=>String(i)+(pos%4===1?'-':'+'));
 const len=i=>(knots[i]??20)-(knots[i-1]??0);
 let count=0;
 function draw(){
  const meat=range(5).map(i=>`<span style="display:flex;justify-content:center;align-items:center;width:${5*len(i)}%;box-shadow:inset 0 4px 7px #f7cb964d,inset 0 -6px 9px #34120b70;background:linear-gradient(#8e3925,#d88257,#a04433);border:1px solid #673326;border-radius:40%;height:46px;color:white;font-weight:bold;text-shadow:0 1px 2px #211">${len(i)}</span>`).join('');
  const ties=knots.map((k,i)=>`<span class="hb-knot" data-knot="${i}" style="left:${k*5}%;width:min(42px,${Math.min(len(i),len(i+1))*5}%)"><b>${'甲乙丙丁'[i]}</b></span>`).join('');
  const adjust=range(4).map(i=>c.row(c.btn(i+'-','←','',len(i)===1),tiny('甲乙丙丁'[i]),c.btn(i+'+','→','',len(i+1)===1)));
  c.render(cap(c.note('总长二十　·　每节四格　·　移动 '+count+' 次')+
   `<div class="hb-links">${meat}${ties}</div>`+
   c.grid(2,adjust.map(x=>'<div>'+x+'</div>'))+c.note('左右拖绳结，一次移一格。四步可满分。')))
 }
 handle(c,'.hb-knot',({el})=>{
  const i=+el.dataset.knot,tray=el.parentElement,unit=tray.getBoundingClientRect().width/20;
  const left=tray.children[i],right=tray.children[i+1];
  let n=0;
  function slide(delta){
   n=Math.round(delta);
   el.style.left=(knots[i]+delta)*5+'%';
   el.classList.toggle('hb-tight',!!n);
   left.style.width=(len(i)+delta)*5+'%';left.textContent=len(i)+n;
   right.style.width=(len(i+1)-delta)*5+'%';right.textContent=len(i+1)-n
  }
  return {
   move({dx}){slide(limit(dx/unit,len(i)===1?0:-1,len(i+1)===1?0:1))},
   clear(){const step=n;slide(0);n=step},
   commit(){if(n)c.act(i+(n>0?'+':'-'))}
  }
 });
 c.solve=()=>plan;
 c.hint(()=>{const i=knots.findIndex((k,j)=>k!==4*(j+1));return '把「'+'甲乙丙丁'[i]+'」向'+(knots[i]>4*(i+1)?'左':'右')+'移，先让左边一节长度等于四。'});
 c.on(a=>{
  const i=+a[0],d=a[1]==='-'?-1:1;
  if(len(i)+d<1||len(i+1)-d<1)return;
  knots[i]+=d;count++;c.sound('tap');draw();c.pulse('P49','甲乙丙丁'[i]+'结'+(d>0?'右':'左')+'移一格');
  if(count>4)c.miss('多调了一次，记得从一边逐节量。',2);
  if(knots.every((v,j)=>v===4*(j+1)))c.win()
 });
 draw()
};

games[35]=c=>{
 const waves=range(3).map(i=>c.shuffle(range(12)).slice(0,3+i));
 const spent=new Set();
 let wave=0;
 function draw(){
  const current=waves[wave];
  const foam=range(12).map(k=>{
   const pop=current.includes(k),gone=spent.has(k);
   const orb=pop?'radial-gradient(circle at 33% 40%,#fdf7d5 0 21%,transparent 24%),radial-gradient(circle at 65% 35%,#fff6e3 0 26%,transparent 29%),radial-gradient(circle at 55% 67%,#f2e9ce 0 32%,transparent 36%)':'radial-gradient(circle at 36% 30%,#ffeca4,#ffc42a 23%,#ca7209 75%,#89440d)';
   return `<button data-act="${k}" aria-label="${gone?'已撇净':pop?'乳白浮沫':'金色油珠'}" style="padding:0;min-width:0;background:none;display:grid;place-items:center;min-height:42px;border:0" ${gone?'disabled':''}>
   <span style="display:block;background:${gone?'transparent':orb};width:${pop?39:26}px;aspect-ratio:1;border-radius:50%;transform:rotate(${(k+wave)*57}deg);box-shadow:${gone?'none':'0 2px 6px #67390740'}"></span></button>`
  }).join('');
  c.render(cap(c.note('第 '+(wave+1)+' 遍　·　还剩 '+(current.length-spent.size)+' 处浮沫')+
   `<div class="hb-broth">${foam}<i class="hb-skimmer"></i></div>`+
   c.note('沿汤面连续撇沫，避开金色油珠')+
   c.row(c.btn('skim',wave===2?'澄清出锅':'收一遍汤','hot'))))
 }
 handle(c,'.hb-broth',({el,x,y})=>{
  const pot=el.getBoundingClientRect(),tool=el.lastElementChild,hits=new Set();
  const dots=[...el.querySelectorAll('button:enabled')].map(b=>{
   const r=b.getBoundingClientRect(),white=waves[wave].includes(+b.dataset.act);
   return {b,x:r.left+r.width/2,y:r.top+r.height/2,r:white?20:9,white}
  });
  // Hit-test each line segment, even on a fast sweep with few pointer events.
  let prev={x,y};
  return {
   move(p){
    const dx=p.x-prev.x,dy=p.y-prev.y;
    for(const dot of dots){
     if(hits.has(dot.b))continue;
     const u=dot.x-prev.x,v=dot.y-prev.y,t=limit((u*dx+v*dy)/(dx*dx+dy*dy||1),0,1);
     if(Math.hypot(u-dx*t,v-dy*t)>dot.r)continue;
     hits.add(dot.b);dot.b.classList.add(dot.white?'hb-skimmed':'hb-oil')
    }
    prev=p;
    tool.style.transform=`translate(${p.x-pot.left}px,${p.y-pot.top}px) rotate(${limit(dx*.5,-15,15)}deg)`;
    tool.style.opacity=1
   },
   clear(){
    tool.removeAttribute('style');
    for(const b of hits)b.classList.remove('hb-skimmed','hb-oil')
   },
   commit(){
    const before=spent.size;
    for(const b of hits)c.act(b.dataset.act);
    if(spent.size>before)c.pulse('P50','撇净 '+(spent.size-before)+' 处浮沫')
   }
  }
 });
 c.solve=()=>waves.flatMap(xs=>[...xs.map(String),'skim']);
 c.hint(()=>{const i=waves[wave].find(k=>!spent.has(k));return i===undefined?'这一遍已经清了，点下面的按钮。':'点第 '+(1+Math.floor(i/4))+' 行第 '+(1+i%4)+' 列的乳白浮沫。'});
 c.on(a=>{
  if(a==='skim'){
   if(spent.size<waves[wave].length)return c.miss('还有白沫，汤会浑。');
   if(++wave===3){c.win();return}
   spent.clear();c.sound('sizzle')
  }else if(waves[wave].includes(+a)){
   spent.add(+a);c.sound('pour')
  }else return c.miss('那是金黄的油珠，留住它。');
  draw()
 });
 draw()
};

})();
