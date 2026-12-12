// The App reports CSS pixels occupied by its own controls, including the top capsule.
const api = window.toy;
const root = document.documentElement;
function applyInsets({safeArea} = {}) {
  if (!safeArea) return;
  for (const edge of ['top', 'right', 'bottom', 'left']) {
    const inset = Number(safeArea[edge]);
    if (Number.isFinite(inset)) root.style.setProperty('--safe-' + edge, Math.max(0, inset) + 'px');
  }
}
if (api) {
  let off;
  async function watch() {
    try {
      if (await api.isSupport('onContainerChange')) off = api.onContainerChange(applyInsets);
      else if (await api.isSupport('getContainerState')) applyInsets(await api.getContainerState());
    } catch { /* Standalone web players use the device insets supplied by CSS. */ }
  }
  watch();
  window.addEventListener('pagehide',()=>off?.());
  window.addEventListener('pageshow',e=>{if(e.persisted) watch();});
}
const film=document.getElementById('tour-film');
film?.addEventListener('click',e=>{
  if(!api?.navigate) return;
  e.preventDefault();
  api.navigate({type:'video',id:film.dataset.bvid}).catch(()=>window.location.assign(film.href));
});
