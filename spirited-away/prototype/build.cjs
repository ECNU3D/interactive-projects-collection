const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
process.chdir(__dirname)
esbuild.buildSync({
 define:{GARDEN_STILLS:JSON.stringify(Object.fromEntries([23,50].map(n=>[n,'data:image/jpeg;base64,'+fs.readFileSync('assets/chihiro0'+n+'.jpg').toString('base64')]))),SUNSET_JPEG:JSON.stringify('data:image/jpeg;base64,'+fs.readFileSync('assets/chihiro043.jpg').toString('base64'))},absWorkingDir:__dirname,entryPoints:['src/main.js'],outfile:'game.js',format:'iife',bundle:true,minify:true,legalComments:'inline',
 target:['chrome93','safari15','firefox94'],charset:'utf8'
})
const read=name=>fs.readFileSync(name,'utf8').replace(/^\uFEFF/,'')
esbuild.buildSync({
 absWorkingDir:__dirname,entryPoints:['tools/phone.cjs'],outfile:'phone.cjs',
 platform:'node',target:'node18',bundle:true,minify:true,charset:'utf8',
 banner:{js:'/* QR Code Generator for JavaScript\n'+read('lib/QR-LICENSE')+'*/'}
})
const stills={}
for(const image of fs.readdirSync('assets')){
 const match=image.match(/^chihiro(\d+)\.jpg$/)
 if(match)stills[Number(match[1])]='data:image/jpeg;base64,'+fs.readFileSync('assets/'+image).toString('base64')
}
const audio={}
for (const entry of fs.readdirSync('audio')){
 if(!entry.endsWith('.mp3'))continue
 audio[entry.slice(0,-4)]='data:audio/mpeg;base64,'+fs.readFileSync('audio/'+entry).toString('base64')
}
let standalone=read('index.html')
 .replace(/<link rel="stylesheet" href="([\w-]+\.css)">/g,(_,file)=>'<style>'+read(file)+'</style>')
 
 
 .replace('<script src="game.js"></script>',()=>'<script>window.__stills='+JSON.stringify(stills)+';window.__music='+JSON.stringify(audio)+'</script>\n<script>'+read('game.js').replace(/<\/script/gi,'<\\/script')+'</script>')
 .replace('</head>',()=> '<!--\n'+read('lib/THREE-LICENSE')+'\n--></head>')
fs.mkdirSync('../output',{recursive:true})
fs.writeFileSync('../output/千与千寻-3D漫游.html',standalone)
console.log('Built prototype/index.html and standalone 3D game.')


