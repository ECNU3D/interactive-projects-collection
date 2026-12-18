// Build a local double-clickable game. No network requests at runtime.
const path = require('node:path'),fs = require('node:fs');
const paths = [__dirname, path.resolve(__dirname,'../../tiangong')];
const esbuild = require(require.resolve('esbuild', {paths}));
const three = path.resolve(require.resolve('three', {paths}),'../..');
fs.copyFileSync(path.join(three, 'LICENSE'), path.join(__dirname,'THREE-LICENSE.txt'));
const clips=path.join(__dirname,'assets','sound');
fs.mkdirSync(clips,{recursive:true});
for(const [id,subdir] of [['B01',''],['B02','b02']]){
  for(const stem of ['bgm','foley']){
    fs.copyFileSync(path.join(__dirname,'../review',subdir,stem+'.m4a'),path.join(clips,id+'-'+stem+'.m4a'));
  }
}
esbuild.buildSync({absWorkingDir:__dirname,entryPoints:['src/main.js'],outfile:'play.js',
  format:'iife',bundle:true,platform:'browser',target:'es2020',minify:true,
  legalComments:'inline',nodePaths:[path.dirname(three)],
  banner:{js:'/* Peace Star · Three.js license in THREE-LICENSE.txt · source in src/ */'}});


// The single-file edition can be moved out of the project and opened offline.
const text = file => fs.readFileSync(path.join(__dirname,file),'utf8');
const uri = (file,mime) => 'data:'+mime+';base64,'+fs.readFileSync(path.join(__dirname,file)).toString('base64');
const embedded={};
for(const name of fs.readdirSync(path.join(__dirname,'assets/season')).filter(s=>s.endsWith('.webp'))){
  const file='assets/season/'+name;
  embedded[file]=uri(file,'image/webp');
}
for(const id of ['B01','B02']){
  const face='assets/'+id+'.png';
  embedded[face]=uri(face,'image/png');
  for(const stem of ['bgm','foley']){
    const clip='assets/sound/'+id+'-'+stem+'.m4a';
    embedded[clip]=uri(clip,'audio/mp4');
  }
}
const scripts=['/* '+text('THREE-LICENSE.txt')+' */','globalThis.peaceFiles='+JSON.stringify(embedded)+';'];
for(const file of fs.readdirSync(path.join(__dirname,'assets/actors')).sort()){
  if(file.endsWith('.js'))scripts.push(text('assets/actors/'+file));
}
scripts.push(text('play.js'));
const offline=text('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+text('style.css')+'</style>')
  .replace('<link rel="stylesheet" href="puzzle.css">',()=>'<style>'+text('puzzle.css')+'</style>')
  .replace('<link rel="stylesheet" href="season.css">',()=>'<style>'+text('season.css')+'</style>')
  .replace('<link rel="stylesheet" href="competition.css">',()=>'<style>'+text('competition.css')+'</style>')
  .replace('<script defer src="play.js"></script>','')
  .replaceAll('assets/B01.png',()=>embedded['assets/B01.png'])
  .replace('</body>',()=>'<script>'+scripts.join('\n').replace(/<\/script/gi,'<\\/script')+'</script>\n</body>');
fs.writeFileSync(path.resolve(__dirname,'../和平星大作战.html'),offline);

