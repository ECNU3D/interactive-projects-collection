// Navigation for the episode guide, dialogue and collection. All actions use
// the existing buttons so a keyboard or swipe follows the normal save flow.
(() => {
 'use strict';
 const app=document.querySelector('#app');
 const find=selector=>app.querySelector(selector);
 const all=selector=>app.querySelectorAll(selector);
 const pages='.pagination .round';

 function hint(text){
  const key=document.createElement('span');
  key.className='journey-keys';
  key.textContent=text;
  find('.head>.row').append(key)
 }

 function neighbour(container,step){
  const current=find(container+' .sel');
  if(!current)return;
  return step<0 ? current.previousElementSibling||current.parentNode.lastElementChild
                : current.nextElementSibling||current.parentNode.firstElementChild
 }

 function chapters(){
  const tabs=find('.chapter-tabs'),strip=document.createElement('div');
  strip.className='journey-route';
  tabs.before(strip);
  strip.append(tabs);
  for(const step of [-1,1]){
   const arrow=document.createElement('button');
   arrow.className='btn journey-chapter';
   arrow.type='button';
   arrow.title=step<0?'上一章':'下一章';
   arrow.setAttribute('aria-label',arrow.title);
   arrow.addEventListener('click',()=>neighbour('.chapter-tabs',step)?.click());
   if(step<0)strip.prepend(arrow);else strip.append(arrow)
  }
  for(const tab of tabs.children){
   const number=tab.dataset.op.split(':')[1].padStart(2,'0');
   tab.style.setProperty('--chapter-scene','url("films/'+number+'.jpg")')
  }
  const label=find('.preview-image .eyebrow');
  if(label)label.textContent=label.textContent.replace(/\s*／\s*/,' · ');
  for(const row of all('.entries .btn')){
   const e=Book.episodes[Number(row.dataset.op.split(':')[1])-1];
   const picture=StoryStage.scenePicture(e),image=document.createElement('img');
   image.loading='lazy';
   image.className='chapter-dish'+(picture.still?' still':'');
   image.alt='';
   image.src=picture.src;
   row.querySelector('b').after(image)
  }
  hint('← → 切章　↑ ↓ 选集')
 }

 function library(){
  for(const lock of all('.locked small'))lock.textContent=lock.textContent.replace(/^通关/,'');
  if(!find(pages))return;
  hint('← → 翻页');
  const gallery=find('.gallery');
  let origin=null;
  // Only take a single, deliberate horizontal swipe. Native scrolling, pinch
  // zoom and taps on dishes still work, including on narrow phone screens.
  gallery.addEventListener('touchstart',event=>{
   origin=event.touches.length===1?event.touches[0]:null
  },{passive:true});
  gallery.addEventListener('touchcancel',()=>{origin=null});
  gallery.addEventListener('touchend',event=>{
   if(!origin)return;
   const touch=event.changedTouches[0],dx=touch.clientX-origin.clientX,dy=touch.clientY-origin.clientY;
   origin=null;
   if(event.touches.length||Math.abs(dx)<Math.max(52,Math.abs(dy)*1.65))return;
   if(event.cancelable)event.preventDefault();
   all(pages)[dx<0?1:0]?.click()
  },{passive:false})
 }

 function mount(view){
  if(view==='list')chapters();
  else if(view==='library')library();
  else if(view==='result'){
   const prize=document.createElement('div');
   prize.className='journey-prize';
   prize.append(...all('.result>.eyebrow,.result>h1,.result>.reward,.result>.loss-summary'));
   find('.result').prepend(prize);
   return
  }
  else if(view==='talk'){
   all('.choice').forEach((choice,index)=>{
    choice.setAttribute('aria-keyshortcuts',String(index+1));
    const mark=choice.querySelector('b');
    if(mark.textContent==='◇')mark.textContent=String(index+1)
   });
   return
  }else if(view!=='awards')return;
  for(const button of all('.tabs .btn,.entries .btn')){
   button.setAttribute('aria-pressed',String(button.classList.contains('sel')))
  }
 }
 // Rotation changes the number of visible episodes and the strip width.
 // Recenter both without moving the page or stealing keyboard focus.
 window.addEventListener('resize',()=>{
  if(document.body.dataset.view!=='list')return;
  for(const item of all('.chapter-tabs .sel,.entries .sel')){
   const parent=item.parentNode;
   if(parent.scrollWidth>parent.clientWidth)parent.scrollLeft=item.offsetLeft-parent.offsetLeft-(parent.clientWidth-item.offsetWidth)/2;
   if(parent.scrollHeight>parent.clientHeight)parent.scrollTop=item.offsetTop-parent.offsetTop-(parent.clientHeight-item.offsetHeight)/2
  }
 });
 document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.repeat||event.altKey||event.metaKey||event.ctrlKey||event.shiftKey||
     event.isComposing||event.target.closest('input,select,textarea,[contenteditable]')||document.querySelector('dialog[open]'))return;
  const {view}=document.body.dataset,key=event.key;
  let action,focus;
  const horizontal=key==='ArrowLeft'||key==='ArrowRight',vertical=key==='ArrowUp'||key==='ArrowDown';
  const step=key==='ArrowLeft'||key==='ArrowUp'?-1:1;
  if(view==='list'&&(horizontal||vertical)){
   const strip=horizontal?'.chapter-tabs':'.entries';
   action=neighbour(strip,step);
   focus=strip+' .sel'
  }else if(view==='library'&&horizontal){
   const index=step===1?1:0;
   action=all(pages)[index];
   focus=pages+':'+(index?'last':'first')+'-child'
  }else if(view==='talk'&&(key==='1'||key==='2'))action=all('.choice')[Number(key)-1];
  if(!action)return;
  event.preventDefault();
  action.click();
  if(focus)find(focus)?.focus({preventScroll:true})
 });
 window.JourneyViews={mount}
})();
