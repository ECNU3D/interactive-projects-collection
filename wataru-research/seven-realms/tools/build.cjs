const fs=require('fs'),path=require('path'),zlib=require('zlib')
const game=path.resolve(__dirname,'..'), src=path.join(game,'src'), root=path.resolve(game,'../本地素材库'), out=path.join(game,process.argv.includes('--test')?'验收/旷野测试':'dist/创界山七境'), assets=path.join(out,'assets')
fs.mkdirSync(assets,{recursive:true})
const put=(n,t)=>fs.writeFileSync(path.join(out,n),t)
const find=(where,prefix)=>{let d=path.join(root,where);let n=fs.readdirSync(d).find(q=>q.startsWith(prefix+'_'));if(!n)throw Error(prefix);return path.join(d,n)}
const copy=(src,dst)=>{const to=path.join(assets,dst);if(!fs.existsSync(to)||fs.statSync(to).mtimeMs<fs.statSync(src).mtimeMs)fs.copyFileSync(src,to)}
const ids='C00 C01 C02 C03 C04 C05 C37 M00 M01 M02 M05 M06 M08 M58 M09 M13 M21 M28 M38 M45 M51 M55 M14 M24 M33 M43 M48 M52 M12'.split(' ')
const townIds=require('../src/villagers.js').villagers.slice(1).flat().map(q=>q.id)
for(let id of new Set([...ids,...townIds])){
 const f=find('Blender/全员精修/GLB',id),dst=path.join(assets,id+'.js')
 if(!fs.existsSync(dst)||fs.statSync(dst).mtimeMs<fs.statSync(f).mtimeMs){
 const body=zlib.gzipSync(fs.readFileSync(f),{level:6}).toString('base64')
 fs.writeFileSync(dst,'globalThis.realmPayload("'+id+'","'+body+'");')
 }
}
for(let id of ['01','24','25','26','35','29','45','33','30','51','39','02','12','47','48','07'])copy(find('音乐/01 配乐试听',id),id+'.mp3')
for(let [i,k] of ['01','02','03','05','07','08','09','10'].entries())copy(find('图片/03 场景/01 地理与地标',k),'land'+i+'.jpg')
for(let [id,p] of Object.entries({C00:'01-01',C01:'01-02',C02:'01-03',C03:'01-04',C04:'01-05',C05:'01-06',C37:'06-02'}))copy(find('图片/01 人物/01 动画设定',p),id+'.png')
for(let [id,p] of Object.entries({M00:'01-01',M01:'01-02',M02:'01-03',M05:'01-06',M06:'01-07',M08:'01-09',M09:'01-10'}))copy(find('图片/02 机甲/01 动画设定',p),id+'.png')
const memories=[1,7,8,9,14,15,19,22,24,26,29,32,35,37,38,41,42,46,48,49,50]
for(const n of memories)copy(find('图片/05 剧情/01 分集剧照','EP'+String(n).padStart(2,'0')),'story'+n+'.jpg')
for(let id of townIds.filter(x=>!ids.includes(x))){
 const pic=find('Blender/全员精修/GLB',id)
 const title=path.basename(pic,'.glb').slice(id.length+1)
 const dir=path.join(root,'图片/01 人物/01 动画设定')
 const png=fs.readdirSync(dir).find(f=>f.endsWith('_'+title+'.png'))
 copy(png?path.join(dir,png):path.join(root,'Blender/全员精修/预览',id+'_front.png'),id+'.png')
}
for(let n=1;n<=51;n++)copy(find('图片/05 剧情/01 分集剧照','EP'+String(n).padStart(2,'0')),'story'+n+'.jpg')
if(process.argv.includes('--assets'))process.exit(0)
const resolve=(name,dir)=>{try{return require.resolve(name)}catch{return require.resolve(dir+'/node_modules/'+name)}}
const esbuild=require(resolve('esbuild','../../../tiangong'))
let lib=path.resolve(path.dirname(resolve('three','../../../daguanyuan')),'..')
const result=esbuild.buildSync({entryPoints:[path.join(src,'main.js')],format:'iife',define:{__WALLART__:JSON.stringify(Array.from({length:51},(_,i)=>fs.readFileSync(path.join(assets,'story'+(i+1)+'.jpg')).toString('base64'))),__EPISODES__:JSON.stringify(require('../../data/episodes.json').map(({number,name,summary,location})=>({number,name,summary,location}))),__TEST__:String(process.argv.includes('--test')),__STORY__:JSON.stringify(memories.map(n=>{const {number,name,summary}=require('../../data/episodes.json')[n-1];return {number,name,summary}}))},bundle:true,minify:true,legalComments:'eof',target:'chrome104',write:false,alias:{'three/addons':path.join(lib,'examples/jsm'),'three':path.join(lib,'build/three.module.js'),'meshopt-reference':path.join(lib,'../meshoptimizer/meshopt_decoder_reference.js')}})
put('game.js',result.outputFiles[0].contents)
for(const n of ['game.css','atlas.css'])fs.copyFileSync(path.join(src,n),path.join(out,n))
// 给样式和脚本加构建版本号，避免浏览器沿用旧缓存
const stamp=Date.now().toString(36)
put('index.html',fs.readFileSync(path.join(src,'index.html'),'utf8').replace(/(href|src)="(game\.css|atlas\.css|game\.js)"/g,(m,a,f)=>a+'="'+f+'?v='+stamp+'"'))
fs.copyFileSync(path.join(game,'游玩说明.txt'),path.join(out,'游玩说明.txt'))
fs.copyFileSync(path.join(lib,'LICENSE'),path.join(out,'three-LICENSE.txt'))
if(process.argv.includes('--zip'))require('child_process').execFileSync('python',['-X','utf8','-c',`import zipfile,pathlib,sys
p=pathlib.Path(sys.argv[1])
with zipfile.ZipFile(p.with_suffix('.zip'),'w') as z:
 for f in p.rglob('*'):
  if f.is_file():z.write(f,f.relative_to(p.parent),zipfile.ZIP_DEFLATED if f.suffix=='.js' else zipfile.ZIP_STORED,compresslevel=2 if f.suffix=='.js' else None)
with zipfile.ZipFile(p.with_suffix('.zip'))as z:assert z.testzip() is None
`,out])
console.log(out)




