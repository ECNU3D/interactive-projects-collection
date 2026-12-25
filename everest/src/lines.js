import {talks} from './talk.js'
// Everything people say apart from the two-way conversations. Invented people,
// invented words. A line has a fixed id, which is also the name of its recording.
export const greet={
 mingma:['有事就问我，没事就多喝水。','今天早点睡，明天看天气再说。'],
 pasang:['又来找我了？牦牛都没你走得勤快。','等我把这根绳子理完，陪你下一盘棋。'],
 yangjin:['冰壁上的绳子我检查过了，随时可以去练。','手别插在口袋里，摔倒的时候来不及撑。'],
 nima:['锅里一直有热水，自己来倒。','饿了就去餐厅帐篷坐着，我马上端过来。'],
 doctor:['今天感觉怎么样，头还疼吗？','晚上睡觉把头垫高一点，会舒服很多。'],
 hans:['坐一会儿吧，山又不会走。','我在数今天有几架直升机，已经第六架了。']
}
export const table={
 mingma:['吃慢一点，吃完坐十分钟再走。','昨晚冰瀑响了三次，明天过横梯的时候都快一点。','我爸爸以前也做这个。他说过，能吃能睡的人才能上去。','登顶那天早上，你可能什么都吃不下，所以现在多吃一点。'],
 pasang:['谁把我的辣椒酱拿走了？','上次有个客人一顿吃了四碗，后来他第一个登顶。','我手机充了一晚上电，早上起来还是百分之三。','吃完饭谁跟我去跳舞？输了的人洗碗。'],
 yangjin:['下午我还在冰壁那边，想练的人直接过来。','上了七千米，吃一口饭要喘三口气，你先在这里练练。','我今天看见有人穿着拖鞋走冰面，差点把我吓死。','别光吃米饭，菜也吃一点。'],
 nima:['今天的菜是昨天刚从山下背上来的。','够不够？不够锅里还有。','辣椒酱在你右手边，这个高度没有辣椒，什么都没味道。','碗别放在风口，两分钟就凉了。'],
 doctor:['水杯都空了，大家把水加满。','咳嗽的人别坐在门口，冷风进来会更严重。','吃完饭到我那里测一下血氧。','没胃口也要吃，少吃一点，多吃几次。'],
 hans:['这里的饭比我家里的好吃，不过别告诉我太太。','我第一次来的时候，这里只有六顶帐篷。','我这个年纪，走得慢，吃得也慢。','天气好的时候别急着高兴，先看看三天以后。']
}
export const calls={
 drop:{mingma:'上面掉冰了，快让开！',pasang:'头顶，头顶！快跑！',yangjin:'冰掉下来了，往旁边躲！',nima:'小心上面，快躲开！'},
 crevasse:{mingma:'别动，抓住冰镐，我把绳子收紧。',pasang:'抓住了！别往下看，我拉你。',yangjin:'别乱蹬，把镐打进去，慢慢站起来。',nima:'抓紧绳子，我们拉着你。'},
 lost:{mingma:'你走偏了，回到红旗这边来。',pasang:'喂，路在这边，那边没人走过。',yangjin:'离红旗太远了，那边可能有暗裂缝。',nima:'回来一点，我看不到你了。'},
 gust:{mingma:'风来了，蹲低，等它过去。',pasang:'站稳！别跟风较劲。',yangjin:'重心放低，抓住绳子。',nima:'先别走，等风小一点。'},
 tired:{mingma:'休息一下，喘匀了再走。',pasang:'歇一会儿吧，我也喘不上来了。',yangjin:'脚踩实，走一步停一下。',nima:'停下来喝口热水再走。'},
 more:{mingma:'再走两分钟就到了。',pasang:'快了快了，再有两分钟。',yangjin:'前面转过去就到了，再坚持一下。',nima:'马上就到，到了我给你烧热水。'},
 summit:{mingma:'到了，这里就是最高的地方。拍完照就下山。',pasang:'我们上来了！快，把旗子拿出来！',yangjin:'到顶了，祝贺你。只能待十五分钟。',nima:'到了到了！我妈在家里肯定也在看这座山。'}
}
export const welcome={nima:'一路辛苦了，先喝杯热果汁，坐下歇一会儿。',mingma:'欢迎来到大本营。今天什么都别干，喝水，慢慢走。'}
// All recordings: id, speaker, text.
export function script(){
 const out=[],add=(id,who,text)=>out.push({id,who,text})
 for(const [who,list] of Object.entries(talks))list.forEach((t,n)=>{add([who,n,'s'].join('-'),who,t.say);t.opts.forEach((o,k)=>add([who,n,k].join('-'),who,o[1]))})
 for(const [name,set] of [['greet',greet],['table',table]])for(const [who,list] of Object.entries(set))list.forEach((t,n)=>add([name,who,n].join('-'),who,t))
 for(const [id,set] of Object.entries(calls))for(const [who,t] of Object.entries(set))add(['call',id,who].join('-'),who,t)
 for(const [who,t] of Object.entries(welcome))add('welcome-'+who,who,t)
 return out
}
