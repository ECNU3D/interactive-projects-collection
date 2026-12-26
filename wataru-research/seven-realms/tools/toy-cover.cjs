// Toy 版的封面（1200×900）和图标（500×500），用游戏实机画面制作。先运行 node tools/toy.mjs --test
const path=require('path'),fs=require('fs'),{serve}=require('../qa/toy-host.cjs'),game=path.resolve(__dirname,'..')
const {chromium}=require(require.resolve('playwright',{paths:[path.resolve(game,'../../tiangong')]}))
;(async()=>{
 const host=await serve(game+'/.cache/toy/test'),b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:1200,height:900},deviceScaleFactor:1.5})
 fs.mkdirSync(game+'/toy',{recursive:true});await p.route('**/toy-sdk.js',r=>r.abort());await p.goto(host.url);await p.waitForSelector('#title:visible');await p.waitForTimeout(2500)
 await p.addStyleTag({content:'#title{animation:none!important;background:linear-gradient(0deg,#051a30e6,#051a3055 34%,transparent 58%)!important}#opening,.stamp,#quick{display:none!important}#brand{top:auto!important;bottom:5%!important;left:0!important;width:100%!important}h1{font-size:150px!important}.sub{font-size:44px!important;margin-top:6px!important}.eyeline{display:none!important}'})
 // 关掉泛光避免天空过曝，等主角眨完眼再拍
 await p.evaluate(()=>lab.raw.post.toggle(false));const eye=v=>p.waitForFunction(v=>{let n=0;lab.raw.hero.root.traverse(o=>{if(o.morphTargetInfluences)n+=o.morphTargetInfluences[0]});return v?n>.3:n===0},v)
 await eye(true);await eye(false);await p.screenshot({path:game+'/.cache/cover.png'})
 const crest=fs.readFileSync(game+'/src/index.html','utf8').match(/<symbol id="crest"[^>]*>(.*?)<\/symbol>/s)[1]
 const q=await b.newPage({viewport:{width:1200,height:900}});await q.setContent('<body style="margin:0"><img style="width:1200px;height:900px;display:block" src="data:image/png;base64,'+fs.readFileSync(game+'/.cache/cover.png','base64')+'">');await q.waitForTimeout(300);await q.screenshot({path:game+'/toy/cover.jpg',type:'jpeg',quality:90})
 await q.setViewportSize({width:500,height:500});await q.setContent('<body style="margin:0;width:500px;height:500px;display:grid;place-items:center;background:radial-gradient(circle at 50% 38%,#2d86a8,#0b2440 78%)"><svg viewBox="0 0 100 84" style="width:360px;color:#ffda89;filter:drop-shadow(0 10px 14px #0009)">'+crest+'</svg>');await q.screenshot({path:game+'/toy/icon.png'})
 await b.close();host.close()
})()
