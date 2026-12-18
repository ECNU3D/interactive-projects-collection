// The Toy host may load before or after the game, or be absent in local preview.
(() => {
  const root = document.documentElement;
  const film = document.getElementById('toy-video');
  let generation = 0, active = false, unsubscribe;

  function watch() {
    const api = window.toy;
    if (active || !api) return;
    active = true;
    const session = ++generation;
    let changed = false;
    function apply(state) {
      if (session !== generation || !state?.safeArea) return;
      for (const side of ['top', 'right', 'bottom', 'left']) {
        const n = Number(state.safeArea[side]);
        if (Number.isFinite(n)) root.style.setProperty('--toy-' + side, Math.max(n, 0) + 'px');
      }
    }
    async function supports(name) {
      return typeof api[name] === 'function' && (!api.isSupport || await api.isSupport(name));
    }
    supports('onContainerChange').then(ok => {
      if (ok && generation === session) {
        unsubscribe = api.onContainerChange(state => { changed = true; apply(state); });
      }
    }).catch(() => {});
    supports('getContainerState').then(async ok => {
      if (ok && generation === session) {
        const state = await api.getContainerState();
        if (!changed) apply(state);
      }
    }).catch(() => {});
  }

  document.getElementById('toy-sdk').addEventListener('load', watch, {once: true});
  addEventListener('pageshow', watch);
  addEventListener('pagehide', () => {
    generation++;
    active = false;
    if (typeof unsubscribe === 'function') unsubscribe();
    unsubscribe = undefined;
  });
  watch();

  film.addEventListener('click', async event => {
    if (!window.toy?.navigate || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    try {
      await window.toy.navigate({type: 'video', id: film.dataset.bvid});
    } catch {
      // Retain the paused game and provide an ordinary link on the next tap.
      film.textContent = '在浏览器回看原视频 ↗';
      film.replaceWith(film.cloneNode(true));
    }
  });
})();
