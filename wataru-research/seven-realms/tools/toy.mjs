// 生成 B 站 Toy 版：素材单独成文件并带内容指纹，接入 Toy SDK，路径全部是相对路径。
//   node tools/toy.mjs          输出 .cache/toy/site 和 toy/seven-realms-toy.zip
//   node tools/toy.mjs --test   输出 .cache/toy/test，带测试接口，不打 ZIP
import {createRequire} from 'node:module'
import {execFileSync,spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
const game=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),test=process.argv.includes('--test'),require=createRequire(import.meta.url)
process.chdir(game)
const SDK='https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js',assets='dist/创界山七境/assets',cache='.cache/toy',site=cache+(test?'/test':'/site')
// 图片、音乐和模型清单沿用离线版的素材目录
if(!fs.existsSync(assets)||!fs.existsSync(assets+'/story51.jpg'))execFileSync(process.execPath,['tools/build.cjs','--assets'],{stdio:'inherit'})
const all=fs.readdirSync(assets),models=all.filter(f=>/^[CM]\d+\.js$/.test(f)).map(f=>f.slice(0,-3))
const run=(cmd,args)=>new Promise((ok,no)=>spawn(cmd,args,{stdio:'inherit'}).on('exit',c=>c?no(Error(cmd+' '+args[0])):ok()))
await Promise.all([run(process.execPath,['tools/toy-models.mjs',cache+'/models',...models]),run('python',['-X','utf8','tools/toy_pack.py','media',assets,cache+'/media'])])
fs.rmSync(site,{recursive:true,force:true});fs.mkdirSync(site+'/a',{recursive:true})
const hash=b=>crypto.createHash('sha256').update(b).digest('hex').slice(0,10)
function put(name,data){const e=path.extname(name),f='a/'+path.basename(name,e)+'-'+hash(data)+e;fs.writeFileSync(site+'/'+f,data);return './'+f}
const table={}
for(const id of models){const [h,l]=['high','low'].map(t=>put(id+(t==='low'?'-s':'')+'.bin',fs.readFileSync(`${cache}/models/${t}/${id}.bin`)));table[id+'.bin']=[h,l]}
for(const f of all)if(/\.(png|jpg|mp3)$/.test(f)){const g=f.endsWith('.mp3')?f:f.replace(/\.\w+$/,'.webp');table[f]=put(g,fs.readFileSync(cache+'/media/'+g))}
const find=(name,dir)=>{try{return require.resolve(name)}catch{return require.resolve(path.resolve(game,dir,'node_modules',name))}}
const esbuild=require(find('esbuild','../../tiangong')),lib=path.resolve(path.dirname(find('three','../../daguanyuan')),'..')
const episodes=JSON.parse(fs.readFileSync('../data/episodes.json','utf8')),memories=[1,7,8,9,14,15,19,22,24,26,29,32,35,37,38,41,42,46,48,49,50]
const target=['es2020','safari14.1','chrome87']
const js=esbuild.buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',write:false,legalComments:'none',target,
 define:{__TOY__:'true',__TEST__:String(test),__WALLART__:'[]',__FILES__:JSON.stringify(table),
  __EPISODES__:JSON.stringify(episodes.map(({number,name,summary,location})=>({number,name,summary,location}))),
  __STORY__:JSON.stringify(memories.map(n=>{const {number,name,summary}=episodes[n-1];return {number,name,summary}}))},
 alias:{'three/addons':path.join(lib,'examples/jsm'),three:path.join(lib,'build/three.module.js'),'meshopt-reference':path.join(lib,'../meshoptimizer/meshopt_decoder_reference.js')}}).outputFiles[0].contents
// 老一些的手机浏览器不认识 dvh，先写一份 vh
const css=esbuild.transformSync(['game.css','atlas.css'].map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n').replace(/([;{])([\w-]+):([^;{}]*\ddvh[^;{}]*)/g,(_,a,k,v)=>`${a}${k}:${v.replace(/dvh/g,'vh')};${k}:${v}`),{loader:'css',minify:true,target}).code
let html=fs.readFileSync('src/index.html','utf8')
const swap=(a,b)=>{if(html.split(a).length!==2)throw Error('index.html 改动后找不到 '+a);html=html.replace(a,b)}
swap('<link href="game.css" rel="stylesheet"><link href="atlas.css" rel="stylesheet">','<link href="'+put('game.css',Buffer.from(css))+'" rel="stylesheet"><script async id="toy-sdk" src="'+SDK+'"></script>')
swap('<script src="game.js"></script>','<script src="'+put('game.js',Buffer.from(js))+'"></script>')
fs.writeFileSync(site+'/index.html',html)
fs.copyFileSync(path.join(lib,'LICENSE'),site+'/three-LICENSE.txt')
const size=f=>fs.statSync(path.join(site,f)).size,first=['C00','M00']
console.log('script '+(js.length/1e6).toFixed(2)+' MB; title screen downloads: computer '+((js.length+first.reduce((s,i)=>s+size(table[i+'.bin'][0]),0))/1e6).toFixed(1)+' MB, phone '+((js.length+first.reduce((s,i)=>s+size(table[i+'.bin'][1]),0))/1e6).toFixed(1)+' MB')
if(!test){fs.mkdirSync('toy',{recursive:true});execFileSync('python',['-X','utf8','tools/toy_pack.py','zip',site,'toy/seven-realms-toy.zip'],{stdio:'inherit'})}
