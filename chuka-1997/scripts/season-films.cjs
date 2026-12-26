// Keep provenance alongside the local short films. No cloud account information is included.
const fs=require('node:fs'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
process.chdir(__dirname+'/..');
global.window=global;global.Arcs=[];require('../season/book.js');
for(const a of 'abc')require('../season/arc-'+a+'.js');
const dir='season/films/',read=f=>JSON.parse(fs.readFileSync('.cache/season/cinema/'+f+'.json','utf8').replace(/^\uFEFF/,''));
const descriptions=read('scenes').concat(read('dishes').slice(13));
const items=descriptions.map((description,key)=>{
 const n=key+1,base=String(n).padStart(2,'0'),ep=Book.specials[n-14],name=n===13?'人间烟火':n<=12?Book.chapters[key].name:Book.recipes[Arcs.find(x=>x.n===ep).dish].name;
 const file=base+'.mp4',poster=base+'.jpg';
 if(!fs.existsSync(dir+poster))throw Error(poster);
 const {streams:[{width,height,codec_name,duration}]}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=duration,codec_name,width,height','-select_streams','v:0','-of','json',dir+file]));
 if(!(duration>=6&&duration<=(n===15?11:6.1)&&width===1536&&codec_name==='h264'))throw Error(file);
 return {id:n,name,kind:ep?'料理特写':n===13?'片尾':'章节',episode:ep||null,description,file,poster,width,height,seconds:Number(duration),sourceResolution:n===15?'1080p':'720p',keyframe:n<=6||n===15?'gpt-image-2':'即梦 Seedream 5.0',sha256:crypto.createHash('sha256').update(fs.readFileSync(dir+file)).digest('hex')}
});
if(items.length!==23)throw Error('missing film');
fs.writeFileSync(dir+'catalog.json',JSON.stringify({model:'Dreamina Seedance 2.0 全能参考',style:'1997 年版动画的赛璐璐画风，人物照原作造型',items},null,2));
console.log(items.length,'films',items.reduce((t,q)=>t+q.seconds,0),'seconds');
