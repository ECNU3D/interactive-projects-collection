// No account, clipboard or cloud permissions. Web preview draws a mock capsule
// without exposing the App-only geometry API. A real container takes priority.
(() => {
  const host = document.documentElement;
  const params = new URLSearchParams(location.search);
  if (params.get('preview') === '1' && params.get('mobile') === '1') {
    host.style.setProperty('--inset-top', '90px');
  }
  let off, live = false;
  function apply(info) {
    if (!info?.safeArea) return;
    for (const edge of ['top','right','bottom','left']) {
      const px = Number(info.safeArea[edge]);
      if (Number.isFinite(px)) host.style.setProperty('--inset-' + edge, Math.max(px, 0) + 'px');
    }
  }
  async function watch() {
    const api = window.toy;
    if (!api || live) return;
    live = true;
    try { if (await api.isSupport('getContainerState')) apply(await api.getContainerState()) } catch {}
    try { if (await api.isSupport('onContainerChange')) off = api.onContainerChange(apply) } catch {}
  }
  document.getElementById('toy-sdk').addEventListener('load', watch, {once:true});
  window.addEventListener('pagehide', () => {
    if (typeof off === 'function') off();
    live = false;
  });
  window.addEventListener('pageshow', watch);
  watch();
})();
