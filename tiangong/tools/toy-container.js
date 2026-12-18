// Only used by the Toy package. Browsers outside the Bilibili app keep their device insets.
(() => {
  const sdk = document.getElementById('toy-sdk');
  const root = document.documentElement;
  let unsubscribe;
  let watching = false;
  function applyInsets({ safeArea } = {}) {
    if (!safeArea) return;
    for (const edge of ['top', 'right', 'bottom', 'left']) {
      const px = Number(safeArea[edge]);
      // Separate SDK and CSS values so a zero-inset preview cannot erase the reserved space.
      if (Number.isFinite(px)) root.style.setProperty('--sdk-' + edge, Math.max(0, px) + 'px');
    }
  }
  async function watch() {
    const api = window.toy;
    if (watching || !api) return;
    watching = true;
    try {
      if (await api.isSupport('getContainerState')) applyInsets(await api.getContainerState());
    } catch { /* Some clients only implement the event. */ }
    try {
      if (await api.isSupport('onContainerChange')) unsubscribe = api.onContainerChange(applyInsets);
    } catch { /* CSS still supplies the safe area on older devices. */ }
  }
  sdk.addEventListener('load', watch, { once: true });
  watch();
  window.addEventListener('pagehide', () => {
    if (typeof unsubscribe === 'function') unsubscribe();
    unsubscribe = undefined;
    watching = false;
  });
  window.addEventListener('pageshow', e => { if (e.persisted) watch(); });

  // Keep attribution inside the game, including when the host disables new windows.
  const credits = document.createElement('dialog');
  credits.id = 'toy-credits';
  credits.setAttribute('aria-labelledby', 'toy-credits-title');
  credits.innerHTML = '<header><h1 id="toy-credits-title">模型来源与许可</h1><button autofocus>关闭</button></header>';
  credits.append(document.getElementById('toy-license').content.cloneNode(true));
  credits.querySelector('button').onclick = () => credits.close();
  credits.addEventListener('click', e => { if (e.target === credits) credits.close(); });
  credits.addEventListener('keydown', e => e.stopPropagation());
  document.body.append(credits);
  document.addEventListener('click', e => {
    if (!e.target.closest?.('#tg-settings a[href="#toy-credits"]')) return;
    e.preventDefault();
    if (credits.open) return;
    credits.showModal();
    credits.scrollTop = 0;
  }, true);

  const film = document.getElementById('toy-film');
  if (!film) return;
  const help = document.createElement('dialog');
  help.id = 'toy-video-help';
  help.setAttribute('aria-label', '观看介绍视频');
  help.innerHTML = '<p>在 B 站搜索以下视频编号</p><strong></strong><button type="button">关闭</button>';
  help.querySelector('strong').textContent = film.dataset.bvid;
  help.querySelector('button').onclick = () => help.close();
  help.addEventListener('keydown', e => e.stopPropagation());
  document.body.append(help);
  async function openFilm() {
    if (window.toy?.navigate) {
      try {
        await window.toy.navigate({ type: 'video', id: film.dataset.bvid });
        return;
      } catch { /* Some hosts have the SDK but do not implement navigation. */ }
    }
    if (!help.open) help.showModal();
  }
  film.addEventListener('click', openFilm);
  // Settings are re-created each time the panel opens. Leave the flight controls unobstructed.
  function connectSettings() {
    const panel = document.getElementById('tg-settings');
    if (!panel) return;
    const addLink = () => {
      panel.querySelector('a[href="#toy-credits"]')?.removeAttribute('target');
      const title = panel.querySelector('h3');
      if (!title || title.querySelector('#toy-film-settings')) return;
      const link = film.cloneNode(true);
      link.id = 'toy-film-settings';
      link.addEventListener('click', openFilm);
      title.append(link);
    };
    new MutationObserver(addLink).observe(panel, { childList: true });
    addLink();
  }
  if (document.readyState === 'complete') connectSettings();
  else window.addEventListener('DOMContentLoaded', connectSettings, { once: true });
})();
