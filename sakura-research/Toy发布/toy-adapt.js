/* Toy 容器适配：手机 App 内请求横屏 + 沉浸，并按 SDK 返回的 safeArea 给 body 留白。
   游戏自己的布局函数读取 body 的 padding 来计算可用区域，所以这里只改 padding 然后触发一次 resize。
   Web 端或旧客户端不支持容器能力时什么都不做，沿用游戏原有的布局（竖屏时整体旋转 90°）。 */
(function () {
  var toy = window.toy;
  if (!toy || !toy.isSupport) return;

  var requested = false;
  var last = '';

  function applySafeArea(state) {
    var sa = (state && state.safeArea) || {};
    var pad = [sa.top, sa.right, sa.bottom, sa.left].map(function (v) {
      return (Number(v) || 0) + 'px';
    }).join(' ');
    var key = pad + '|' + (state.viewport ? state.viewport.width + 'x' + state.viewport.height : '');
    if (key === last) return;
    last = key;
    document.body.style.padding = pad;
    window.dispatchEvent(new Event('resize'));
    // 部分机型旋转动画结束后尺寸才稳定，再补一次
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 350);
  }

  function requestLandscape(state) {
    if (requested) return;
    if (state.deviceType !== 'phone' && state.deviceType !== 'tablet') return;
    requested = true;
    if (state.orientation === 'landscape' && state.immersive) return;
    // 手机不支持“横屏 + 非沉浸”的组合，所以横屏时一并开启沉浸
    toy.setContainerMode({ orientation: 'landscape', immersive: true }).catch(function (e) {
      console.warn('[toy-adapt] setContainerMode 调用失败', e);
    });
  }

  toy.isSupport('onContainerChange').then(function (ok) {
    if (!ok) return;
    toy.onContainerChange(function (state) {
      applySafeArea(state);
      requestLandscape(state);
    });
  }).catch(function () {});

  // App 内全屏按钮无效时，改为切换沉浸模式
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest && e.target.closest('[data-a="full"]');
    if (!btn) return;
    toy.isSupport('setContainerMode').then(function (ok) {
      if (!ok) return;
      return toy.getContainerState().then(function (s) {
        if (s.deviceType === 'phone' && s.orientation === 'landscape') return; // 手机横屏必须保持沉浸
        return toy.setContainerMode({ immersive: !s.immersive });
      });
    }).catch(function () {});
  }, true);
})();
