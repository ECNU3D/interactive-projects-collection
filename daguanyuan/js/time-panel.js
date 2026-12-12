export function timePanel(clock,onVisibility) {
  const panel=document.getElementById('time-panel'), toggle=document.getElementById('time-btn');
  const range=document.getElementById('hour-control'), play=document.getElementById('clock-play');
  const presets=[...panel.querySelectorAll('[data-hour]')];
  const period=document.getElementById('time-period'), display=document.getElementById('time-display');
  const output=document.getElementById('hour-output');
  let drawnMinute=-1,drawnRunning=null;
  function sync() {
    if(drawnMinute===clock.minute && drawnRunning===clock.running) return;
    drawnMinute=clock.minute;drawnRunning=clock.running;
    display.textContent=output.textContent=clock.time;
    period.textContent=clock.period;range.value=clock.minute;
    range.setAttribute('aria-valuetext',clock.period+' '+clock.time);
    toggle.setAttribute('aria-label','调整园中时辰，'+clock.period+' '+clock.time);
    play.textContent=clock.running?'暂停流转':'继续流转';
    play.setAttribute('aria-pressed',String(clock.running));
    for(const button of presets) {
      const selected=Math.round(Number(button.dataset.hour)*60)===clock.minute;
      button.classList.toggle('preset-active',selected);
      button.setAttribute('aria-pressed',String(selected));
    }
  }
  function open(visible) {
    if(visible===!panel.hidden) return;
    panel.hidden=!visible;toggle.setAttribute('aria-expanded',String(visible));
    onVisibility(visible);
    if(visible) range.focus({preventScroll:true});
    else if(panel.contains(document.activeElement)) toggle.focus({preventScroll:true});
  }
  toggle.addEventListener('click',()=>open(panel.hidden));
  document.getElementById('time-close').addEventListener('click',()=>open(false));
  range.addEventListener('input',()=>{clock.select(Number(range.value)/60);sync();});
  for(const button of presets) button.addEventListener('click',()=>{clock.select(Number(button.dataset.hour));sync();});
  play.addEventListener('click',()=>{clock.running=!clock.running;sync();});
  document.addEventListener('pointerdown',e=>{
    if(!panel.hidden && !panel.contains(e.target) && !toggle.contains(e.target)) open(false);
  });
  sync();
  return {open,sync,get visible(){return !panel.hidden;}};
}
