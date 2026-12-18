const path=require('node:path'),fs=require('node:fs');
const D=path.resolve(__dirname,'../../test-results/launch');
const {createCanvas,loadImage}=require(D+'/modules/node_modules/@napi-rs/canvas');
let files=process.argv.slice(2);
if(files.length===0)files=['final-0','final-36','final-72','final-125','replay-54','need-72','link-36','run-36','press-54','tie-90','menu-1','cup-2','transform-0','transform-36','transform-71','street-72','sunset-90','sunset-234'];
let c=createCanvas(3*440,Math.ceil(files.length/3)*248),ctx=c.getContext('2d');
(async()=>{for(let i=0;i<files.length;i++){
 const x=i%3*440,y=Math.floor(i/3)*248,file=files[i];
 let p=D+'/'+(file.includes('/')?'':'rushes/')+file+'.jpg';
 if(!fs.existsSync(p))continue;
 const img=await loadImage(p);ctx.drawImage(img,x,y,440,248);ctx.fillStyle='#111A';ctx.fillRect(x,y,98,15);ctx.fillStyle='#fff';ctx.font='12px Arial';ctx.fillText(file,x+4,y+12)
}fs.writeFileSync(D+'/contact.jpg',c.toBuffer('image/jpeg',94))})()
