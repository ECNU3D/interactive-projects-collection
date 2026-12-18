// Save dialogue ids before TTS. The runtime uses the same scene ids.
const fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));
global.window=global;global.Arcs=[];
for(const a of 'abc')require('../season/arc-'+a+'.js');
const casting={
 mao:'小当家',shao:'绍安',li:'李提督',ling:'阿玲',du:'嘟嘟 小兰 提亚',si:'四郎',
 jie:'解师傅 武雄 查一船长 赖贺',lei:'雷恩 李严 骆可',fei:'阿飞 奇颜',
 ji:'及第师傅 初试评审长 鲍大人 伊格尔 胡盟主 张总管',old:'十全大师 朗文大师 连总督 杨大师 关长老 苏长老 罗根 九华山长老 翁声誉',
 queen:'雷花 胡夫人 向恩',young:'四郎母亲 颜丽 蕾雅',q:'阿Q 小韩 王虎',
 man:'广州饺子馆老板 饺子大赛主持人 何会长 罗缅 扬士',narrator:'旁白 董大人 龙总管 皇帝'
};
const voices=new Map(Object.entries(casting).flatMap(([k,v])=>v.split(' ').map(s=>[s,k])));
const lines=[];
for(const ep of Arcs){
 const key=String(ep.n).padStart(2,'0');
 const take=(rows,block)=>rows.forEach(([role,text],i)=>{
  if(!voices.has(role))throw Error('Missing voice: '+role);
  const said=text.replaceAll('阿Ｑ','阿丘').replaceAll('阿Q','阿丘').replaceAll('阿昴','阿卯').replaceAll('刘昴星','刘卯星').replaceAll('先和面','先活面').replaceAll('面都和不了','面都活不了').replaceAll('用它和出的面','用它活出的面');
  lines.push({id:key+block+i,ep:ep.n,role,voice:voices.get(role),text,said,seed:360000+lines.length})
 });
 take(ep.before,'b');take(ep.choices[0].lines,'x');take(ep.choices[1].lines,'y');take(ep.mid,'m');take(ep.after,'a')
}
if(Arcs.length!==51||new Set(lines.map(j=>j.id)).size!==lines.length)throw Error('check season');
fs.writeFileSync('.cache/season/tts/lines.json',JSON.stringify(lines,null,1));
console.log(lines.length,'lines. Length range',Math.min(...lines.map(a=>a.said.length)),Math.max(...lines.map(a=>a.said.length)))
