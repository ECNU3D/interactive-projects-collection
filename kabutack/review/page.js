// Render one shared shell across file:// pages. All media URLs remain
// relative to the current character's folder, including the embedded GLB mirrors.
const reviewRobot=ROBOTS.find(r=>r.code===document.documentElement.dataset.character);
const reviewCharacter=REVIEW_CHARACTERS[reviewRobot.code];
const reviewRoot=reviewCharacter.folder?'../':'';
const reviewLabels=reviewCharacter.labels||{normal:'普通形态',super:'超级形态'};
const reviewMotion=reviewCharacter.change||'变形演示';
const reviewPair=reviewCharacter.pair||'双形态';
const reviewPlay='播放'+reviewMotion.slice(0,2);
const reviewSet=reviewLabels.extra?'三形态':reviewPair;
(() => {
  'use strict';
  // The emblems are drawn at menu scale, so the picker can open immediately
  // without decoding every full-size archive photo.
  const path=(color,d)=>'<path fill="#'+color+'" d="'+d+'"/>';
  const dot=(color,x,y,r)=>'<circle fill="#'+color+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  const mirror=part=>part+'<g transform="translate(46 0) scale(-1 1)">'+part+'</g>';
  const ink='192534',silver='adbed0',snow='f7fafc',red='d72628',gold='ffbe17',blue='1e4295';
  const pupil=(x,y)=>dot(ink,x,y,4.1)+dot(snow,x-1,y-1,1.5);
  const motifs={
    B03:path(red,'M6 20h34v19H6Z')+path(ink,'M10 25h26v11H10Z')+
      path(gold,'m16 29 7-4 7 4v2h-5v4h-4v-4h-5Z')+
      mirror(path(silver,'M11 0h4l7 11h-4Z')+dot('da5d06',12,15,11.5)+dot(gold,12,14,11)+dot(snow,12,14,8)+pupil(15,14)),
    B06:mirror(dot(red,7,23,7)+dot(ink,7,23,4))+
      path('111b23','M11 2h24l4 5v29l-4 5H11l-4-5V7Z')+
      path('42505c','M12 5h22v3H12Zm0 6h22v3H12Zm0 21h22v3H12Z')+
      path(red,'M10 15h26v14H10Z')+
      mirror(dot(snow,17,22,6)+pupil(18,22)+path(ink,'M10 13h13v6l-13-4Z')),
    B07:mirror(dot('45842d',13,13,10.5)+dot('ffe158',13,13,8.5)+dot(ink,16,15,5)+path(silver,'M4 13a9 9 0 0 1 18 0Z'))+
      path('83b828','M2 26Q3 17 23 17t21 9v4Q42 41 23 41T2 30Z')+
      path('182922','M4 27h38Q40 39 23 39T4 27Z')+path(snow,'M8 30h30q-4 7-15 7T8 30Z'),
    B09:mirror(path(ink,'M1 16 18 21 11 29Z'))+
      path(silver,'M20 3 23 0l3 16h-6Z')+
      path('173852','M7 27Q7 9 23 9t16 18l-5 10H12Z')+
      path(gold,'m23 10 1.6 3.5 4 .6-3 2.6.6 4-3.2-2-3.4 2 .7-4-3-2.6 4-.6Z')+
      mirror(dot(gold,11,23,3)+dot(ink,11,23,1.5))+
      path(silver,'M6 27q17-9 34 0l-5 14H11Z')+
      path(ink,'M10 31h26l-4 7H14Z')+mirror(path(snow,'M13 31h5l-2 4Zm6 0h4l-2 4Zm-4 7 3-3 2 3Z')),
    B10:path('d95587','M7 36v-9Q7 8 23 8t16 19v9Z')+
      path('f4e0db','M11 22q12-9 24 0v8l-9 10h-6l-9-10Z')+
      mirror(path('657684','M11 2h3l8 14h-3Z')+dot(gold,12,3,2)+dot(snow,13,15,4)+
        path('bc1727','M12 23q8-3 9 5-6 3-9-5Z'))+
      dot(silver,23,16,7)+path('8c6870','M20 34h6l-3 2Z'),
    REF:path(ink,'M7 11h32l-4 23-7 6H18l-7-6Z')+
      path(silver,'M12 22h22l-2 10-6 5h-6l-6-5Z')+
      path(ink,'M15 29h16v3H15Z')+
      path(blue,'M9 15Q9 3 23 3t14 12Z')+dot('038670',23,8,7)+
      mirror(path(gold,'M0 7l23 5v14L6 20 3 15h5L0 11Z')+path('098166','m9 15 11 2-1 4-7-2Z')),
    SUP:path(ink,'M17 3h12l4 7v26l-4 5H17l-4-5V10Z')+
      path(red,'M19 2h8v31h-8Z')+
      path(silver,'M9 29h28v8H9Z')+path(ink,'M11 31h7v4h-7Zm17 0h7v4h-7Z')+
      mirror(path(red,'m4 14 4-1 6 17H9Z')+dot(silver,6,13,6)+dot(snow,6,13,5)+dot(ink,7,13,3)),
    AP717:path(ink,'M7 37V17l6-6h20l6 6v20Z')+
      path('31b7db','M11 23h24v6L27 40h-8l-8-11Z')+
      path(silver,'M6 20 14 6h18l8 14-17 2Z')+
      path(blue,'M14 7 17 1h12l3 6Z')+dot(gold,23,5,3)+
      path('117767','m18 20 5-4 5 4-5 4Z')+mirror(dot('16627c',16,27,4)+dot(gold,16,27,3)),
    DK:path(red,'M6 39V21l7-8h8V8H10V3h26v5H25v5h8l7 8v18Z')+
      path(silver,'M8 23h30v8H8Z')+path(snow,'M10 18h26l-4 4H14Z')+
      mirror(dot(snow,17,26,6)+pupil(17,26)+dot(ink,6,33,6)+dot(silver,6,33,4))+
      path(ink,'M18 35h10v2H18Z'),
    TJ:path('263349','M7 17 19 11 21 0h4l2 11 12 6-3 19H10Z')+
      mirror(path(silver,'M1 14h22v5L1 17Z')+path(red,'M10 19h12l-5 3h-5Z'))+
      path(silver,'M6 27 23 22l17 5-5 12H11Z')+path(ink,'M12 29h22l-4 8H16Z')+
      mirror(path(snow,'M14 29h5l-2 4Zm6 0h3l-1 3Zm-3 8 3-3 2 3Z')),
    ARENA:path('637387','M17 4h12v30h6v5H11v-5h6Z')+
      path(blue,'M11 3h24v9H11Z')+path(silver,'M20 3h6v33h-6Z')+
      mirror(path('879ab1','M0 14h18v6H5Zm0 14h18v-6H5Z')+path(silver,'M5 16h11v2H7Zm0 10h11v-2H7Z')),
    WORK:path(ink,'M8 16h30v18l-7 6H15l-7-6Z')+
      path(gold,'M3 15h3Q7 2 23 2t17 13h3v5H3Z')+
      path(red,'M21 5h4v4h4v4h-4v4h-4v-4h-4V9h4Z')+
      mirror(dot(snow,16,25,5)+dot(ink,17,25,2.7))+
      path(silver,'M12 36q11-14 22 0l-4 5H16Z')+path(ink,'M18 35h2v4h-2Zm4 0h2v4h-2Zm4 0h2v4h-2Z'),
    EARTH:path('352a50','M7 14 23 6l16 8-2 24-14 3-14-3Z')+
      mirror(path(silver,'M0 5 23 15v5L7 15Zm6 10 11 6-6 3Z')+
        path(gold,'M13 23l8 3-1 3-6-2Z'))+
      path(red,'M23 2l5 13-5 7-5-7Zm-6 31h12l-6 6Z'),
    SKY:path(blue,'M3 5 23 16 43 5l-8 31-12 5-12-5Z')+
      path(gold,'M4 5l19 7 19-7-6 17-13 16-13-16Z')+
      mirror(path(snow,'M1 1 23 11v6L8 12Zm7 16 8 13-5-1Z')+path(ink,'M11 16l11 3-1 6h-5Z'))+
      path(snow,'M20 24h6v9h-6Z'),
    SEA:path('637693','M23 0 44 25 32 35l-9 6-9-6L2 25Z')+
      mirror(path('acbedf','M23 2 3 24l9 4 6-13Z')+path(snow,'M23 4 8 22l5-1Z'))+
      path(snow,'M13 24h20l-4 12-6 3-6-3Z')+
      mirror(path('28385a','M13 24l8 2-3 4-5-2Z'))+dot('627dc7',23,19,5)+dot(snow,22,17,2),
    B01:'<path fill="#de3027" d="M6 3h34l6 7-6 25-17 6L6 35 0 10Z"/><path fill="white" d="M9 10h7l2 7L30 10h9L23 20l15 8-8 3-11-7 1.6 9-7.5-2Z"/>',
    B02:'<path fill="#006b50" d="M6 3h34l6 7-6 25-17 6L6 35 0 10Z"/><path fill="#f7d45d" d="M21.5 8h3v3L39 16v9l-6-5H13l-6 5v-9l14.5-5Z"/><circle cx="16" cy="26.4" r="3.4" fill="#f7d45d"/><circle cx="30" cy="26.4" r="3.4" fill="#f7d45d"/>',
    B04:`<path fill="#43265f" d="M1 19Q3 3 23 2q20 1 22 17L34 33l-11 6-11-6Z"/>
      <path fill="#8e61be" d="M1 19Q3 3 23 2q20 1 22 17l-7-4-5 11-10 4-10-4-5-11Z"/>
      <path fill="#e2e8f4" d="M15 4l8-3 8 3-4 7-4 1-4-1ZM14 28l7 3v4l-5-3ZM32 28l-7 3v4l5-3Z"/>
      <path fill="#291636" d="M9 15q5-3 12 2v9Q10 24 9 15Zm28 0q-5-3-12 2v9q11-2 12-11Z"/>
      <path fill="#ffd553" d="M11 16l10 4v4q-8-1-10-8Zm24 0-10 4v4q8-1 10-8Z"/>
      <path fill="#d92335" d="M10 25Q-4 26 2 39l6-6-3 7q13-2 5-15Zm26 0q14 1 8 14l-6-6 3 7q-13-2-5-15Z"/>`,
    B05:`<path stroke="#1d2229" stroke-width="5" d="m4 12 10 8M11 4l6 10M35 4l-6 10m13-2-10 8"/>
      <path stroke="#ffbc20" stroke-width="6" d="M3 11l1.8 1.2M10.5 3.2l1.1 1.9m22.8 0 1.1-1.9m5.7 9L43 11"/>
      <rect x="11" y="22" width="24" height="19" rx="9" fill="#1d2229"/>
      <path fill="#ffc322" d="M11 31h24v4H11zm4 8h16q-8 5-16 0"/>
      <ellipse cx="23" cy="19" rx="14.5" ry="12.5" fill="#d42122"/>
      <path stroke="#ffc322" stroke-width="3.5" d="m15 9 1.4 2m13.2 0 1.4-2"/>
      <ellipse cx="23" cy="11.2" rx="2.7" ry="2.1" fill="#007576" stroke="#1d2229" stroke-width="1.1"/>
      <g fill="#fff" stroke="#1d2229" stroke-width="1.5"><ellipse cx="17.4" cy="20" rx="5.4" ry="6.2"/><ellipse cx="28.6" cy="20" rx="5.4" ry="6.2"/></g>
      <g fill="#1d2229"><ellipse cx="19" cy="19" rx="2.6" ry="3.6"/><ellipse cx="27" cy="19" rx="2.6" ry="3.6"/></g>
      <path fill="white" d="M18 16h2v2h-2zm8 0h2v2h-2zm-7 11h3v3h-2zm5 0h3l-1 3h-2z"/>`,
    B08:`<path fill="#153578" d="M16 2h14l5 5Q46 9 46 21q0 7-8 13l-8 6H16l-8-6Q0 28 0 21 0 9 11 7Z"/>
      <path fill="#ffd24b" d="M11 11Q3 13 3 21q0 5 8 11ZM35 11q8 2 8 10 0 5-8 11Z"/>
      <path fill="#204fb9" d="M12 6h22l4 6-4 16-11 3-11-3-4-16Z"/>
      <path fill="#ffd24b" d="M11 7q12 3 24 0-9 10-9 20h-6q0-10-9-20Z"/>
      <path fill="white" d="M12 14q4 4 5 9-6 1-5-9ZM34 14q-4 4-5 9 6 1 5-9ZM14 28h4l-1 7ZM32 28h-4l1 7Z"/>`
  };
  function badge(code){
    return '<svg class="logo" viewBox="0 0 46 42" aria-hidden="true">'+motifs[code]+'</svg>';
  }
  const menu=ROBOTS.filter(r=>REVIEW_CHARACTERS[r.code]).map(r=>{
    const href=reviewRoot+REVIEW_CHARACTERS[r.code].folder+'index.html';
    return '<a href="'+href+'"'+(r===reviewRobot?' aria-current="page"':'')+'>'+badge(r.code)+r.name+'<small>'+r.code+'</small></a>';
  }).join('');
  const numbered=Object.entries(reviewLabels);
  const titles=reviewCharacter.poses?['START','FINISH']:reviewRobot.code==='REF'?['BLUE','RED']:
    reviewRobot.code==='B03'?['NORMAL','FLIGHT','COMBINED']:reviewRobot.code==='B06'?['NORMAL','WHEEL','SUPER']:
    reviewRobot.code==='EARTH'?['SOLO','COMBINED']:['NORMAL','SUPER'];
  const tabs=numbered.map(([id,label])=>'<button data-mode="'+id+'" aria-pressed="false">'+label+'</button>').join('');
  const panes=numbered.map(([id,label],i)=>`
      <section class="pane" id="${id}" aria-label="${label}" hidden>
        <div class="viewport" tabindex="0" aria-label="${label}三维视图"></div>
        <div class="label"><span>0${i+1} <em></em> ${titles[i]}</span><h2>${label}</h2></div>
        <img class="still" alt="${label}渲染图" hidden>
        <div class="loading">载入${label}…</div>
        <div class="meta"></div>
      </section>`).join('');
  const files=numbered.map(([id,label])=>'<a href="models/'+id+'.glb" download>'+label+' · GLB <svg><use href="#down"/></svg></a>').join('');
  const overview='<a class="overview" href="'+reviewRoot+'all/index.html#'+reviewRobot.code+'"><svg><use href="#cube"/></svg>模型总览</a>';
  document.body.classList.toggle('third-mode',!!reviewLabels.extra);
  document.body.insertAdjacentHTML('beforeend',`
  <svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true">
    <symbol id="ref" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.4"/><circle cx="9" cy="9" r="1.5"/><path d="m3 17 4-3.6 3 2.6 5-6 6 6"/></symbol>
    <symbol id="dialog" viewBox="0 0 24 24"><path d="M8 17.5H5A2 2 0 0 1 3 15.5v-10a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-6L8 21Z"/><path d="M8 8.5h8M8 12.5h5"/></symbol>
    <symbol id="both" viewBox="0 0 24 24"><rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="M12 4v16"/></symbol>
    <symbol id="compare" viewBox="0 0 24 24"><path d="M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm7-3v20M6 15l3-3M6 11l3-3M15 10h3m-3 4h3"/></symbol>
    <symbol id="cube" viewBox="0 0 24 24"><path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/></symbol>
    <symbol id="minus" viewBox="0 0 24 24"><path d="M5 12h14"/></symbol>
    <symbol id="plus" viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></symbol>
    <symbol id="reset" viewBox="0 0 24 24"><path d="M3.5 9.5A8.6 8.6 0 1 1 5 17M3 4v6h6"/></symbol>
    <symbol id="expand" viewBox="0 0 24 24"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/></symbol>
    <symbol id="close" viewBox="0 0 24 24"><path d="m5 5 14 14M5 19 19 5"/></symbol>
    <symbol id="down" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></symbol>
    <symbol id="camera" viewBox="0 0 24 24"><path d="M3 6.5h4L9.5 3h5L17 6.5h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1Z"/><circle cx="12" cy="12.5" r="4"/></symbol>
    <symbol id="sync" viewBox="0 0 24 24"><path d="m9 15 6-6M7 15l-1 1a4 4 0 0 0 6 5l3-3c1.6-1.5 1.7-3.9.4-5.4M17 9l1-1a4 4 0 0 0-6-5L9 6C7.4 7.5 7.3 9.9 8.6 11.4"/></symbol>
    <symbol id="move" viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 1 1.5 5M4 6v6h6"/><circle cx="12" cy="12" r="1"/></symbol>
    <symbol id="mouse" viewBox="0 0 24 24"><rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/></symbol>
    <symbol id="external" viewBox="0 0 24 24"><path d="M6 18 18 6M6 6h12v12"/></symbol>
    <symbol id="soundWaves" viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/></symbol>
    <symbol id="soundOff" viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/></symbol>
    <symbol id="musicNotes" viewBox="0 0 24 24"><path d="M8 17V6l12-3v11M8 10l12-3"/><ellipse cx="5" cy="17.5" rx="3" ry="2.5"/><ellipse cx="17" cy="14.5" rx="3" ry="2.5"/></symbol>
    <symbol id="musicOff" viewBox="0 0 24 24"><path d="m3 3 18 18M8 8v9m3-12 9-2v11m-9-5 9-2"/><ellipse cx="5" cy="17.5" rx="3" ry="2.5"/></symbol>
    <symbol id="play" viewBox="0 0 24 24"><path d="M6 4.7A1.5 1.5 0 0 1 8.3 3.4l12 7.3a1.5 1.5 0 0 1 0 2.6l-12 7.3A1.5 1.5 0 0 1 6 19.3Z" stroke="none" fill="currentColor"/></symbol>
    <symbol id="pause" viewBox="0 0 24 24"><path d="M7.5 5v14M16.5 5v14" stroke-width="4"/></symbol>
    <symbol id="reverse" viewBox="0 0 24 24"><path d="m10 5-7 7 7 7M20 5l-7 7 7 7"/></symbol>
    <symbol id="step" viewBox="0 0 24 24"><path d="M5 5v14l11-7zM19 5v14"/></symbol>
    <symbol id="joint" viewBox="0 0 24 24"><circle cx="5.3" cy="18.7" r="2.8"/><circle cx="8.5" cy="6.3" r="3.3"/><circle cx="19" cy="13" r="2.7"/><path d="M6 16 7.7 9.5M11.3 8l5.4 3.5"/></symbol>
    <symbol id="chevron" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>
  </svg>
  <header>
    <div class="identity">
      <details id="characters">
        <summary title="切换角色" aria-label="切换角色，当前为 ${reviewRobot.name}">
          <h1>${badge(reviewRobot.code)}${reviewRobot.name}<svg class="drop"><use href="#chevron"/></svg></h1>
        </summary>
        <div class="character-menu" aria-label="已建模角色">${overview}${menu}</div>
      </details>
      ${overview}
    </div>
    <nav>
      <a href="${reviewRoot}../index.html#${reviewRobot.code}" aria-label="参考图库" title="查看完整图库"><svg><use href="#ref"/></svg><span>参考图库</span></a>
      <button id="files" aria-label="模型文件" title="下载模型与渲染图"><svg><use href="#down"/></svg><span>模型文件</span></button>
      <button id="feedback" class="dark"><svg><use href="#dialog"/></svg>审核意见<i hidden></i></button>
    </nav>
  </header>
  <main>
    <section class="switches" aria-label="显示方式">
      <div class="tabs" role="group" aria-label="形态选择">
        <button data-mode="change" aria-pressed="true"><svg><use href="#play"/></svg>${reviewMotion}</button>
        <button data-mode="both" aria-pressed="false"><svg><use href="#both"/></svg>${reviewLabels.extra?'首尾对比':reviewPair}</button>
        ${tabs}
      </div>
      <div class="toggles">
        <button id="music" aria-pressed="true" aria-label="背景音乐" title="关闭背景音乐"><svg><use href="#musicNotes"/></svg><span>音乐</span></button>
        <button id="sound" aria-pressed="true" aria-label="机械音效" title="关闭机械音效"><svg><use href="#soundWaves"/></svg><span>音效</span></button>
        <button id="rig" aria-pressed="false" aria-label="显示骨架" title="显示骨架" disabled><svg><use href="#joint"/></svg><span>显示骨架</span></button>
        <button id="render" title="查看 Blender 渲染图" aria-pressed="false" hidden><svg><use href="#camera"/></svg><span>渲染图</span></button>
        <button id="match" aria-pressed="false" title="原图对照" aria-label="原图对照" hidden><svg><use href="#compare"/></svg>原图对照</button>
      </div>
    </section>
    <div id="stage">
      <section class="pane" id="change" aria-label="${reviewMotion}">
        <div class="viewport" tabindex="0" aria-label="${reviewRobot.name}${reviewMotion}三维视图"></div>
        <video id="film" controls playsinline preload="none" aria-label="动画渲染视频" hidden></video>
        <div class="sequence">
          <div class="label"><span>${reviewRobot.code} <em></em> ${reviewCharacter.poses?'MOTION':reviewRobot.code==='REF'?'UNIFORM':'TRANSFORM'}</span><h2>${reviewCharacter.title||'超级变换形态'}</h2></div>
          <div id="steps" role="group" aria-label="动画阶段"></div>
          <label class="step-picker">
            <select id="stepChoice" aria-label="动画阶段"></select>
            <svg><use href="#chevron"/></svg>
          </label>
        </div>
        <div class="loading">载入动画…</div>
      </section>
      ${panes}
      <section id="photo" class="pane" aria-label="原图" hidden>
        <img id="original" alt="参考原图">
        <div class="label"><span>REF <em></em> PHOTO</span><h2>参考原图</h2></div>
        <div class="meta"><select id="photoKind" aria-label="选择参考照片"></select><a id="raw" target="_blank" rel="noopener">放大原图<svg><use href="#external"/></svg></a></div>
      </section>
      <button id="lock" aria-pressed="true" title="联动旋转和缩放" aria-label="联动视角" hidden><svg><use href="#sync"/></svg></button>
    </div>
    <div class="legend"><svg><use href="#mouse"/></svg><span id="tip">拖动旋转　·　滚轮缩放　·　右键平移</span></div>
    <div id="transport" role="group" aria-label="动画控制">
      <button id="togglePlay" title="${reviewPlay}（空格）" disabled><svg><use href="#play"/></svg><span>${reviewPlay}</span></button>
      <button id="backwards" title="反向播放" aria-label="反向播放" aria-pressed="false" disabled><svg><use href="#reverse"/></svg><span>倒放</span></button>
      <div class="frame-step">
        <button id="prevFrame" title="上一帧" aria-label="上一帧" disabled><svg><use href="#step"/></svg></button>
        <button id="nextFrame" title="下一帧" aria-label="下一帧" disabled><svg><use href="#step"/></svg></button>
      </div>
      <div class="scrub">
        <div class="track" aria-hidden="true"><div id="markers"></div><i></i></div>
        <input type="range" id="seek" aria-label="动画进度" min="0" max="1" value="0" step="any" disabled>
      </div>
      <div class="readout"><time id="elapsed">00.00</time> / <time id="length">00.00</time></div>
      <label class="rate">
        <select id="speed" aria-label="播放速度" title="播放速度">
          <option value="0.25">0.25×</option>
          <option value="0.5">0.5×</option>
          <option value="1" selected>1×</option>
        </select>
        <svg><use href="#chevron"/></svg>
      </label>
    </div>
  </main>
  <footer>
    <div id="angles" role="group" aria-label="观察角度"></div>
    <div class="controls">
      <button data-scale="-.15" aria-label="缩小" title="缩小"><svg><use href="#minus"/></svg></button><button id="percent" title="恢复原始缩放">100%</button>
      <button data-scale=".15" aria-label="放大" title="放大"><svg><use href="#plus"/></svg></button>
      <b></b>
      <button id="home" title="重置视图" aria-label="重置视图"><svg><use href="#reset"/></svg></button>
      <button id="screen" title="全屏" aria-label="全屏"><svg><use href="#expand"/></svg></button>
    </div>
  </footer>
  <dialog id="drawer">
    <div class="bar"><h2>${reviewRobot.name} · 审核意见</h2><button data-close aria-label="关闭"><svg><use href="#close"/></svg></button></div>
    <div id="forms"></div>
    <p id="saveState">意见保存在当前浏览器，可导出后发回对话。</p>
    <button id="save" class="dark"><svg><use href="#down"/></svg>导出审核意见</button>
  </dialog>
  <dialog id="links">
    <div class="bar"><h2>${reviewRobot.name} · 模型文件</h2><button data-close aria-label="关闭"><svg><use href="#close"/></svg></button></div>
    <a href="${reviewRoot}${reviewCharacter.blend}.blend" download>骨架与动画 · Blender 工程 <svg><use href="#down"/></svg></a>
    <a href="models/change.glb" download>${reviewMotion} · GLB <svg><use href="#down"/></svg></a>
    ${reviewRobot.code==='B01'?'<a href="stills/arms-comparison.jpg" target="_blank" rel="noopener">双形态肩臂 · 修改前后对比 <svg><use href="#external"/></svg></a>':''}
    <a href="motion.mp4" target="_blank" rel="noopener">${reviewMotion} · MP4 <svg><use href="#external"/></svg></a>
    <a href="${reviewRoot}${reviewCharacter.blend}_pair.blend" download>${reviewPair}同框 · Blender 工程 <svg><use href="#down"/></svg></a>
    ${files}
    <a href="stills/pair.png" target="_blank" rel="noopener">${reviewPair} · 同比例渲染图 <svg><use href="#external"/></svg></a>
    <p>Blender 工程包含骨架和动画。两个视图分别适配窗口高度，打开同框渲染图可比较相对尺寸。</p>
  </dialog>
  `);
})();
