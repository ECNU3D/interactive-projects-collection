// Render the Toy-only 第 31 集 insert, 真鲷四味拼盘. The game supplies
// the animated caption, music and controls. All frames travel over stdin.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.resolve(__dirname,'../../tiangong')]}));
const root=path.resolve(__dirname,'..'),out=path.join(root,'toy');
const movie=path.join(out,'platter.mp4'),poster=path.join(out,'platter.jpg');

async function setup(sources){
 const images={};
 await Promise.all(Object.entries(sources).map(async ([id,src])=>{
  const image=images[id]=new Image();image.src=src;await image.decode()
 }));
 const tau=2*Math.PI,W=768,H=432,ss=2;
 let seed=3142;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function canvas(w,h){
  const a=document.createElement('canvas');a.width=w*ss;a.height=h*ss;
  const g=a.getContext('2d');
  g.scale(ss,ss);g.imageSmoothingQuality='high';
  return g
 }
 const scene=canvas(1900,716),frame=canvas(W,H);
 function fill(g,paint,x,y,w,h){g.fillStyle=paint;g.fillRect(x,y,w,h)}
 function glow(g,x,y,rx,ry,color){
  g.save();g.translate(x,y);g.scale(rx,ry);
  const radial=g.createRadialGradient(0,0,0,0,0,1);
  radial.addColorStop(0,color);radial.addColorStop(1,'transparent');
  fill(g,radial,-1,-1,2,2);g.restore()
 }
 function rotate(g,x,y,a,draw){g.save();g.translate(x,y);g.rotate(a);draw();g.restore()}
 // One continuous walnut tabletop. The dolly moves between two distinct
 // place settings, so neither fish image needs to warp or morph.
 const surface=scene.createImageData(scene.canvas.width,scene.canvas.height);
 const grain=Array.from({length:3700},()=>random()-.5);
 for(let y=0,i=0;y<surface.height;y++){
  const row=y/ss,plank=Math.floor(row/128);
  for(let x=0;x<surface.width;x++,i+=4){
   const u=x/ss,warp=4*Math.sin(.025*row+.018*u)+8*Math.sin(.008*u+.01*row);
   const v=row+warp+plank*10;
   const seam=row%128;
   const light=.83+.19*Math.sin(.014*u+.7*plank)+.13*Math.cos(.009*row-.026*u);
   const value=light*(69+8*Math.sin(v*.75)+grain[Math.floor(v*3+120)]*19+
    4*Math.sin(v*4)+5*Math.cos(2.4*v+.003*x)+random()*10);
   const wood=seam<1?value*.21:seam<1.5?value*1.32:value;
   surface.data[i]=wood;surface.data[i+1]=wood*.54;surface.data[i+2]=wood*.33;surface.data[i+3]=255
  }
 }
 scene.putImageData(surface,0,0);
 // Indigo woven silk, glints of brocade and scattered grains of salt.
 function runner(x,a,w){
  rotate(scene,x,350,a,()=>{
   scene.shadowColor='#170f0bbd';scene.shadowOffsetX=8;scene.shadowBlur=16;
   const wash=scene.createLinearGradient(-w/2,0,w/2,0);
   ['#0b1c22','#243f45','#1b393b','#0e252d','#2c4745'].forEach((c,i)=>wash.addColorStop(i/4,c));
   fill(scene,wash,-w/2,-500,w,1000);scene.shadowBlur=0;scene.shadowColor='transparent';
   for(let x=-w/2;x<w/2;x+=1.6)fill(scene,'#aec7be14',x,-500,.55,1000);
   for(let y=-500;y<500;y+=2.5)fill(scene,'#00000024',-w/2,y,w,.6);
   for(const side of [-1,1]){
    const edge=side*(w/2-11);
    for(const d of [-5,-3,3,5])fill(scene,'#eabb786d',edge+d,-500,.8,1000);
    for(let y=-500;y<500;y+=8)rotate(scene,edge,y,.785,()=>fill(scene,'#eabb7863',-1.4,-1.4,2.8,2.8))
   }
  })
 }
 runner(288,.22,230);runner(1420,.30,330);
 function dish(id,x,y,w,angle=0){
  const im=images[id],h=w*im.height/im.width;
  rotate(scene,x,y,angle,()=>{
   scene.shadowColor='#030503db';scene.shadowOffsetY=ss*9;scene.shadowOffsetX=ss*5;scene.shadowBlur=ss*17;
   scene.drawImage(im,-w/2,-h/2,w,h)
  })
 }
 function sticks(x,y,a){
  rotate(scene,x,y,a,()=>{
   for(const dir of [-1,1]){
    rotate(scene,10*dir,0,dir*.013,()=>{
     const polished=scene.createLinearGradient(-5,0,5,0);
     ['#1a0e09','#693019','#391407','#281208','#120c07'].forEach((c,i)=>polished.addColorStop(i/4,c));
     scene.beginPath();scene.moveTo(-5,-160);scene.lineTo(5,-160);scene.lineTo(2,157);scene.lineTo(-2,157);scene.closePath();
     scene.shadowBlur=9;scene.shadowColor='#080503d9';scene.shadowOffsetX=5;scene.shadowOffsetY=7;
     scene.fillStyle=polished;scene.fill();scene.shadowColor='transparent';scene.clip();
     const band=scene.createLinearGradient(-5,0,5,0);
     band.addColorStop(0,'#804011');band.addColorStop(.23,'#ffe696');band.addColorStop(.75,'#ae7322');band.addColorStop(1,'#573711');
     for(const line of [-159,-154,-146,-117,-113,-108])fill(scene,band,-5,line,10,line===-154?4:1.7)
    })
   }
  })
 }
 dish('I102',279,164,158,-.65);dish('I088',189,178,136,.16);
 dish('I019',281,316,130,.08);sticks(911,414,-.16);
 dish('I102',1081,74,200,.4);dish('I019',1048,224,144,.11);sticks(1593,402,.33);
 for(let i=0;i<125;i++){
  const x=random()*1840,y=random()*675;
  fill(scene,'#ecd9ad77',x,y,.45+random(),.5+random())
 }
 const start=602,end=1340,mid=350;
 glow(scene,start,mid+20,290,201,'#0e0604ea');
 glow(scene,end,mid+20,265,248,'#020301f0');
 dish('P42',start,mid-6,534,-.1);
 dish('F42',end,mid,423,-.01);
 const dust=Array.from({length:180},()=>({x:random()*1900,y:random()*560,r:.4+random()**3*2.6,ph:random()*tau}));
 const smooth=x=>x*x*x*(10+x*(-15+x*6));
 const clamp=t=>Math.min(1,Math.max(0,t));
 const point=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill()};
 function glitter(x,y,r){
  glow(frame,x,y,r*3,r*3,'#ffba4a7f');glow(frame,x,y,r*.9,r*.9,'#fff6c7dc');
  for(const d of [.19,1.76])rotate(frame,x,y,d,()=>{
   frame.beginPath();frame.moveTo(-r*2.2,0);frame.lineTo(0,-.65);frame.lineTo(r*2.2,0);frame.lineTo(0,.65);
   frame.fillStyle='#fff7d6da';frame.fill()
  })
 }
 // Render in world space, including the cast shadows of the window lattice.
 window.render=(index)=>{
  const t=index/24,p=smooth(clamp((t-1.15)/2.23)),arc=Math.sin(Math.PI*p);
  const ax=start+(end-start)*p,ay=mid+22*arc;
  const zoom=.944+Math.min(t,1.6)*.035-.158*arc+.074*smooth(clamp((t-3.05)/3));
  const angle=-.048+.010*t+.04*arc;
  const px=413+24*p-11*arc,py=204+2*p;
  frame.save();
  frame.translate(px,py);frame.rotate(angle);frame.scale(zoom,zoom);frame.translate(-ax,-ay);
  frame.drawImage(scene.canvas,0,0,1900,716);
  frame.globalCompositeOperation='screen';
  glow(frame,ax-115,mid-210,426,358,'#ffbf634a');
  // Long, softly feathered light from the left, out of focus on the table.
  rotate(frame,ax-300+14*t,mid-48,-.47,()=>{
   for(const x of [-181,-62,67]){
    const beam=frame.createLinearGradient(x-58,0,x+58,0);
    beam.addColorStop(0,'transparent');beam.addColorStop(.5,'#fff1b525');beam.addColorStop(1,'transparent');
    fill(frame,beam,x-58,-590,116,1180)
   }
  });
  for(const m of dust){
   const x=m.x+11*Math.sin(t*.84+m.ph),y=m.y+(-11-2*m.r)*t+94;
   if(Math.abs(x-ax)>535)continue;
   frame.globalAlpha=(.35+.29*Math.cos(m.ph+t*2.7))*(Math.hypot(x-ax,y-mid)<175?.18:1);
   glow(frame,x,y,3*m.r,3*m.r,'#ffbd50b0');point(frame,x,y,m.r*.57,'#ffe791')
  }
  frame.globalAlpha=1;
  // A brief reflection travels along the glazed rim as the camera settles.
  const shine=clamp((t-3.3)/2);
  if(shine>0&&shine<1){
   const theta=3.36+1.67*shine;
   glitter(end+192*Math.cos(theta),mid+184*Math.sin(theta),9*Math.sin(shine*Math.PI))
  }
  frame.restore();
  const vignette=frame.createRadialGradient(px,py,118,px,py,478);
  vignette.addColorStop(0,'transparent');vignette.addColorStop(.58,'#0b110f55');vignette.addColorStop(1,'#030909db');
  fill(frame,vignette,0,0,W,H);
  glow(frame,-38,-40,290,210,'#e9a74f85');
  const shade=frame.createLinearGradient(0,180,0,H);
  shade.addColorStop(0,'transparent');shade.addColorStop(1,'#030a0e38');fill(frame,shade,0,0,W,H);
  return frame.canvas.toDataURL('image/jpeg',.963).split(',')[1]
 }
}

async function build(){
 fs.mkdirSync(out,{recursive:true});
 const images=Object.fromEntries(['P42','F42','I019','I088','I102'].map(id=>
  [id,'data:image/webp;base64,'+fs.readFileSync(path.join(root,'season/media',id+'.webp')).toString('base64')]));
 const browser=await chromium.launch({channel:'chrome'});
 let encoder;
 try{
  const page=await browser.newPage({offline:true});
  await page.evaluate(setup,images);
  encoder=spawn('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y',
   '-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','pipe:0',
   '-vf','scale=768:432:flags=lanczos:out_range=tv,format=yuv420p','-an','-c:v','libx264',
   '-preset','medium','-threads','3','-profile:v','main','-level','3.1','-g','48','-crf','17',
   '-maxrate','1050k','-bufsize','530k','-movflags','+faststart',movie],{windowsHide:true,stdio:['pipe','ignore','inherit']});
  const done=once(encoder,'close');
  for(let i=0;i<144;i++){
   const packet=Buffer.from(await page.evaluate(i=>window.render(i),i),'base64');
   if(!encoder.stdin.write(packet))await once(encoder.stdin,'drain')
  }
  encoder.stdin.end();
  const [code]=await done;
  assert.equal(code,0);
 }finally{
  if(encoder&&encoder.exitCode===null)encoder.kill();
  await browser.close()
 }
 execFileSync('ffmpeg',['-v','error','-y','-ss','5.62','-i',movie,'-frames:v','1','-q:v','2',poster],{windowsHide:true});
 const data=fs.readFileSync(movie);
 const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',movie],{windowsHide:true}));
 assert.equal(streams.length,1);
 const s=streams[0];
 assert.deepEqual([s.codec_name,s.width,s.height,s.avg_frame_rate,+s.duration,+s.nb_frames],['h264',768,432,'24/1',6,144]);
 assert(data.indexOf('moov')>0&&data.indexOf('moov')<data.indexOf('mdat')&&data.length<900000);
 console.log('PASS 768×432 · 24 fps · H.264 faststart · 6 s · no audio · '+data.length+' bytes')
}
build().catch(error=>{console.error(error);process.exitCode=1});
