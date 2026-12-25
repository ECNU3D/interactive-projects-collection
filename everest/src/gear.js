// Prices are US dollars, rounded from published 2025-26 expedition figures
// (see research/v10.md). Effects are game rules, not advice.
export const BUDGET=65000
export const fees={
 S:[['登山许可证',15000,'尼泊尔 2025 年 9 月起的春季标准'],['冰川医生',600,'昆布冰瀑的梯子和路绳由他们架设维护'],['固定路绳分摊',200,'洛子壁到顶峰'],['大本营营地服务',6500,'厨房、帐篷、牦牛运输，多支队伍分摊'],['机票与进山徒步',1800,'加德满都、卢卡拉、徒步 8 天']],
 N:[['登山许可与联络服务',17000,'西藏一侧 4 人以上团队的人均价格'],['大本营营地服务',6800,'越野车、牦牛和前进营地厨房'],['机票与进藏交通',2000,'拉萨、定日、绒布寺']]
}
// Worn equipment. One choice per row. warm: insulation, kg: own load, move: pace.
export const worn={
 suit:{name:'羽绒服',options:[
  {name:'旧款连体羽绒服',tip:'租用，羽绒已经板结',price:350,kg:2.9,warm:.74,art:0},
  {name:'连体羽绒服',tip:'高海拔常规款',price:1200,kg:2.4,warm:1,art:1},
  {name:'8000 米级连体羽绒服',tip:'更暖，也更轻',price:2100,kg:1.9,warm:1.22,art:2}]},
 boots:{name:'高山靴',options:[
  {name:'双层塑料靴',tip:'租用，偏重，脚趾容易冷',price:220,kg:3.1,warm:.86,move:.965,art:3},
  {name:'三层高山靴',tip:'自带雪套',price:1200,kg:2.3,warm:1,move:1,art:4}]},
 bag:{name:'睡袋',options:[
  {name:'零下 20 度睡袋',tip:'高营夜里会冻醒',price:280,kg:1.5,rest:.78,art:5},
  {name:'零下 40 度睡袋',tip:'每晚多恢复体力',price:1000,kg:2,rest:1,art:6}]},
 tools:{name:'技术装备',options:[
  {name:'常规技术装备',tip:'冰爪、冰镐、上升器、安全带、头盔',price:650,kg:3.8,climb:1,art:7},
  {name:'轻量技术装备',tip:'钛合金冰爪，攀冰更省力',price:1650,kg:2.6,climb:1.14,art:9}]},
 mask:{name:'供氧设备',options:[
  {name:'不带供氧设备',tip:'全程无氧，要求很高的适应水平',price:0,kg:0,flow:0,art:12,none:true},
  {name:'面罩与调节器',tip:'一套，低温下有结冰的可能',price:1100,kg:.9,flow:4,art:11},
  {name:'两套面罩与调节器',tip:'结冰时可以立刻更换',price:2200,kg:1.7,flow:4,spare:true,art:11}]}
}
// Consumables. per: how many units one click adds.
export const supplies={
 o2:{name:'氧气瓶',tip:'1200 升。每分钟 2 升可用 10 小时',price:650,kg:3.8,max:12,art:10},
 food:{name:'高山口粮',tip:'一包够一个人吃 5 天',price:90,kg:2.8,max:30,art:14},
 gas:{name:'高山气罐',tip:'大本营以上融雪、做饭全靠它',price:25,kg:.38,max:24,art:13},
 gel:{name:'能量胶',tip:'行进中恢复 26 点体力',price:8,kg:.08,max:20,art:15},
 tea:{name:'热姜茶',tip:'温度 +22，体力 +10',price:12,kg:.35,max:10,art:16},
 heat:{name:'暖贴',tip:'温度 +38',price:6,kg:.09,max:14,art:17},
 med:{name:'急救药品',tip:'治疗高原病和咳嗽，危急时救命',price:450,kg:.7,max:4,art:18},
 cell:{name:'头灯电池',tip:'一组照明 6 小时',price:15,kg:.12,max:6,art:19},
 beacon:{name:'路标灯',tip:'留在岔口，回程风雪里能认路',price:35,kg:.3,max:4,art:20},
 mitt:{name:'备用羽绒手套',tip:'手套丢失时可以换上',price:180,kg:.35,max:2,art:24}
}
export const extras={
 forecast:{name:'专业气象预报',tip:'5 天预报的误差减半',price:600,art:22},
 insurance:{name:'高山救援保险',tip:'出事时直升机费用由保险承担',price:500,art:18},
 phone:{name:'卫星电话',tip:'等天气时可以给家里打电话',price:1000,art:22},
 cards:{name:'一副扑克牌',tip:'可以在帐篷里和队友打牌',price:5,art:21}
}
// All of the following people are invented.
export const crew={
 mingma:{name:'明玛·次仁',role:'资深向导',price:9500,carry:10,face:0,tip:'带路经验丰富，全队行进更快。看云很准，天气预报的误差也更小。',perk:'天气'},
 pasang:{name:'帕桑·多吉',role:'高山协作',price:6000,carry:18,face:1,tip:'力气最大，运送物资时可以少跑一趟。',perk:'负重'},
 yangjin:{name:'达瓦·央金',role:'攀冰教练',price:8000,carry:12,face:2,tip:'换扣更容易，训练进步更快，过梯时会帮你稳绳。',perk:'技术'},
 nima:{name:'尼玛·扎西',role:'厨师兼后勤',price:5500,carry:14,face:3,tip:'口粮消耗减少，每晚恢复更多体力。',perk:'后勤'}
}
export const others={doctor:{name:'林岚',role:'营地队医',face:4},hans:{name:'汉斯',role:'隔壁队的老登山者',face:5}}
// Nepal requires one guide per two climbers above 8,000 m (February 2025 rule).
export const SHARED=2500
export const BONUS=1500,CREW_MAX=3
export const presets={
 std:{name:'推荐方案',worn:{suit:1,boots:1,bag:1,tools:0,mask:1},stock:{o2:6,food:14,gas:9,gel:8,tea:4,heat:5,med:1,cell:3,beacon:1,mitt:1},kit:{forecast:true,insurance:true,cards:true},crew:['mingma','pasang']},
 lean:{name:'省钱方案',worn:{suit:0,boots:0,bag:0,tools:0,mask:1},stock:{o2:4,food:9,gas:7,gel:10,tea:4,heat:8,med:1,cell:2,beacon:1,mitt:0},kit:{cards:true},crew:['pasang']},
 full:{name:'稳妥方案',worn:{suit:2,boots:1,bag:1,tools:1,mask:1},stock:{o2:8,food:18,gas:12,gel:10,tea:5,heat:5,med:2,cell:3,beacon:2,mitt:1},kit:{forecast:true,insurance:true,cards:true},crew:['mingma','pasang','nima']}
}
export const feeTotal=side=>fees[side].reduce((t,f)=>t+f[1],0)
export function bill(p){
 let t=feeTotal(p.side)
 for(const k in worn)t+=worn[k].options[p.worn[k]].price
 for(const k in supplies)t+=supplies[k].price*(p.stock[k]||0)
 for(const k in extras)if(p.kit[k])t+=extras[k].price
 for(const id of p.crew)t+=crew[id].price
 if(!p.crew.length)t+=SHARED
 return t
}
export const stockKg=stock=>Object.keys(supplies).reduce((t,k)=>t+supplies[k].kg*(stock[k]||0),0)
export const wornKg=w=>Object.keys(worn).reduce((t,k)=>t+worn[k].options[w[k]].kg,0)
export const money=n=>'$'+Math.round(n).toLocaleString('en-US')
