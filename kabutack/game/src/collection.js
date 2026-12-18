import {medals} from './medals.js';
import {streetFilm} from './secretStreet.js';
import {episodeFilm} from './season/hiddenFilm.js';
import {stories,number,cast} from './season/story.js';
import {backdrop} from './season/paint.js';

// Only the unlocked photo album uses stills.
const photo=id=>{
 const url='assets/season/'+id+'.webp';
 return globalThis.peaceFiles?.[url]||url;
};
const $=id=>document.getElementById(id);
export const allFilm=streetFilm.concat(episodeFilm);
const use=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const lock=use('lockIcon'),cup=use('cupIcon'),film=use('filmIcon');
const teams=[
 ['B01','B02','SUP'],['B10','B05','AP717'],['B03','B01S','SKY'],['WORK','B02S','B04'],['B08','B05','B04']
];
const streets=['street','sunset','sky','park','night'];

function medalGrid(save){
 return medals.map(([id,name,rule,get,goal],i)=>{
   const earned=save.badges.includes(id);
   const max=goal||1,value=earned?max:get?Math.min(max,get(save)):0;
   const icon=i>=15&&i<19?film:i>=7&&i<10?'':i<7?use('star'):cup;
   return `<div class="awardLine ${earned?'hasAward':''}" data-medal="${id}">
      <div class="coin color${i%4}">${earned?(icon||use('bolt')):lock}</div>
      <div><b>${name}</b><span>${rule}</span>
       <div class="rankTrack"><i style="width:${100*value/max}%"></i></div>
      </div><small>${earned?'已达成':value+' / '+max}</small>
    </div>`;
 }).join('');
}
function rolls(save){
 const groups=[['商店街','靠近发光的胶片盒就能拾取。',0,5],['剧情冒险','每章藏了两盒。挑战时点一下画面中的胶片盒。',5,13]];
 return groups.map(([name,help,from,to])=>`<h3>${name}　${save.films.filter(id=>from<=id&&id<to).length} / ${to-from}</h3>
  <p>${help}</p><div class="filmGrid">${allFilm.slice(from,to).map((f,j)=>{
    const id=from+j,got=save.films.includes(id);
    const where=f.no?'第 '+number(f.no)+' 集':'商店街';
    return `<button class="roll ${got?'lit':''}" data-roll="${id}" aria-label="${got?'查看照片 '+f.name:'查看线索 '+number(id+1)}">
      ${got?`<img src="${photo(f.no?stories[f.no-1].lead:teams[id][0])}" alt="">`:film}
      <div><span>${got?where:'胶片 '+number(id+1)}</span><b>${got?f.name:'查看线索'}</b></div>
    </button>`;
  }).join('')}</div>`).join('')+
  `<button class="wholeCast" data-roll="13" ${save.films.length===13?'':'disabled'}>${save.films.length===13?cup+' 查看隐藏全家福':lock+' 收齐 13 盒解锁全家福'}</button>`;
}
export function createCollection({save,sound,clearInput,onExit,onSelect}){
 const panel=document.createElement('dialog');
 panel.id='collection';panel.setAttribute('aria-labelledby','bookTitle');
 panel.innerHTML=`<div class="collectTop"><h2 id="bookTitle">我的收藏</h2><button id="hideBook" aria-label="关闭收藏">×</button></div>
   <div class="bookTabs"><button id="medalTab"></button><button id="filmTab"></button></div>
   <div id="bookPage" tabindex="0"></div>`;
 document.body.appendChild(panel);
 const pop=document.createElement('div');pop.id='awardToast';pop.hidden=true;pop.setAttribute('role','status');document.body.appendChild(pop);
 let timer,tab='medals',previous=0;
 const page=$('bookPage');
 function notify(text,isFilm=false){
   clearTimeout(timer);
   pop.innerHTML=(isFilm?film:cup)+`<span>${text}</span>`;pop.hidden=false;
   timer=setTimeout(()=>{pop.hidden=true},2850);
 }
 function showTab(which,restore=0){
   tab=which;
   $('medalTab').innerHTML=cup+' 成就　'+save.badges.length+' / '+medals.length;
   $('filmTab').innerHTML=film+' 隐藏胶片　'+save.films.length+' / 13';
   $('medalTab').setAttribute('aria-pressed',which==='medals');
   $('filmTab').setAttribute('aria-pressed',which==='films');
   page.innerHTML=which==='medals'?`<div class="awardGrid">${medalGrid(save)}</div>`:rolls(save);
   page.scrollTop=restore;
 }
 function flip(i,reveal=false){
   const f=allFilm[i],group=i===13;
   const open=save.films.includes(i)||(group&&save.films.length===13);
   const no=f?.no;
   let content='';
   if(open){
     const s=no?stories[no-1]:null;
     const ids=group?Object.keys(cast):s?[s.partner,s.lead,['B01','B04','B01S','SEA','B08','B10','AP717','B01S'][i-5]].filter((id,k,a)=>a.indexOf(id)===k):teams[i];
     const bg=backdrop(group?'night':no?['sunset','park','stadium','beach','workshop','night','street','snow'][i-5]:streets[i],true);
     content=`<div class="photoCard ${group?'groupShot':''}" style="background-image:url(${bg.toDataURL('image/jpeg',.9)})">
       <div class="castLine">${ids.map(id=>`<img src="${photo(id)}" alt="${cast[id]||cast[id.slice(0,3)]}">`).join('')}</div>
       <b>${group?'全员到齐 · 一起去寻星':f.name}</b>
       <small>${group?'13 / 13　全套纪念':(no?'第 '+number(no)+' 集　'+s.title:'星光商店街')+'　·　胶片编号 '+number(i+1)}</small></div>`;
   }else{
     content=`<div class="reelClue">${film}<strong>胶片 ${number(i+1)}　·　${no?'第 '+(1+Math.floor((no-1)/13))+' 章':'商店街'}</strong>
      <p>${f.clue}</p>
      ${no?reveal?`<b>第 ${number(no)} 集　${stories[no-1].title}</b>`:`<button id="revealNo" data-no="${i}">显示具体集数</button>`:'<b>用鼠标或手指转动视角，走近胶片盒。</b>'}</div>`;
   }
   page.innerHTML=content+`<div class="reelBack"><button id="rollBack" class="stGlass">返回胶片册</button>
    ${no&&no<=save.story.length+1&&(reveal||open)?`<button class="stGold" data-jump="${no}">前往本集</button>`:''}</div>`;
   page.scrollTop=0;$('rollBack').focus({preventScroll:true});
 }
 function open(){
   if(panel.open)return;
   clearInput();sound.pause(true);pop.hidden=true;showTab(tab);
   panel.showModal();$('hideBook').focus({preventScroll:true});
   $('showAwards').classList.remove('fresh');$('stAwards')?.classList.remove('fresh');
 }
 function close(){
   if(!panel.open)return;
   panel.close();sound.pause(false);onExit();page.replaceChildren();
 }
 page.onclick=e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;
   if(b.id==='rollBack')showTab('films',previous);
   else if(b.id==='revealNo')flip(+b.dataset.no,true);
   else if(b.dataset.jump){close();onSelect(+b.dataset.jump)}
   else if(b.dataset.roll!==undefined){previous=page.scrollTop;flip(+b.dataset.roll)}
 };
 $('filmTab').onclick=()=>showTab('films');$('medalTab').onclick=()=>showTab('medals');
 panel.oncancel=e=>{e.preventDefault();close()};$('hideBook').onclick=close;
 $('showAwards').onclick=open;
 return {open,close,notify,get active(){return panel.open},reset(){
    tab='medals';pop.hidden=true;clearTimeout(timer);
    $('showAwards').classList.remove('fresh');$('stAwards')?.classList.remove('fresh');
 }};
}
