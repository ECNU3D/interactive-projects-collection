// Safe-area notifications are optional. CSS covers older clients and offline preview.
(() => {
  let off, watching = false;
  function apply({safeArea}={}) {
    if (!safeArea) return;
    for (const edge of ['top','right','bottom','left']) {
      const value = Number(safeArea[edge]);
      if (Number.isFinite(value)) document.documentElement.style.setProperty('--sdk-'+edge, Math.max(0,value)+'px');
    }
  }
  async function watch() {
    const api = window.toy;
    if (!api || watching) return;
    watching = true;
    try {
      if (await api.isSupport('getContainerState')) apply(await api.getContainerState());
    } catch {}
    try {
      if (await api.isSupport('onContainerChange')) off = api.onContainerChange(apply);
    } catch {}
  }
  document.getElementById('toy-sdk').addEventListener('load',watch,{once:true});
  watch();
  addEventListener('pagehide', () => {
    if (typeof off==='function') off();
    watching = false;
  });
  addEventListener('pageshow',e=>{ if (e.persisted) watch(); });
  document.addEventListener('click',async e=>{
    if (!e.target.closest('[data-open="about"]')) return;
    const footer = document.querySelector('#content footer');
    if (!footer) return;
    const details = document.createElement('details');
    details.className = 'toy-license';
    details.innerHTML = '<summary>素材与授权</summary><p class="secondary">画卷局部来自 Wikimedia Commons 公有领域扫描图。纹理来自 Poly Haven 的 CC0 素材。漫游配乐与讲解使用 MiniMax 音频。原创舟曲《汴水行舟》《虹桥夺锦》由浏览器实时演奏。开场插画由 AI 辅助生成。</p>';
    footer.before(details);
    const licenses = await fetch('licenses.json').then(r=>r.json());
    for (const [name,text] of Object.entries(licenses)) {
      const pre = document.createElement('pre');
      pre.textContent = name+'\n\n'+text;
      details.append(pre);
    }
  });
})();
