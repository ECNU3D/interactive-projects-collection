/**
 * style.ts —— UI 样式｜文档 03 §8.2
 * 极简，不做拟物边框；对话框半透明深色底 + 一条金线；全部渐显渐隐。
 */
export const UI_CSS = `
.tg-ui { font-family: "Source Han Serif SC", "Songti SC", "STSong", "SimSun", serif; color: #f0e8d8;
  -webkit-font-smoothing: antialiased; user-select: none; }
.tg-fade { transition: opacity .45s ease; }

/* HUD：极简方位 + 区域名（常驻 UI 只有这两个，文档 03 §8.2） */
#tg-compass { position: fixed; top: 18px; left: 50%; transform: translateX(-50%);
  font-size: 13px; letter-spacing: .35em; color: rgba(240,232,216,.75); pointer-events: none; z-index: 20; }
#tg-region { position: fixed; top: 44px; left: 50%; transform: translateX(-50%);
  font-size: 22px; letter-spacing: .5em; text-indent: .5em; color: rgba(240,226,188,.95);
  text-shadow: 0 1px 12px rgba(0,0,0,.5); pointer-events: none; z-index: 20; opacity: 0; }
#tg-prompt { position: fixed; left: 50%; bottom: 22%; transform: translateX(-50%);
  font-size: 15px; color: #ffe9b8; letter-spacing: .2em; pointer-events: none; z-index: 20;
  text-shadow: 0 1px 8px rgba(0,0,0,.6); opacity: 0; }
#tg-hint { position: fixed; left: 24px; bottom: 20px; font-size: 12px; color: rgba(240,232,216,.5);
  letter-spacing: .15em; pointer-events: none; z-index: 20; line-height: 1.9; }

#tg-settings a { color: #e8d9a0; margin-right: 24px; font-size: 14px; }
#tg-compass, #tg-prompt, #tg-region, #tg-hint {
  color: #fff0cf; text-shadow: 0 1px 2px #16131a, 0 0 8px #21141a, 0 0 14px #21141a;
}
#tg-hint { font-size: 13px; letter-spacing: .08em; }
#tg-hint::before { content:""; position:absolute; z-index:-1; inset:-60px -80px -20px -24px;
  background: radial-gradient(ellipse at bottom left, #100f16a6, transparent 72%); }
@media (pointer: coarse), (max-width: 660px) { #tg-hint { display: none; } }

/* 固定参考框（晕动症缓解，文档 02 §4.4） */
#tg-frame { position: fixed; inset: 0; pointer-events: none; z-index: 15; display: none;
  border: 22px solid rgba(20,14,30,.35); box-shadow: inset 0 0 0 1px rgba(232,180,85,.25); }

/* 对话框 */
#tg-dialogue { position: fixed; left: 50%; bottom: 6vh; transform: translateX(-50%);
  width: min(760px, 86vw); z-index: 30; opacity: 0; pointer-events: none; }
#tg-dialogue.open { opacity: 1; pointer-events: auto; }
#tg-dlg-speaker { font-size: 15px; color: #e8b455; letter-spacing: .3em; margin-bottom: 8px; }
#tg-dlg-box { background: rgba(18,12,28,.72); border-top: 1px solid rgba(232,180,85,.75);
  padding: 18px 26px 20px; min-height: 74px; backdrop-filter: blur(6px); }
#tg-dlg-text { font-size: 19px; line-height: 1.85; letter-spacing: .06em; }
#tg-dlg-text .quote-mark { color: #e8b455; cursor: pointer; border-bottom: 1px dashed rgba(232,180,85,.6);
  font-size: 12px; margin-left: 6px; vertical-align: super; }
#tg-dlg-next { text-align: right; font-size: 12px; color: rgba(240,232,216,.45); margin-top: 6px; letter-spacing: .2em; }
#tg-topics { margin-top: 10px; display: flex; flex-direction: column; gap: 6px; }
.tg-topic { background: rgba(18,12,28,.6); border-left: 2px solid rgba(232,180,85,.55);
  padding: 9px 18px; font-size: 16px; cursor: pointer; letter-spacing: .08em; transition: background .25s; }
.tg-topic:hover { background: rgba(60,44,20,.75); }
/* 退出按钮（说书用）：线性播放没有话题分支，得给个看得见的出口 */
.tg-dismiss { display: block; margin: 8px 0 0 auto; font-family: inherit;
  background: rgba(18,12,28,.72); color: rgba(240,232,216,.8);
  border: 1px solid rgba(232,180,85,.45); border-radius: 2px;
  padding: 7px 20px; font-size: 13px; letter-spacing: .2em; cursor: pointer;
  transition: background .25s, color .25s; }
.tg-dismiss:hover { background: rgba(60,44,20,.85); color: #ffe9b8; }

/* 考据栏（可折叠右侧栏，默认收起；古籍页面质感，朱笔批注） */
#tg-annotation { position: fixed; right: 0; top: 0; height: 100%; width: 320px; z-index: 25;
  background: linear-gradient(to left, rgba(24,18,14,.92), rgba(24,18,14,.82));
  border-left: 1px solid rgba(232,180,85,.4); padding: 28px 22px;
  transform: translateX(100%); transition: transform .5s ease; overflow-y: auto; }
#tg-annotation.open { transform: translateX(0); }
#tg-annotation h3 { font-size: 17px; color: #e8d9a0; letter-spacing: .3em; margin: 0 0 14px;
  border-bottom: 1px solid rgba(232,180,85,.3); padding-bottom: 10px; }
#tg-annotation .anno-src { color: #c2402f; font-size: 13px; letter-spacing: .1em; margin: 10px 0 4px; } /* 朱笔批注色 */
#tg-annotation .anno-body { font-size: 14px; line-height: 1.9; color: rgba(240,232,216,.85); }
#tg-annotation .anno-self { font-size: 12px; color: #b9a8cf; border: 1px solid rgba(139,111,176,.4);
  padding: 2px 8px; display: inline-block; margin-top: 6px; }
#tg-anno-toggle { position: fixed; right: 18px; top: 50%; z-index: 26; writing-mode: vertical-rl;
  background: rgba(18,12,28,.6); color: #e8d9a0; border: 1px solid rgba(232,180,85,.4);
  font-size: 13px; letter-spacing: .3em; padding: 14px 7px; cursor: pointer; }

/* 设置面板 */
#tg-settings { position: fixed; left: 50%; top: 50%; transform: translate(-50%,-50%);
  width: min(560px, 90vw); max-height: 82vh; overflow-y: auto; z-index: 110; box-sizing: border-box;
  background: rgba(18,12,28,.94); border: 1px solid rgba(232,180,85,.5); padding: 26px 30px; display: none; }
#tg-settings.open { display: block; }
#tg-settings h3 { margin: 0 0 16px; font-size: 18px; letter-spacing: .4em; color: #e8d9a0; }
.tg-set-row { display: flex; justify-content: space-between; align-items: center;
  padding: 8px 0; border-bottom: 1px solid rgba(232,180,85,.12); font-size: 14px; letter-spacing: .1em; }
.tg-set-row select, .tg-set-row input[type=range] { accent-color: #e8b455; background: #241a38; color: #f0e8d8;
  border: 1px solid rgba(232,180,85,.4); font-family: inherit; padding: 3px 8px; font-size: 13px; }
#tg-settings .tg-close { margin-top: 18px; text-align: center; }
#tg-settings button { font-family: inherit; background: rgba(232,180,85,.1); color: #f0e2bc;
  border: 1px solid rgba(232,180,85,.55); padding: 8px 30px; font-size: 14px; letter-spacing: .3em; cursor: pointer; }

/* ── 小地图：右上常驻，右侧挂五层标尺（垂直位置一眼可见） ── */
#tg-minimap { position: fixed; top: 18px; right: 18px; z-index: 22; display: flex; gap: 8px;
  align-items: flex-start; pointer-events: none; }
.tg-mini-plate { position: relative; background: rgba(18,12,28,.62);
  border: 1px solid rgba(232,180,85,.42); backdrop-filter: blur(4px); }
.tg-mini-canvas { display: block; }
.tg-mini-label { position: absolute; left: 0; right: 0; bottom: 0; text-align: center;
  font-size: 11px; letter-spacing: .22em; color: rgba(240,226,188,.92); padding: 4px 0 5px;
  background: linear-gradient(to top, rgba(18,12,28,.85), transparent);
  text-shadow: 0 1px 6px rgba(0,0,0,.7); }
#tg-layer-ruler { display: flex; flex-direction: column; gap: 1px; padding: 4px 0;
  background: rgba(18,12,28,.62); border: 1px solid rgba(232,180,85,.28); backdrop-filter: blur(4px); }
.tg-ruler-row { display: flex; align-items: center; gap: 5px; font-size: 10px; letter-spacing: .12em;
  color: rgba(240,232,216,.42); border-right: 2px solid transparent; padding: 3px 5px 3px 7px; transition: color .3s; }
.tg-ruler-row.on { color: #ffe9b8; border-right-color: #e8b455; }
.tg-ruler-num { color: inherit; opacity: .8; }
.tg-ruler-name { writing-mode: horizontal-tb; }

/* ── 全图（M 键） ── */
#tg-fullmap { position: fixed; inset: 0; z-index: 55; display: flex; align-items: center;
  justify-content: center; opacity: 0; pointer-events: none; transition: opacity .35s ease;
  background: radial-gradient(ellipse at 50% 50%, rgba(36,26,56,.82) 0%, rgba(12,9,20,.93) 70%); }
#tg-fullmap.open { opacity: 1; pointer-events: auto; }
.tg-fullmap-inner { background: rgba(18,12,28,.78); border: 1px solid rgba(232,180,85,.5);
  padding: 22px 26px 18px; max-height: 92vh; overflow-y: auto; }
.tg-fullmap-title { font-size: 17px; letter-spacing: .5em; text-indent: .5em; color: #e8d9a0;
  text-align: center; margin-bottom: 14px; }
.tg-fullmap-lore { text-align: center; font-size: 12px; letter-spacing: .3em;
  color: #e8b455; margin: -6px 0 12px; }
.tg-full-canvas { display: block; margin: 0 auto; }
.tg-fullmap-list { margin-top: 14px; border-top: 1px solid rgba(232,180,85,.2); padding-top: 12px; }
.tg-fm-row { display: flex; gap: 14px; font-size: 12px; line-height: 2; letter-spacing: .1em;
  color: rgba(240,232,216,.45); }
.tg-fm-row.on { color: rgba(240,232,216,.9); }
.tg-fm-layer { flex: 0 0 84px; color: #e8b455; opacity: .75; }
.tg-fm-row.on .tg-fm-layer { opacity: 1; }
.tg-fm-names b { color: #ffe9b8; font-weight: normal; border-bottom: 1px solid rgba(232,180,85,.6); }
.tg-fullmap-foot { margin-top: 12px; text-align: center; font-size: 11px; letter-spacing: .2em;
  color: rgba(240,232,216,.35); }

@media (max-width: 720px) {
  #tg-minimap { top: 12px; right: 12px; transform: scale(.82); transform-origin: top right; }
}

@media (max-width: 600px) {
  #tg-region { top: 21vh; font-size: 17px; }
  #tg-compass { display: none; }
  #tg-minimap { transform: scale(.63); }
  #tg-annotation { box-sizing: border-box; width: 85vw; }
}

.tg-topic, .quote-mark { border: 0; color: inherit; font-family: inherit; text-align: left; }
.tg-topic { border-left: 2px solid rgba(232,180,85,.55); }
.quote-mark { background: none; padding: 0; }
#tg-dlg-next:empty, #tg-topics:empty, .tg-anno-shade, #tg-annotation .tg-panel-close { display: none; }
#tg-annotation { box-sizing: border-box; }
.tg-anno-body:empty::after { content: "此地暂无考据。"; color: #d1c3a7; font-size: 14px; }
.tg-panel-close { min-height: 44px; padding: 0 12px; font-size: 14px; font-family: inherit;
  color: #ffe5af; border: 0; background: transparent; cursor: pointer; }

/* 手机操作区。左右留给拇指，上沿避开摄像头和任务栏。 */
body.touch {
  --radar: clamp(88px, min(28vw,26dvh), 134px);
  --stick: clamp(88px, min(28vw,30dvh), 132px);
  --base: calc(var(--hud-b) + 56px);
  --pad: max(4vw, 14px);
  --panel-height: calc(100dvh - var(--hud-t) - var(--hud-b));
  --ink: linear-gradient(145deg,#242327f0,#111923ed 67%);
  --glaze: linear-gradient(#29272ccf,#141924e0);
  --edge: 1px solid #e6bf79a1;
}
.touch-blocked :is(#tg-actions,#tg-flight,#tg-minimap,#tg-hint,#tg-speedlines,#tg-compass,#tg-region,#tg-prompt) {
  display: none !important;
}
.touch #tg-frame { border-width: 9px; }
.touch #tg-compass, .touch #tg-hint { display: none; }
.touch #tg-region { top: calc(var(--hud-t) + var(--radar) + 58px); font-size: 17px; letter-spacing: .25em;
  white-space: nowrap; text-shadow: 0 1px 2px #000, 0 0 6px #180f08, 0 0 15px #180f08; }
.touch #tg-prompt { display: none; }
.touch #tg-prompt:not(:empty) { display: block; pointer-events: auto; z-index: 41; font-size: 15px;
  max-width: calc(100% - var(--hud-l) - var(--hud-r)); width: max-content; min-height: 46px;
  padding: 8px 18px; background: linear-gradient(120deg,#6c271eee,#883e23f7,#5c251fed);
  border: 1px solid #f1c177; border-radius: 24px; box-shadow: 0 3px 14px #130a0744;
  letter-spacing: .07em; bottom: calc(var(--base) + var(--stick) + 14px); }
.touch #tg-prompt:active { filter: brightness(1.3); }

.touch #tg-minimap { top: var(--hud-t); right: var(--hud-r); transform: none; pointer-events: auto;
  gap: 4px; flex-direction: row-reverse; align-items: center; touch-action: manipulation; }
.touch .tg-mini-plate { width: var(--radar); height: var(--radar); border: var(--edge); border-radius: 50%;
  overflow: hidden; background: radial-gradient(#171a23a8,#131922d4); box-shadow: 0 2px 10px #15101940; }
.touch .tg-mini-canvas { width: 100% !important; height: 100% !important; }
.touch .tg-mini-label { padding: 4px 0 12%; font-size: clamp(10px,2.9vw,12px); color: #fff0c9;
  background: linear-gradient(transparent,#0c1424dc 33%); letter-spacing: 0; }
.touch #tg-layer-ruler { gap: 3px; padding: 4px; border: 0; border-radius: 14px; }
.touch .tg-ruler-row { padding: 0; border: none; line-height: 1.2; letter-spacing: 0; color: #efe8dca8; }
.touch .tg-ruler-row.on { color: #ffcf77; text-shadow: 0 0 7px #e9b756; }
.touch .tg-ruler-name { display: none; }
#tg-actions { display: flex; align-items: center; position: fixed; z-index: 24;
  top: calc(var(--hud-t) + var(--radar) + 9px); right: var(--hud-r);
  background: var(--glaze); border: var(--edge); border-radius: 24px; box-shadow: 0 2px 10px #15101940; }
#tg-actions button { display: block !important; position: static; padding: 0; margin: 0; writing-mode: horizontal-tb;
  font-family: inherit; font-size: 13px; letter-spacing: 0; color: #ffedc4; border: none; border-radius: 22px;
  box-sizing: border-box; background: none; width: clamp(44px,12vw,54px); height: 44px; }
#tg-actions button:first-child { width: clamp(48px,14vw,62px); }
#tg-actions button:active { background: #c997554d; }

/* 双摇杆与飞行键使用独立的 pointer capture，控件间留出拖动画面的空间。 */
.tg-stick, .tg-height { position: fixed; z-index: 40; touch-action: none; border-radius: 50%;
  box-sizing: border-box; border: var(--edge); box-shadow: 0 2px 12px #1c0f103b; }
.tg-stick { display: grid; place-items: center; bottom: var(--base); width: var(--stick); height: var(--stick);
  background: radial-gradient(circle, #1b1c270f 28%,#22232d61 57%,#0e142065);
  outline: 1px solid #ffe1a561; outline-offset: -6px; }
.tg-stick::before, .tg-stick::after { content: ""; position: absolute; width: 7px; height: 7px;
  border: solid #fff0bbde; border-width: 1.5px 1.5px 0 0; transform: rotate(-45deg); top: 11%; }
.tg-stick::after { top: auto; bottom: 11%; transform: rotate(135deg); }
#tg-stick-l { left: max(var(--pad),var(--hud-l)); }
#tg-stick-r { right: max(var(--pad),var(--hud-r)); }
.tg-stick .nub { z-index: 1; display: grid; place-items: center; width: max(42%,42px); aspect-ratio: 1;
  background: linear-gradient(#463526ba,#171c28d9); border: 1px solid #ffe5acab; border-radius: 50%;
  color: #fff0c9; font-size: 12px; transition: translate .13s ease-out; }
.tg-stick.held { border-color: #ffe1a5; }
.tg-stick.held .nub { background: linear-gradient(#977341,#473724ed); transition: none; }
.tg-heights { position: fixed; bottom: var(--hud-b); z-index: 40; left: 50%; transform: translateX(-50%);
  display: flex; align-items: center; gap: 9px; }
.tg-height { position: relative; height: 48px; width: 48px; padding: 0; background: var(--glaze);
  color: #ffe5af; font: 16px "Songti SC","STSong",serif; }
.tg-height[data-key="ShiftLeft"] { width: 68px; border-radius: 25px;
  background: linear-gradient(#63432ceb,#302126e6); letter-spacing: .1em; font-size: 14px; }
.tg-height.lit, .tg-height.held { background: #ad6d31; color: white; border-color: #ffe9b8;
  box-shadow: 0 0 20px #efb25470, inset 0 0 10px #ecb85475; }

@media (orientation: landscape) {
  body.touch { --base: max(var(--hud-b), 6dvh); --pad: min(6vw, 65px); }
  #tg-actions { top: var(--hud-t); right: calc(var(--hud-r) + var(--radar) + 32px); }
  .touch #tg-region { top: calc(var(--hud-t) + 51px); font-size: 16px; }
  .tg-heights { left: auto; transform: none; bottom: var(--base);
    right: calc(max(var(--pad),var(--hud-r)) + var(--stick) + 14px);
    display: grid; grid-template-columns: auto auto; grid-template-rows: repeat(2, auto); gap: 6px; }
  .tg-height[data-key="ShiftLeft"] { grid-column: 1; grid-row: 1 / 3; width: 52px; height: 52px; border-radius: 50%; }
  .touch #tg-prompt:not(:empty) { left: max(var(--pad),var(--hud-l)); transform: none; max-width: 41vw;
    bottom: calc(var(--base) + var(--stick) + 8px); }
}
@media (orientation: landscape) and (max-width: 640px) {
  #tg-actions button { width: 44px; }
  #tg-actions button:first-child { width: 48px; }
}
@media (orientation: landscape) and (max-width: 480px) {
  #tg-actions { top: calc(var(--hud-t) + var(--radar) + 5px); right: var(--hud-r); }
  .touch #tg-prompt:not(:empty) { max-width: 47vw; padding-inline: 10px; }
}
@media (max-height: 360px) {
  .touch #tg-region { display: none; }
}

/* 面板内保留原生滚动和回弹边界，设备横置时地图与名录并排。 */
.touch :is(#tg-dialogue,.tg-fullmap-inner,.tg-fullmap-list,#tg-annotation,#tg-settings) {
  overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #b18b5999 transparent; }
.touch #tg-fullmap { padding: var(--hud-t) var(--hud-r) var(--hud-b) var(--hud-l); }
.touch .tg-fullmap-inner { width: min(100%, 920px); box-sizing: border-box; padding: 0 12px 10px;
  max-height: 100%; background: var(--ink); border: var(--edge); border-radius: 12px; }
.touch .tg-fullmap-head { position: sticky; top: 0; z-index: 1; background: #1f2027;
  display: flex; align-items: center; justify-content: space-between; gap: 3px; min-height: 48px;
  border-bottom: 1px solid #dbba7538; }
.touch .tg-fullmap-title { font-size: 17px; letter-spacing: .16em; text-indent: 0; margin: 0; }
.touch .tg-fullmap-lore { font-size: 12px; letter-spacing: 0; margin: 0; }
.touch .tg-fullmap-list { margin: 0; padding: 6px 0; }
.touch .tg-fm-row { width: 100%; min-height: 44px; gap: 7px; line-height: 1.7; font-size: 13px;
  padding: 5px 2px; letter-spacing: 0; color: #ddd5c8; text-align: left; align-items: center;
  font-family: inherit; border: none; border-bottom: 1px solid #c9a45f1f; background: none; }
.touch .tg-fm-layer { white-space: nowrap; flex-basis: 68px; }
.touch .tg-fm-row.on { background: #bd90462e; }
.touch .tg-fm-row.on .tg-fm-layer { color: #ffc16a; }
.touch .tg-fullmap-foot { color: #cabfae; margin: 2px 0; font-size: 12px; letter-spacing: 0; }
@media (orientation: landscape) and (min-width: 500px) {
  .touch .tg-fullmap-inner { display: grid; column-gap: 12px; height: min(100%,640px);
    grid-template-columns: minmax(0,1fr) 40%; grid-template-rows: auto minmax(0,1fr) auto;
    grid-template-areas: "head head" "map list" "foot list"; }
  .touch .tg-fullmap-head { grid-area: head; }
  .touch .tg-full-canvas { grid-area: map; align-self: center; }
  .touch .tg-fullmap-foot { grid-area: foot; }
  .touch .tg-fullmap-list { grid-area: list; overflow: auto; border: 0; }
}

.touch #tg-dialogue { width: min(760px,calc(100% - var(--hud-l) - var(--hud-r)));
  left: var(--hud-l); right: var(--hud-r); margin: auto; transform: none; bottom: var(--hud-b);
  max-height: min(67dvh,var(--panel-height)); overflow-y: auto; border-radius: 12px;
  border: var(--edge); background: var(--ink); box-shadow: 0 3px 20px #12141c55; }
.touch #tg-dlg-speaker { margin: 0; padding: 12px 16px 0; }
.touch #tg-dlg-speaker:empty { display: none; }
.touch #tg-dlg-box { padding: 12px 16px; min-height: 0; border: 0; backdrop-filter: none; }
.touch #tg-dlg-text { line-height: 1.65; letter-spacing: .04em; }
.touch #tg-dlg-text .quote-mark { color: #ffce79; font-size: 14px; padding: 6px 10px; vertical-align: baseline; }
.touch #tg-dlg-next { color: #e7d6ae; }
.touch #tg-topics { padding: 6px 10px 10px; margin: 0; gap: 5px; }
.touch .tg-topic, .touch .tg-dismiss { font-size: 15px; min-height: 44px; background: #c79d5821;
  border: 1px solid #e4ba6e66; padding: 10px 12px; border-radius: 6px; color: #ffe7b8; }
.touch .tg-dismiss { margin: 10px 12px 10px auto; }
.touch .tg-topic:active, .touch .tg-dismiss:active { background: #c79d5866; }
@media (orientation: landscape) {
  .touch #tg-dialogue { max-height: min(75dvh,var(--panel-height)); }
  .touch #tg-dialogue:has(.tg-topic) { right: auto; max-height: var(--panel-height);
    width: min(380px, calc(49% - var(--hud-l))); }
}
@media (orientation: portrait) and (max-height: 710px) {
  .touch #tg-topics:not(:empty) { display: grid; grid-template-columns: 1fr 1fr; }
  .touch .tg-topic { padding: 8px; }
}
.touch #tg-annotation { width: min(380px,100%); padding: var(--hud-t) max(18px,var(--hud-r)) var(--hud-b) max(18px,var(--hud-l));
  z-index: 60; background: var(--ink); }
.touch #tg-annotation.open + .tg-anno-shade { display: block; position: fixed; inset: 0; z-index: 59; background: #0e121789; }
.touch #tg-annotation h3 { position: sticky; top: calc(-1 * var(--hud-t)); margin-top: calc(-1 * var(--hud-t));
  padding: var(--hud-t) 0 4px; display: flex; align-items: center; justify-content: space-between; background: #222328; }
.touch #tg-annotation .tg-panel-close { display: block; }
.touch #tg-annotation .anno-src { color: #f6997f; }
.touch #tg-annotation .anno-body { font-size: 16px; }
@media (pointer: coarse) {
  #tg-settings { left: var(--hud-l); right: var(--hud-r); top: var(--hud-t); bottom: var(--hud-b); margin: auto;
    transform: none; width: min(520px,calc(100% - var(--hud-l) - var(--hud-r)));
    max-height: calc(100dvh - var(--hud-t) - var(--hud-b)); height: fit-content; padding: 14px 16px 0;
    background: #161a24fa; border-radius: 12px; box-shadow: 0 0 0 100vmax #0d101774; }
  #tg-settings h3 { margin-bottom: 6px; }
  .tg-set-row { min-height: 44px; padding: 5px 0; gap: 12px; letter-spacing: .04em; }
  .tg-set-row select, .tg-set-row input[type=range] { min-width: 84px; min-height: 40px;
    max-width: 48%; background: #212431; border-radius: 5px; padding-inline: 6px; font-size: 16px; }
  #tg-settings .tg-close { position: sticky; bottom: 0; margin: 0; background: #161a24; display: flex;
    justify-content: space-between; align-items: center; padding: 10px 0; }
  #tg-settings button { min-height: 44px; padding: 0 22px; border-radius: 22px; }
  #tg-settings a { display: grid; align-items: center; min-height: 44px; margin: 0; }
}
`;
