// node tools/package-toy.cjs [--refresh] [--check] [--webkit]
// Only this distribution swaps in the in-game photo album and original score.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {execFileSync}=require('node:child_process'),esbuild=require('esbuild')
process.chdir(path.resolve(__dirname,'..'))
const run=(exe,...args)=>execFileSync(exe,args,{stdio:'inherit'})
const py=(...args)=>run('python','-X','utf8',...args)
const cache='../.cache',photos=cache+'/toy-frames',music=cache+'/toy-score'
const release='../output/B站Toy',zip=release+'/kohaku-journey.zip'
const video='BV1Z6CRz1EQc'
const sdk='https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js'
const read=name=>fs.readFileSync(name,'utf8').replace(/^\uFEFF/,'')
const sha=data=>crypto.createHash('sha256').update(data).digest('hex')
const inputs=new Map()
function include(name,data){
 if(!data.length||Buffer.from(data).subarray(0,32).toString().startsWith('version https://git-lfs'))throw new Error('Missing '+name)
 if(name!=='index.html')name=name.replace(/(\.\w+)$/,'.'+sha(data).slice(0,8)+'$1')
 if(!/^[\w/-]+(?:\.[\da-f]{8})?\.(html|css|js|jpg|mp3)$/.test(name)||inputs.has(name))throw new Error('Unexpected file '+name)
 if(/\.(html|css|js)$/.test(name)&&/(?:-----BEGIN [\w ]*PRIVATE KEY|api[_-]?key\s*[:=]|Bearer [\w-]{16,}|[a-z]:\\Users\\|localhost:|127\.0\.0\.1:)/i.test(data))throw new Error('Local or private data in '+name)
 inputs.set(name,data)
 return name
}
function revise(source,pairs){
 for(const [old,value] of pairs){
  if(!source.includes(old))throw new Error('Review changed source fragment '+old)
  source=source.replaceAll(old,value)
 }
 return source
}
const edits={
 'main.js':[
  ['图片取自所附剧照。','缩略图来自游戏实机。'],
  ['参考自 research / stills　© 2001 Hayao Miyazaki / Studio Ghibli, NDDTM','旅途相册 · 游戏画面与手绘线索　｜　非官方同人作品'],
  ['场景依据所附剧照建模。','非官方同人作品，原作及角色归原权利人所有。游戏制作与配乐使用 AI 辅助，对白与旁白为合成音。'],
  ['原片机位','旅行机位'],['原片对照','旅途相册'],['原片','相册'],['动画剧照','旅途留影'],['饮食街剧照','饮食街留影'],
  ['aligned=!!available(i)&&(aligned||selected!==undefined)','aligned=!!available(i)&&aligned'],
  ['tag.style.top=(lift?', "tag.style.top='max(var(--waypoint-ceiling,0px),'+(lift?"],["1.85)):top)+'%'","1.85)):top)+'%)'"]
 ],
 'story.js':[['所附剧照','旅行手记']],
 'collection.js':[
  ["$('savePost').onclick=()=>{", "$('savePost').onclick=async e=>{\n   if(await window.saveToyCard(canvas,e.currentTarget))return"]
 ],
 'trail.js':[
  ['原片画面','旅行手记插图'],
  ['看看后座上那双手抱着的东西。','相机和草帽之间，点一下粉色的花朵。'],
  ['好香！谁已经等不及用筷子了？找到用双手拿着的烤鸡。','好香！哪一道菜是妈妈最先夹的烤鸡？'],
  ['往左看，粉色衣服前有一对焦红的翅膀。','看看左边粉色餐巾上的白瓷盘。'],
  ['银手表旁边，手指握住了杯身。','看看右边那双筷子旁边，哪只杯子盛着茶？'],
  ['爸爸一手拿着筷子，戴表的那只手捧着杯子。','爸爸吃两口就要喝一口茶，杯口还留着一道细细的金边。'],
  ['从车里到小摊，谁拿着什么？先选手里的物品，再点拿着它的人。','想想一路上，谁拿过哪件物品？先选物品，再选主人。']
 ],
 'sound.js':[
  ['那个夏天','林隙风铃'],["path:'通道'","path:'锅炉房的猫步'"],['白龙少年','桥上流云'],['那一天的河川','水庭微光'],
  ['无底洞','纸影夜行'],["rail:'第六站'","rail:'潮汐车票'"],['千寻的圆舞曲','天亮前的圆舞'],
  ['new Audio(source(','clip(source('],
  ['function startMusic(){',"function clip(url){const a=new Audio();a.crossOrigin='anonymous';a.src=url;return a}\n function startMusic(){"]
 ]
}
const refresh=process.argv.includes('--refresh')
async function build(){
 fs.mkdirSync(release,{recursive:true})
 if(refresh||!fs.existsSync(music+'/bg_waltz.mp3'))py('tools/toy-score.py')
 if(refresh||!fs.existsSync(photos+'/chihiro050.jpg'))run('node','tools/toy-frames.cjs')
 if(refresh||!fs.existsSync(photos+'/chihiro004.jpg'))run('node','tools/toy-memo.cjs')
 const stills={},audio={}
 fs.copyFileSync('../output/B站介绍/cover43.jpg',release+'/toy-cover.jpg')
 if(refresh||!fs.existsSync(release+'/toy-icon.jpg'))run('node','tools/toy-icon.cjs')
 // The publishing form can pick these directly from the ZIP.
 for(const name of ['toy-cover.jpg','toy-icon.jpg'])include(name,fs.readFileSync(release+'/'+name))
 for(let i=1;i<=50;i++){
  const file='chihiro'+String(i).padStart(3,'0')+'.jpg'
  stills[i]=include('assets/'+file,fs.readFileSync(photos+'/'+file))
 }
 const {lines}=await import('../src/script.js')
 for(const key of Object.keys(lines)){
  const file=key+'.mp3'
  audio[key]=include('audio/'+file,fs.readFileSync('audio/'+file))
 }
 for(const track of ['summer','path','boy','river','abyss','rail','waltz']){
  const key='bg_'+track
  audio[key]=include('audio/'+key+'.mp3',fs.readFileSync(music+'/'+key+'.mp3'))
 }
 const tex=name=>'data:image/jpeg;base64,'+fs.readFileSync(photos+'/'+name+'.jpg').toString('base64')
 const files=new Set()
 const bundle=await esbuild.build({
  define:{GARDEN_STILLS:JSON.stringify({23:tex(23),50:tex(50)}),SUNSET_JPEG:JSON.stringify(tex('sky'))},
  plugins:[{name:'toy',setup(build){
   build.onLoad({filter:/[\\/]src[\\/].+\.js$/},args=>{
    const file=path.basename(args.path)
    if(!edits[file])return
    files.add(file)
    return {contents:revise(read(args.path),edits[file]),loader:'js'}
   })
  }}],
  banner:{js:'/*! '+read('lib/THREE-LICENSE')+' */\nwindow.__stills='+JSON.stringify(stills)+';window.__music='+JSON.stringify(audio)+';\n'+read('tools/toy-container.js')+';\n'},
  entryPoints:['src/main.js'],format:'iife',write:false,bundle:true,minify:true,legalComments:'inline',
  target:['chrome93','safari15','firefox94'],charset:'utf8'
 })
 if(files.size!==Object.keys(edits).length)throw new Error('Toy substitutions incomplete')
 const js=include('game.js',bundle.outputFiles[0].text)
 let css=''
 const html=revise(read('index.html').replace(/<link rel="stylesheet" href="([\w-]+\.css)">/g,(_,name)=>{
  css+=read(name)+'\n'
  return ''
 }),[
  ['</head>','<script async id="toy-sdk" src="'+sdk+'"></script>\n<link rel="stylesheet" href="TOY_STYLE">\n</head>'],
  ['剧照对照','旅途相册'],['原片机位','旅行机位'],
  ['<button id="screenBtn">','<button id="toyFilm" data-bvid="'+video+'">实机视频 <small>↗</small></button>\n <button id="screenBtn">'],
  ['src="game.js"','src="'+js+'"']
 ])
 css=css.replace(/env\(safe-area-inset-(top|right|bottom|left)\)/g,'max($&,var(--sdk-$1,0px),var(--floor-$1,0px))')+'\n'+read('tools/toy.css')
 const style=include('style.css',esbuild.transformSync(css,{loader:'css',minify:true,charset:'utf8'}).code)
 include('index.html',html.replace('TOY_STYLE',style))
 if(Buffer.byteLength(inputs.get('index.html'))>1000000)throw new Error('Oversize entry')
 const stage=fs.mkdtempSync(cache+'/toy-dist-')
 for(const [name,data] of inputs){
  const file=path.join(stage,name)
  fs.mkdirSync(path.dirname(file),{recursive:true})
  fs.writeFileSync(file,data)
 }
 py('-c',[
  'import zipfile,sys,pathlib',
  'root,out=map(pathlib.Path,sys.argv[1:])',
  'candidate=out.with_suffix(".tmp.zip")',
  'with zipfile.ZipFile(candidate,"w") as z:',
  ' for file in sorted(root.rglob("*")):',
  '  if file.is_file(): z.writestr(zipfile.ZipInfo(file.relative_to(root).as_posix()),file.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)',
  'if candidate.stat().st_size>49_700_000: raise ValueError("Exceeded Toy package size")',
  'with zipfile.ZipFile(candidate) as z:',
  ' if z.testzip() or "index.html" not in z.namelist(): raise ValueError("ZIP validation failed")',
  'candidate.replace(out)'
 ].join('\n'),stage,zip)
 console.log(path.resolve(zip),fs.statSync(zip).size,'bytes,',inputs.size,'files, SHA256',sha(fs.readFileSync(zip)))
 console.log('Build:',path.resolve(stage))
 if(process.argv.includes('--check')){
  const dest=fs.mkdtempSync(cache+'/toy-check-')
  py('-m','zipfile','-e',zip,dest)
  run('node','tools/check-toy.cjs',path.resolve(dest),...(process.argv.includes('--webkit')?['--webkit']:[]))
 }
}
build().catch(error=>{console.error(error);process.exitCode=1})
