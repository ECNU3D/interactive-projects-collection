// 插画符号只标示地点的功能。绘图坐标用于排版，不是测绘值。
const W=1080,H=600;
const drawings=(()=>{
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const g=(x,y,k,s,attrs='')=>`<g transform="translate(${x} ${y}) scale(${k})" ${attrs}>${s}</g>`;
const use=(name,x,y,k=1)=>g(x,y,k,`<use href="#${name}"/>`);
const path=(d,fill='none',stroke='none',w=1,attrs='')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" ${attrs}/>`;
const rect=(x,y,w,h,f,st='none',r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${st}"/>`;
const dot=(x,y,r,c,s='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
const tx=(x,y,s,sz=18,c='#334b45',extra='')=>`<text x="${x}" y="${y}" fill="${c}" font-size="${sz}" text-anchor="middle" ${extra}>${s}</text>`;
const ink='#304940',cream='#fff8dc',red='#ae432c',wood='#7c4730';
function start(night,title,draw){
 const sea=night?'#214b5a':'#a9cfca',light=night?'#ffdc84':'#e7d6a4',line=night?'#67929a':'#598d8f';
 return `<svg xmlns="http://www.w3.org/2000/svg" role="group" aria-label="${title}" viewBox="0 0 ${W} ${H}" font-family="Microsoft YaHei, PingFang SC, sans-serif" stroke-linecap="round" stroke-linejoin="round">
 <title>${title}</title>
 <defs>
  <pattern id="waves" width="91" height="39" patternUnits="userSpaceOnUse"><path d="M5 8h18m4 0h3m14 18h23m-28 4h12m24-19h7m-5 14h2" fill="none" stroke="${line}" stroke-width="1.2" opacity=".45"/><path d="M11 28h16m10-18h14m-6 4h15m22 21h7" fill="none" stroke="#fffbdd" opacity=".58"/></pattern>
  <pattern id="tile" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M1 0v5" stroke="#f2d699" stroke-width=".8" opacity=".48"/></pattern>
  <pattern id="window" width="9" height="15" patternUnits="userSpaceOnUse"><rect width="9" height="15" fill="${light}"/><path d="M1 0v15m5 0V0M0 2h9m-9 3h9" fill="none" stroke="#6a4534" stroke-width="1.1"/></pattern>
  <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8 8 0" stroke="#425247" opacity=".18"/></pattern>
  <filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".73" numOctaves="3" stitchTiles="stitch" seed="28"/></filter>
  <linearGradient id="sea" x2="0" y2="1"><stop stop-color="${sea}"/><stop offset="1" stop-color="${night?'#173b50':'#8ebebb'}"/></linearGradient>
  <linearGradient id="grass" x2=".3" y2="1"><stop stop-color="${night?'#2c4854':'#91b29a'}"/><stop offset=".54" stop-color="${night?'#4a6260':'#d0d4a5'}"/><stop offset="1" stop-color="${night?'#374f54':'#e8dfb5'}"/></linearGradient>
  <g id="tree"><ellipse cx="5" cy="0" rx="13" ry="3" fill="#234d40" opacity=".25"/><path d="M0 0v-38" stroke="#574630" stroke-width="3"/><path d="M0-49 -9-32 -5-32 -13-19 -8-20 -17-7 Q-2-2 15-7 L8-20 13-19 5-32 9-32Z" fill="#426c58" stroke="${ink}" stroke-width="1.6"/><path d="M0-46 -6-33 -2-34 -10-21 -4-23 -13-9 -3-12" fill="#82a066"/><path d="M-4-19 1-22 6-20M-6-11 1-14 8-12" stroke="${ink}" fill="none"/></g>
  <g id="birch"><path d="M0 0v-26" stroke-width="3" stroke="#695343"/><path d="M-13-13C-23-17-16-30-11-29Q-9-41 0-39T11-31Q22-31 18-19Q15-11 7-12Q-3-4-13-13Z" fill="#799a5f" stroke="${ink}" stroke-width="1.6"/><path d="M-15-23Q-13-29-8-27Q-5-40 5-34M-6-20l4-2 3 2" fill="none" stroke="#ccc878" stroke-width="2"/><path d="M0-2v-15m0 10 10-13" stroke="#544936" fill="none"/></g>
  <g id="mount"><path d="M-58 0Q-42-14-26-40L-19-38-8-59 1-69Q11-67 19-50L29-48Q32-32 62 0" fill="#6b907d" stroke="#375c50" stroke-width="1.8"/><path d="M-51-3-25-38-20-35-6-57 2-67-10-36-7-32-28-14-27-20Z" fill="#bed09c"/><path d="M1-65 14-39 12-31 35-9M-20-10-6-26 1-34M-5-8 9-25" fill="none" stroke="#426554" stroke-width="2"/></g>
  <g id="mist" fill="${night?'#9eafa6':'#fff9dd'}"><path d="M-53 0q0-7 15-8 4-12 17-7 9-24 29-11 5 3 6 9 15-7 20 7 19-1 18 10z"/><rect y="5" width="84" height="3" rx="1.5" x="-64"/><rect y="5" x="28" width="44" height="3" rx="1.5"/></g>
  <g id="treeLine">${seq(7,i=>use(i%3?'tree':'birch',i*17-46,[-1,5,1][i%3],[.92,1.13,.75,1.18,.85,.73,1][i]))}</g>
 </defs>${draw}
 <rect width="1080" height="600" filter="url(#paper)" opacity=".092" style="mix-blend-mode:multiply;pointer-events:none"/>
 <rect x="9" y="9" width="1062" height="582" fill="none" stroke="${night?'#eadcae':'#334b42'}" stroke-width="1.1" opacity=".44" pointer-events="none"/>
 </svg>`;
}
function roof(x,y,w,h,c='#345c54'){
 let d=`M${-w/2} 0 Q${-w/2+13} 2 ${-w/2+21} ${-h}H${w/2-21}Q${w/2-12} 1 ${w/2} 0Q0 7 ${-w/2} 0Z`;
 return g(x,y,1,path(d,c,ink,1.5)+path(d,'url(#tile)')+path(`M${-w/2+18} ${-h-1}h${w-36}`,'none',ink,3));
}
function building(x,y,w,k,col,height){
 let b=rect(-w/2,-height,w,height,col,ink)+rect(-w/2+5,-height+5,w-10,height-11,'url(#window)',wood);
 for(let i=0;i<3;i++)b+=rect(-w/2+i*w/2-1,-height,3,height,wood);
 return g(x,y,k,b+roof(0,-height,w+17,16,col==='#e2b06d'?'#a3583b':'#476963'));
}
function bathIcon(){
 let b=path('M-102-10H88L106 0H-110Z','#718465',ink,1.5);
 b+=rect(56,-126,14,117,'#857e69',ink)+rect(53,-131,20,6,wood,ink);
 b+=path('M66-139q15-1 23-10t31-1','none','#f4edcf',6,'opacity=".65"');
 b+=building(0,-8,152,1,'#c05b39',30)+building(0,-40,140,1,'#bc5537',25);
 b+=building(-10,-69,101,1,'#edc17e',26)+building(-10,-99,56,1,'#d58956',19);
 return b+rect(-32,-32,64,27,red,ink)+rect(-16,-29,32,23,'#432f25',ink)+roof(0,-31,89,18)+dot(0,-29,7,'#f2cd84',wood)+path('M-36-6H36L42 1H-42Z','#e4c58e',ink);
}
function shops(){
 let b='';
 for(let i=0;i<5;i++){
  let w=[40,32,44,36,37][i],x=[-70,-34,3,41,75][i],y=[2,-10,2,-3,5][i];
  b+=building(x,y,w,1,['#b38465','#b86f46','#e2b06d','#9bab89','#cb8150'][i],[41,57,66,53,42][i]);
  b+=rect(x-8,y-18,16,18,'#5e3c2d',ink)+roof(x,y-19,w+10,8,'#ad4c32');
 }
 return b+path('M-92-41Q-8-6 90-39','none',wood,1.5)+seq(11,i=>dot(-89+i*17.6,-36+17*Math.sin(i*.305),4.8,i%2?cream:'#eb5438',wood));
}
function train(){
 let t=rect(-109,-32,218,31,'#e2b15a',ink,2)+rect(-110,-12,220,8,'#a6462a');
 t+=rect(-112,-35,224,5,'#47605e',ink,2)+seq(16,i=>rect(-103+i*13,-28,10,14,i%4?'#fff0bd':'#658184',wood,1));
 t+=rect(-3,-36,6,36,ink)+seq(6,i=>dot(-93+i*37,0,3.6,ink));
 return t+path('M28-36 40-44 51-36M25-45h27','none',ink,2);
}
function bridge(){
 let a=path('M-76 0Q-6-44 76 0L76 10Q-6-29-76 10Z','#ce6343','#643c31',2);
 a+=path('M-77-15Q-3-60 77-15','none','#b33822',6);
 return a+seq(9,i=>rect(-78+i*19,-19-22*Math.sin(i*Math.PI/8),4,24,'#c9452a','#693c2d'));
}
function tunnel(){
 let a=path('M-44 0V-35Q-43-77 0-77Q44-77 44-35V0Z','#c06f4b',ink,2);
 a+=path('M-23 0V-28A23 23 0 0 1 23-28V0','#403f36','#e7b16a',5)+dot(0,-61,7,cream,ink);
 return a+path('M-42-30h13m56 0h16M-42-19h13m56 0h16M0-66v5l4 2','none',wood,1.6);
}
function vessel(){
 return path('M-50-8H50L37 5H-32Z','#b55135',ink,2)+rect(-29,-30,56,21,'url(#window)',ink)+roof(0,-30,82,11)+rect(-24,-54,7,14,wood,ink)+path('M-57 7h101M-30 12h80','none',cream,2);
}
function cottage(){
 return rect(-37,-32,74,32,'#e3af71',ink)+path('M-53-29-35-57H13L34-29Z','#a8663a',ink,2)+path('M8-30 27-59 47-30V0H8Z','#d59962',ink,1.8)+path('M3-29 27-64 52-29','none','#8d4831',5)+rect(20,-22,14,22,wood,ink)+rect(-29,-23,27,15,'url(#window)',ink)+rect(-21,-69,9,19,wood,ink)+dot(27,-37,5,cream,wood);
}
function label(id,x,y,selected,night,focus){
 let name=points[id][0],w=29+[...name].length*19.6,active=id===selected;
 let fg=active?cream:night?'#fff4d3':ink,bg=active?red:night?'#203949':'#fff7db';
 return g(x,y,1,rect(-w/2,-17,w,34,bg,active?'#fff4d4':night?'#b6b59d':'#746d53',4)+
 tx(0,6.5,name,19.5,fg,'font-weight="bold"')+ (active?path('M-8-16 0-25 8-16Z',bg):'')+
 (focus&&!active?dot(-w/2+5,-12,4.7,night?'#ffd884':red,bg):''));
}
function spot(id,x,y,dy,mark,selected,night,via,w=90,h=65){
 return `<g role="button" tabindex="0" data-spot="${id}" aria-label="${points[id][1]}" aria-pressed="${id===selected}" style="cursor:pointer"><title>${points[id][1]}</title>${rect(x-w/2,y-h,w,h+dy,'transparent')}${g(x,y,1,mark)}${label(id,x,y+dy,selected,night,via.includes(id))}</g>`;
}
function flow(d,x,y,angle,color=red,dash=''){
 const dashAttr=dash?`stroke-dasharray="${dash}"`:'';
 return path(d,'none','#fff7d6',9,'opacity=".92" '+dashAttr)+path(d,'none',color,4.8,dashAttr)+path('M-8-8 10 0-8 8-5 0Z',color,'#fff7d6',1.6,`transform="translate(${x} ${y}) rotate(${angle})"`);
}
function world(i,selected){
 const night=i===1||i===2, lights=night?'#ffe5a6':ink, via=phases.world[i][3], tan=night?'#8b876c':'#f0d699';
 const mark=(id,x,y,dy,art,w,h)=>spot(id,x,y,dy,art,selected,night,via,w,h);
 let seed=49;const rand=()=>((seed=(seed*16807)%2147483647)/2147483647);
 let b=rect(0,0,W,H,'url(#sea)')+rect(0,0,W,H,'url(#waves)');
 const coastline='M-5-5H1087V382Q1029 411 954 377T810 378Q747 405 669 374T512 357Q435 366 365 345Q310 321 231 359T-5 378Z';
 const peninsula='M-8 420Q44 439 114 422Q233 385 318 427T402 495Q414 524 338 527Q300 531 259 566T204 610H-8Z';
 for(const edge of [coastline,peninsula]){
  b+=path(edge,'none',cream,23,'opacity=".36"')+path(edge,'none','#628875',15)+path(edge,'url(#grass)',night?'#adc3a7':'#fff2c6',5);
 }
 for(let j=0;j<11;j++){
   b+=path(`M-20 ${105-j*9}Q100 ${140-j*9} 222 ${66-j*8}T508 ${98-j*11}T815 ${69-j*9}T1100 ${102-j*9}`,'none',ink,1.1,'opacity=".24"');
 }
 for(let j=0;j<17;j++)b+=use('mount',j*73-6,42+rand()*49,.66+rand()*.84);
 for(let j=0;j<13;j++)b+=use('treeLine',j*90,72+rand()*30,.94+rand()*.47);
 b+=use('mist',220,60,.85)+use('mist',452,56,.89)+use('mist',808,36,.85);
 for(let j=0;j<115;j++){
  let x=rand()*1080,y=rand()*225+100;
  if((x>128&&x<278&&y>126&&y<214)||(x>285&&x<395)||(x>390&&x<762&&y>255))continue;
  b+=use(rand()>.4?'tree':'birch',x,y,.42+rand()*.77);
 }
 b+=use('treeLine',48,135,1.26)+use('treeLine',140,117,.9)+use('treeLine',131,336,1.08)+use('treeLine',1015,347,1.22)+use('treeLine',1017,184,1.45)+use('treeLine',551,303,.83);
 // 河床和后段的水域之间保留断口。远行阶段不对入口的水位作推断。
 const bed='M317 -10C301 80 366 89 345 170S304 242 340 273';
 b+=path(bed,'none','#62775b',79)+path(bed,'none',night?'#d2c89f':'#eee1b6',75)+path(bed,'none',night?'#457e8b':i===3?'#c6c5a9':'#d9bc82',62);
 for(let j=0;j<43;j++){
  let y=rand()*262,x=(y<160?314+y*.235:342-18*Math.sin((y-145)*.021))+rand()*42-21;
  b+=night?path(`M${x-6} ${y}h${8+rand()*16}`,'none','#94bcbe',1.3):dot(x,y,1+rand()*2,'#b79863');
 }
 b+=use('treeLine',321,320,.62);

 const land='M-25 127Q78 95 112 160Q152 221 215 204C249 201 266 175 326 178L531 186Q641 171 714 183L912 193';
 const walk='M-25 127Q78 95 112 160Q152 221 215 204C249 201 266 175 302 178M389 180L531 186Q641 171 714 183L912 193';
 b+=path(night||i===3?walk:land,'none',tan,20);
 b+=path('M901 193q78 60 0 173','none',tan,13);
 b+=path('M896 194Q804 224 740 127L691 81','none',tan,9);
 // 下方带状区域独立呈现海上铁路段落。
 b+=path('M336 472Q615 509 842 470T1090 458','none','#527775',10,'stroke-dasharray="3 8"');
 for(let delta of [-3,3])b+=path(`M336 ${472+delta}Q615 ${509+delta} 842 ${470+delta}T1090 ${458+delta}`,'none','#3c5352',2);
 b+=path('M348 469 Q255 428 213 460T108 482','none',tan,13);
 b+=use('treeLine',30,467,1.32)+use('treeLine',150,437,.9)+use('treeLine',50,578,1.23)+use('treeLine',220,545,1.1);
 b+=use('treeLine',240,443,.78)+use('tree',366,462,.79)+use('mist',992,516,.66);
 if(night)b+=rect(0,0,1080,600,'#13263c') .replace('fill=', 'opacity=".27" fill=');
 if(night){
  b+=seq(65,j=>dot(420+rand()*540,72+rand()*246,rand()*1.7,'#ecc780'));
  b+=seq(9,j=>dot(445+j*21,154,25,'#fbb438').replace('fill=','opacity=".1" fill='));
  b+=dot(904,139,91,'#eea54f').replace('fill=','opacity=".12" fill=');
 }
 let color=night?'#e56438':red;
 if(i===0)b+=flow('M75 140C128 124 118 219 207 204S286 171 378 180L531 186Q610 180 641 175',403,181,4);
 if(i===1)b+=flow('M643 177Q610 173 549 185L390 180',454,182,180,color)+dot(387,180,11,red,cream,2)+path('M381 180h12','none',cream,4);
 if(i===2)b+=flow('M392 180L531 186Q605 180 642 174Q700 130 776 174L912 193',804,178,5,color);
 if(i===3)b+=flow('M910 197Q975 261 902 358Q865 423 780 478',849,418,140,red,'10 9')+flow('M780 478Q560 505 327 471',494,487,183)+flow('M327 471Q272 430 213 460T109 482',193,469,158);
 if(i===4)b+=flow('M110 474Q251 349 536 296T893 194',494,304,-7,'#196985','12 9')+flow('M890 191L776 174Q700 130 642 174Q600 180 531 186L378 180C286 171 245 203 207 204S128 124 75 140',412,181,182);
 // 单个图标按语义选中，不会从排版坐标推断未知路径。
 b+=mark('forest',79,131,39,use('tree',-22,-6,1.03)+use('birch',22,2,1.1)+path('M-15 3Q-18-17-11-27Q3-43 14-27Q20-14 16 3Z','#97a47c',ink,1.7)+path('M-6-18h2m8 0h2M-7-12Q0-7 7-12','none',ink,2.5));
 b+=mark('gate',201,198,42,tunnel());
 b+=mark('ford',340,178,52,(night?seq(3,j=>path(`M-22 ${-15+j*10}q6-4 12 0t12 0t12 0t12 0`,'none',cream,2)):i===3?tx(0,-13,'水位未知',16,ink,'font-weight="bold"'):''),76,50);
 b+=mark('market',529,170,56,shops(),188,78);
 b+=mark('bridge',707,169,56,bridge(),160,51);
 if(i===2||i===4)b+=path('M637 176Q699 132 779 175','none','#fbf2c5',2.5);
 b+=mark('bath',907,184,47,bathIcon(),198,135);
 b+=mark('flowers',689,61,31,seq(8,j=>g(j*10-35,(j%2)*6,1,use('birch',0,0,.56)+dot(-5,-10,4.6,j%2?'#e19b89':'#f7df99'))),85,32);
 if(night)b+=mark('pier',359,282,32,g(0,0,.83,vessel()),82,42);
 b+=mark('canal',905,338,45,path('M-82-39v33h15v-33M63-39v32h15v-32','#776b54',ink,2)+rect(-92,-48,182,12,'#9c795e',ink,3)+rect(-28,-9,56,18,'#b98558',wood,5)+path('M-8-14 29 14M-34 12H9m-15 4h49','none',wood,2.6),168,52);
 b+=mark('rail',676,474,46,train(),217,46);
 b+=mark('stop',315,465,39,building(0,0,84,.96,'#b66943',29)+path('M-60 0H60m-5 0v-58m-10 0h20','none',ink,3),114,54);
 b+=mark('cottage',117,474,42,cottage(),106,70);
 b+=mark('sky',606,343,37,use('mist',0,0,1)+path('M-21-31q13-6 18 6q6-16 21-11M12-18q7-4 11 2q5-10 12-7','none',lights,2.5),124,43);
 b+=tx(881,556,'海　上　铁　路',16,lights,'letter-spacing="2" opacity=".88"');
 b+=tx(92,38,'林 间 入 口',16,cream,'letter-spacing="4" font-weight="bold" stroke="#324d41" stroke-width="3" paint-order="stroke"');
 return start(night,'全域路线 · '+phases.world[i][0],b);
}
function house(i,selected){
 const via=phases.house[i][3];
 const mark=(id,x,y,z,d,w,h)=>spot(id,x,y,z,d,selected,false,via,w,h);
 const trim='#664535',teal='#2e716f';
 let b=rect(0,0,W,H,'#ece5c8')+rect(0,0,W,H,'url(#hatch)').replace('fill=', 'opacity=".36" fill=');
 for(let j=0;j<15;j++)b+=use('mount',j*83,515,1.3);
 b+=rect(0,507,1080,93,'#b6c7ac')+rect(0,507,1080,93,'url(#waves)');
 b+=use('mist',179,154,1.6)+use('mist',935,115,1.43)+use('mist',93,379,1.31)+use('treeLine',106,517,1.5)+use('treeLine',1022,517,1.5);
 // 横带刻意错开，表示不同的功能范围，带宽不对应层数。
 for(const [y,h,t] of [[38,131,'上 部'],[191,186,'中 段'],[401,144,'下 部']]){
  b+=path(`M88 ${y}H1040M88 ${y+h}H1040`,'none','#435b4d',1.2,'stroke-dasharray="4 7" opacity=".57"');
  b+=path(`M68 ${y}h-8v${h}h8`,'none',ink,1.8)+rect(18,y+h/2-37,35,74,'#f8f0d5','#8d9076',3)+tx(36,y+h/2-5,t[0],20,ink)+tx(36,y+h/2+22,t[2],20,ink);
 }
 function room(x,y,w,h){
   return rect(x,y,w,h,'#fff5d6',trim,1)+rect(x,y+3,w,h*.45,'#e6c996')+rect(x-5,y-5,w+10,7,wood,ink)+rect(x-5,y+h-4,w+10,8,wood,ink)+
   seq(2,j=>rect(x+j*(w-7),y,7,h,'#a95f43',trim))+path(`M${x+12} ${y}v${h}m${w-24} 0v-${h}`,'none',wood);
 }
 b+=room(438,60,303,76)+roof(590,54,354,32)+room(243,220,205,83)+room(470,220,176,95)+room(672,201,183,80)+room(679,327,208,54)+room(267,435,365,91);
 // 井道用断线，表示换乘。
 b+=path('M294 216V167h109v49M288 310v55h125v-55','none',teal,2.5,'stroke-dasharray="7 6"');
 b+=seq(3,j=>rect(256+55*j,231,43,55,'url(#window)',wood))+path('M344 238v54M304 291h80','none',trim,3);
 b+=path('M345 175v30m-6-23 6-8 6 8M365 205v-30m-6 23 6 8 6-8','none',teal,2.5);
 b+=mark('lift',344,293,36,rect(-26,-45,52,43,'#914335',trim)+rect(-20,-39,40,37,'#d59755',trim)+path('M0-39V-3','none',wood,2.5),164,72);
 b+=mark('office',590,125,33,rect(-112,-55,224,33,'url(#window)',trim)+rect(-24,-42,48,33,'#a5422d',wood,6)+rect(-54,-21,108,20,wood,ink)+dot(-44,-33,9,cream,wood)+path('M-44-24v6m74 0 10-18','none',ink,2),250,77);
 b+=mark('tubs',557,298,43,seq(3,j=>path(`M${-29+j*28} -32q-10-9 0-19t0-19`,'none', '#fffce7',6))+rect(-65,-27,130,31,'#b56c47',wood,5)+rect(-62,-26,124,9,'#7db8b7',teal,4)+seq(7,j=>rect(-54+j*18,-15,3,17,trim)),148,84);
 b+=mark('quarters',762,274,29,rect(-67,-62,134,34,'url(#window)',wood)+seq(3,j=>rect(-61+42*j,-21,39,17,j===1?'#ebbc96':'#d2ba8a',wood,5)),148,75);
 b+=mark('feast',783,370,34,rect(-78,-9,156,9,wood,trim)+seq(7,j=>g(22*j-65,-9,1,path('M-10-9q10-14 20 0Z',j%2?red:cream,trim)+path('M-11-9H11L7 0H-7Z','#96ada0',ink))),166,42);
 let machinery=rect(-150,-76,121,74,'#815337',ink)+seq(6,j=>seq(4,k=>rect(-146+j*19,-72+k*17,16,13,'#ac784f',wood)+dot(-138+j*19,-66+k*17,1.7,'#f9da96')));
 machinery+=path('M33-49H73V-76h65v68H73v-17H30','#917462',ink,2)+rect(0,-81,33,70,'#775544',ink)+dot(14,-30,35,'#b9693b',ink,3)+dot(14,-30,24,'#783f31',wood,3)+path('M0-15Q-8-29 7-38L6-26 16-46 27-22 30-31 33-15Z','#ffcc65');
 b+=mark('boiler',450,518,38,machinery,320,90);
 b+=mark('bridge',158,241,33,g(0,0,.78,bridge()),130,48);
 b+=mark('stair',174,387,32,seq(9,j=>rect(-47+j*10,-73+j*8,26,8,'#b58858',trim))+path('M-47-103 57-24M-47-100v27m43 8v24m57 16v20','none',trim,4),108,93);
 b+=mark('pipe',963,244,34,path('M-54 107H-7Q10 107 10 89V-103Q10-118-6-118H-110','none',ink,16)+path('M-54 107H-7Q10 107 10 89V-103Q10-118-6-118H-110','none','#997056',11)+seq(6,j=>rect(0,-91+j*34,20,7,wood,ink)),80,133);
 if(i===0){
  b+=flow('M104 258Q83 336 148 367L223 398 264 460',243,428,57);
  b+=flow('M318 431Q232 403 299 355',277,375,-56,red,'8 7');
  b+=flow('M343 211Q346 129 433 118',395,127,-21,red,'8 7');
  b+=flow('M759 100Q833 114 817 186',819,165,95,red,'8 7');
 }else if(i===1){
  b+=flow('M538 430Q526 402 535 371',534,380,-85,teal,'8 7');
  b+=flow('M606 367Q632 402 609 432',614,419,112,teal,'8 7');
  b+=tx(561,402,'药浴',17,teal,'font-weight="bold"');
  b+=tx(783,445,'备餐 → 上菜',18,ink,'paint-order="stroke" stroke="#fff7db" stroke-width="5"');
 }else{
  b+=flow('M908 335L904 302V140Q904 102 764 105',904,195,-90);
  b+=flow('M466 154Q438 195 459 241V420',459,399,90,'#75446d','8 8');
 }
 return start(false,'油屋相对高差 · '+phases.house[i][0],b);
}
return {world,house};
})();
