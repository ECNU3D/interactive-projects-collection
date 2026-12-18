// Three deterministic, print-size rewards. Draw only when the album asks for one.
export function postcard(i) {
  const paper = document.createElement('canvas')
  paper.width = 1600
  paper.height = 960
  const c = paper.getContext('2d', {willReadFrequently: true, alpha: false})
  c.scale(1.6, 1.6)
  c.lineJoin = c.lineCap = 'round'
  let seed = i + 1729
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const r = (a,b) => a + random()*(b-a)
  const pick = colors => colors[Math.floor(random()*colors.length)]
  const {sin,cos,PI} = Math
  function paint(p,fill,ink,w=1) {
    if (fill) { c.fillStyle = fill; c.fill(p) }
    if (ink) { c.lineWidth = w; c.strokeStyle = ink; c.stroke(p) }
  }
  function path(d,...styles) { paint(new Path2D(d), ...styles) }
  function oval(x,y,a,b,color,angle=0) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x,y,a,b,angle,0,PI*2)
    c.fill()
  }
  function box(x,y,w,h,color) { c.fillStyle = color; c.fillRect(x,y,w,h) }
  function wash(y,h,...colors) {
    const g = c.createLinearGradient(0,y,0,y+h)
    colors.forEach((v,j) => g.addColorStop(j/(colors.length-1),v))
    return g
  }
  function halo(x,y,radius,color) {
    const g = c.createRadialGradient(x,y,0,x,y,radius)
    g.addColorStop(0,color)
    g.addColorStop(1,color.slice(0,7)+'00')
    box(x-radius,y-radius,radius*2,radius*2,g)
  }
  function at(x,y,sx,sy,fn) {
    c.save(); c.translate(x,y); c.scale(sx,sy); fn(); c.restore()
  }
  function crop(d,fn) {
    c.save(); c.clip(new Path2D(d)); fn(); c.restore()
  }
  function arch(x,y,a,h) {
    return 'M'+(x-a)+' '+(y+h)+'v-'+h+'a'+a+' '+a+' 0 0 1 '+(2*a)+' 0v'+h+'Z'
  }
  // Small overlapping pools of pigment and broken strokes at their edges.
  function dab(x,y,a,b,color,n=30) {
    oval(x,y,a*.8,b*.8,color)
    for(let k=0;k<n;k++){
      const t = k*2*PI/n, d = r(.12,.36)
      oval(x+cos(t)*a*.74,y+sin(t)*b*.72,a*d,b*d,color,r(-.28,.28))
    }
  }
  function crown(x,y,s,colors) {
    dab(x,y,s,s*.66,colors[0])
    for(let k=0;k<17;k++){
      const t=r(-PI,PI),d=r(.36,.84)
      const u=x+s*cos(t)*d, v=y+s*(sin(t)*d*.6-.14)
      const lit=v<y-s*.15
      dab(u,v,s*.28,s*.19,colors[lit?1:0]+(lit?'d3':'62'),10)
      for(let j=0;j<23;j++) {
        const a=r(-.26,.26), b=r(-.2,.1)
        oval(u+s*a,v+s*b,s*r(.024,.073),s*r(.012,.033),colors[(lit?1:0)+(b<0?1:0)+(b<-.13 && random()<.4?1:0)],r(-1.4,1.4))
      }
    }
  }
  function garden() {
    const pine = ['#142f2e','#21483c','#376449','#649055']
    const leaf = ['#234f3c','#427641','#73a449','#b5cb56']
    const lime = ['#4d823e','#85ab43','#bdcf56','#f5eb92']
    box(0,0,1000,400,wash(0,205,'#469bc3','#93d8e2','#fff5cb'))
    for(let j=0;j<12;j++) dab(r(305,736),r(88,137),r(26,85),r(9,34),'#fff9df99')
    for(let x=0;x<1050;x+=38) crown(x,r(164,204),r(38,64),lime)
    // Tiled eaves above the weathered ochre plaster.
    box(0,146,1000,265,wash(146,262,'#643735','#c96444','#e38855','#ad4f36'))
    box(0,347,1000,66,'#915b49')
    for(let y=348;y<415;y+=15) {
      box(0,y,1000,1,'#623f36')
      for(let x=y%2*22;x<1000;x+=46) box(x,y,1,15,'#674031')
    }
    for(let k=0;k<2300;k++) oval(r(0,1000),r(152,408),r(.7,8),r(.5,5),pick(['#59283717','#ffcf7419','#7f2e2519']),r(-.7,.7))
    for(const y of [173,343]) {
      box(0,y,1000,8,'#7a4539'); box(0,y-2,1000,7,'#dfae73')
      box(0,y-2,1000,1.5,'#ffe2a0')
    }
    for(const x of [103,208,313,743,848,953]) {
      path(arch(x,252,32,76),'#e6b477','#7c4034')
      path(arch(x,252,25,74),wash(222,103,'#342734','#524042','#2c3c38'),'#7b4736',2)
      for(let j=-17;j<=17;j+=8.5) box(x+j-1,232,2,94,'#97523e')
      for(let j=246;j<322;j+=17) box(x-25,j,50,2,'#bb7750')
      box(x-35,325,70,8,'#6e3b30'); box(x-36,322,72,6,'#efba77')
    }
    box(0,103,1000,45,wash(103,45,'#527264','#224543','#34403a'))
    for(let x=0;x<1000;x+=9) {
      box(x,104,2,39,'#83916c')
      oval(x+1,144,4.3,4.3,'#202e30'); oval(x+1,143,2,2,'#8a8564')
      if (x%18===0) box(x,148,5,11,'#512f2e')
    }
    box(0,148,1000,3,'#442b2b')
    box(0,99,1000,5,'#364838')
    box(0,98,1000,1.5,'#9cb568')
    at(528,305,1,1,()=>{
      path(arch(0,0,144,106),'#e8b978','#723932',3)
      for(let a=0;a<PI;a+=PI/25) {
        const v = r(117,131)
        path('M'+(v*cos(a))+' '+(-v*sin(a))+'L'+(144*cos(a))+' '+(-144*sin(a)),null,'#a97049',1)
      }
      path('M-17 -151H17L12 -107H-12Z','#f4ca84','#ae7042',2)
      for(const x of [-133,133]) {
        box(x-17,-5,34,14,'#b17f54'); box(x-18,-9,36,13,'#f5cc8b')
      }
      path(arch(0,0,119,106),wash(-121,225,'#452d2e','#1a1a26','#343240'),'#ffde94',3)
      for(let a=114;a>=55;a-=12) {
        path(arch(0,-5,a,60+a*.3),null,'#17151cd9',3)
        path(arch(0,-4,a,60+a*.3),null,'#76535680')
        for(const j of [-1,1]) {
          box(j*a-3,-4,6,45+a*.35,'#5f463f')
          box(j*a-4,-6,8,5,'#946750')
        }
      }
      const opening=arch(0,-5,46,52)
      crop(opening,()=>{
        box(-50,-55,100,110,wash(-51,96,'#97d6e4','#fffbd8','#f5efaa'))
        oval(11,26,70,36,'#a3c877')
        oval(-20,38,68,25,'#cecf68')
        for(const j of [-1,1]) crown(j*47,18,26,leaf)
      })
    })
    box(0,392,1000,160,wash(392,155,'#476137','#8f9944','#527233'))
    path('M69 552L403 408L482 347H574L653 408L905 552Z',wash(347,204,'#f5e3a1','#504139','#af9465','#e0c189','#927950'))
    for(let k=0;k<440;k++){
      const y=r(398,551), w=110+(y-390)*2, x=r(526-w,526+w)
      oval(x,y,r(1,27),r(.7,5),pick(['#5a43352a','#f6df893a','#523b3119']))
    }
    for(let k=0;k<52;k++) {
      const x=r(327,680), y=r(421,533)
      oval(x,y,r(4,43),r(1.4,5),'#ffe8a072',-.08)
    }
    for(let k=0;k<130;k++) {
      const x=r(224,847),y=r(429,551),a=r(1,6)
      oval(x,y,a*1.2,a*.53,'#53453088'); oval(x,y-a*.27,a,a*.44,'#d3b887')
    }
    // Forest shadow, trunks with reflected light, layered leaf clusters.
    for(let j of [-1,1]) at(j>0?0:1000,0,j,1,()=>{
      halo(187,320,302,'#15332dcc'); halo(264,495,172,'#18352f83')
      for(let k=0;k<56;k++) dab(r(188,364),r(198,411),r(6,33),r(4,19),'#1c3e3015',11)
      for(let x=5;x<228;x+=49) crown(x,346,r(42,86),leaf)
      for(const [x,y,a] of [[70,396,.71],[246,417,.92],[137,470,1.15]]) at(x,y,a,a,()=>{
        c.rotate(r(-.17,.16))
        const trunk='M-73 0Q-20 -39 -41 -183Q-47 -237 -146 -290L-134 -303Q-86 -276 -50 -283Q-36 -325 -97 -490H-25L5 -288Q38 -334 157 -384L173 -378Q10 -295 15 -199Q26 -53 14 -39L55 -5Z'
        path(trunk,'#293732','#23362d',2)
        crop(trunk,()=>{
          for(let k=0;k<70;k++) {
            const u=r(-64,25),v=r(-470,-9)
            path('M'+u+' '+v+'q16 79 8 144',null,pick(['#b59c6e31','#051c2335','#98905828']),r(1,8))
          }
          path('M21 0Q-13 -212 7 -294L-34 -489',null,'#b9a77069',24)
        })
      })
      for(let x=0;x<296;x+=42) {
        crown(x,r(335,415),r(51,81),leaf)
        crown(x,r(432,493),r(53,91),pine)
      }
      for(let x=0;x<390;x+=58) crown(x,324-x*.68,r(57,87),x<230?pine:leaf)
      for(let x=4;x<399;x+=42) crown(x,65-x*.15,r(49,103),x>324?leaf:pine)
      for(let x=0;x<343;x+=37) crown(x,-15,r(71,129),pine)
      for(let x=7;x<317;x+=45) crown(x,565-x*.15,r(57,94),x<206?pine:leaf)
      for(let k=0;k<200;k++) {
        const x=r(47,300), y=508-x*.23+r(0,101),b=r(5,38)
        const u=r(-29,29)
        path('M'+x+' '+y+'q1 -'+b*.8+' '+u+' -'+b+'q'+(-u*.66)+' '+b*.45+' '+(3-u)+' '+b,pick(['#254534','#628141','#b5bb55','#86ab40']))
        if(k%7===0) oval(x+u,y-b,2,2.5,'#ffd566')
      }
    })
    // Mossy roadside guardian.
    at(658,488,1,1,()=>{
      oval(21,-2,83,13,'#45372383'); oval(3,-4,53,9,'#352f20b0')
      const stone='M-39 -6Q-60 -58 -41 -87C-36 -146 2 -165 29 -126Q43 -104 44 -74Q57 -42 40 -6Q11 6 -39 -6Z'
      path(stone,'#767b4b','#403d31',1.5)
      crop(stone,()=>{
        oval(-21,-80,54,98,'#a1a35d')
        oval(-10,-106,39,44,'#cad07f')
        oval(-16,-109,25,30,'#e2d793')
        path('M-45 -75Q-34 -40 0 -46Q47 -44 44 -82Q32 -50 2 -55Q-28 -51 -45 -75','#656847')
        for(let j=0;j<1090;j++) oval(r(-51,51),r(-150,0),r(.5,4.3),r(.4,3.2),pick(['#44502334','#bfb4592b','#20342739','#f8f5c82a']),r(-1,1))
        for(const j of [-1,1]) at(-4,-95,j,1,()=>{
          path('M8 1Q17 -15 28 0Q15 -23 8 1','#ffffb5')
          path('M8 1Q19 -13 28 1Q16 -4 8 1','#3f412c')
          path('M11 4Q18 0 24 4Q16 3 11 4','#fdeda9')
          path('M1 40Q28 41 43 27Q38 42 1 46','#5d5d39')
        })
        path('M-37 -86Q-7 -70 29 -84Q9 -60 -26 -72Z','#494931')
        path('M-37 -87Q-4 -78 29 -85Q1 -71 -37 -87','#f1eba9')
        oval(-5,-88,9,4,'#7c7940'); oval(-6,-90,9,4,'#e9de9b')
      })
      for(let k=0;k<50;k++) oval(r(-60,52),r(-5,4),r(2,7),r(.6,2.7),pick(['#53592a','#829345','#a38330','#c1bb52']))
    })
    halo(431,75,252,'#fff29944')
    for(let j=0;j<62;j++) {
      const x=r(60,956), y=r(52,536)
      oval(x,y,r(1,5),r(.6,1.9),pick(['#bed354','#faed91','#d8c95a']),r(-1,1))
    }
  }
  function bath() {
    box(0,0,1000,560,wash(0,386,'#101935','#243662','#6e5264','#ee8b4d'))
    for(let k=0;k<162;k++) oval(r(22,982),r(0,223),r(.3,1.1),.72,'#fff1b0cf')
    halo(151,107,147,'#f7ce8a8c')
    oval(151,107,31,31,'#fff3bf')
    for(let k=0;k<28;k++) dab(r(0,1020),r(116,233),r(35,162),r(4,16),'#f3b2a41c')
    for(let k=0;k<15;k++) {
      dab(774+k*14,88-21*sin(k*.42),38+k*3,r(9,27),'#c4abc222')
      dab(794+k*12,85-19*sin(k*.42),32+k*2,r(8,18),'#fae0c01b')
    }
    path('M735 344L757 105H794L812 344Z',wash(97,200,'#58303c','#382237','#181b2b'))
    for(let k=0;k<9;k++) {
      const y=102+23*k
      box(750-k*2,y,49+k*4,6,'#241929')
      box(750-k*2,y,49+k*4,1,'#ce8454')
    }
    box(765,109,3,189,'#9c5e4e')
    halo(494,240,369,'#ff993094')
    const dark='#241828',gold='#f6b150'
    function roof(x,y,w,h) {
      at(x,y,1,1,()=>{
        box(-w*.89,-4,w*1.78,16,'#321628')
        for(let u=-w*.87;u<w*.87;u+=12) {
          box(u,-1,6,11,'#873631'); box(u,6,6,2,'#ef9341')
        }
        for(const side of [-1,1]) at(0,0,side*w,h,()=>{
          path('M-.001 -1H.63Q.82 -.29 1 -.4L.992 -.27Q.93 -.045 .74 .01H-.001Z',wash(-1,1,'#263141','#102b2b','#394c40'))
          path('M0 -.02H.74Q.93 -.055 .996 -.32',null,'#d58d3d',.009)
        })
        for(let a=-1;a<=1;a+=6/w) {
          const d=Math.abs(a)**10
          path('M'+a*w*.644+' -'+(h-2)+'Q'+a*w*.808+' '+(-h*.42)+' '+(a*w)+' '+(-h*.35*d-1),null,'#8d986498',.9)
          oval(a*w,-h*.35*d,2,1.65,'#d59442')
        }
        box(-w*.65,-h-3,w*1.3,7,dark); box(-w*.65,-h-2,w*1.3,2,'#8f8d4c')
        for(const sign of [-1,1]) at(sign*w*.64,-h,sign,1,()=>{
          path('M-6 1C-13 -9 3 -7 0 -14Q13 -9 7 0L16 -6L11 2Z','#b7792e','#fbd277',.9)
        })
      })
    }
    function gallery(x,y,w,h,n) {
      box(x,y,w,h,wash(y,h,'#261522','#81392d','#381724'))
      for(let j=0;j<n;j++) {
        const u=x+w*j/n+3,b=w/n-5
        box(u,y+3,b,h-8,wash(y+3,h-8,'#7e3e2c',pick(['#ffcf5e','#ffe791','#f3a140','#ffce5e']),'#ce622c'))
        for(let a=1;a<4;a++) box(u+a*b/4,y+3,1,h-8,'#603224db')
        for(let t=1;t<5;t++) box(u,y+2+t*(h-8)/5,b,1,'#603224b5')
        box(u-3,y,1.5,h,'#b44924')
        if(j%3===1) halo(u+b*.66,y+h*.5,h*1.8,'#ffb23150')
      }
      box(x-3,y+h-3,w+6,8,dark)
      box(x-3,y+h-10,w+6,3,'#b23723');box(x-3,y+h-10,w+6,1,gold)
      for(let j=x;j<x+w;j+=8) box(j,y+h-10,2,8,'#722027')
    }
    function lamp(x,y,s) {
      at(x,y,s,s,()=>{
        halo(0,0,58,'#ff6723aa')
        box(-6,-22,12,44,'#341821')
        oval(0,0,14,19,'#c1371d')
        oval(-1,0,11,18,'#ff8b29')
        oval(0,0,8,17,'#ffdc6a')
        for(let j=-14;j<16;j+=4) box(-11,j,22,1,'#b53e1e6e')
        halo(0,0,29,'#ffb8476a')
      })
    }
    // Bathhouse watchtower and galleries.
    box(394,65,212,80,'#6c2630')
    gallery(399,66,202,42,8)
    roof(500,70,124,28)
    box(259,154,482,244,wash(158,249,'#511327','#8a242c','#3d1b29'))
    gallery(267,149,466,54,18)
    roof(500,153,277,51)
    gallery(244,224,512,54,20)
    roof(500,224,284,19)
    for(const sign of [-1,1]) at(500,0,sign,1,()=>{
      for(let u=116;u<244;u+=28) {
        box(u,283,11,124,dark)
        box(u,283,3,124,'#963425')
        path('M'+u+' 307l25 -27h-6l-19 17Z','#57212a')
      }
      gallery(147,330,98,38,4)
      roof(196,331,60,21)
      for(let j=0;j<5;j++) lamp(125+27*j,295,.42)
    })
    box(432,215,136,111,'#873129')
    gallery(438,211,124,53,5)
    roof(500,218,102,42)
    halo(500,244,102,'#ffbe41aa')
    box(458,222,84,32,'#a42a23')
    oval(500,238,39,14,'#fb8c2d')
    for(let u=466;u<534;u+=8) box(u,232,6,13,'#ffe788')
    box(391,299,218,110,dark)
    gallery(396,326,208,77,10)
    box(443,325,114,86,wash(330,75,'#572031','#98262f','#231622'))
    for(const s of [-1,1]) at(500,0,s,1,()=>{
      for(let u=0;u<3;u++) {
        box(14+u*14,340,12,42,'#a33b39')
        box(16+u*14,340,2,39,'#c75b3c')
      }
      box(62,315,13,92,'#921b24');box(64,315,3,92,'#d8562d')
      box(63,394,10,7,gold)
      lamp(88,355,.88)
    })
    // Swept karahafu gable.
    path('M351 327C411 335 429 269 500 264C571 269 589 335 649 327L639 341H362Z',wash(265,76,'#efaa43','#834129','#321924'),dark,4)
    for(let s of [-1,1]) at(500,0,s,1,()=>{
      for(let d=0;d<60;d+=5) path('M0 '+(278+d)+'L'+(88-d*1.3)+' 336',null,'#ffcd6080',1)
      const arc='M0 273C61 273 91 341 149 327'
      for(let [color,w] of [[dark,25],['#cf8031',21],['#254032',16],['#6e7945',10],['#23302b',6]]) path(arc,null,color,w)
      for(let k=0;k<27;k++) {
        const v=k/27
        oval(v*149,273+183*v*v-129*v*v*v,1.6,2.6,'#b89b50',.4)
      }
    })
    oval(500,276,12,12,'#9b5f29'); oval(500,276,7,7,'#f7bb58')
    halo(500,310,131,'#ff9a272f')
    // Dark pines and the warm lights of the surrounding town.
    const colors=['#0e1924','#102d2b','#233f30','#756530']
    for(const s of [-1,1]) at(s===1?0:1000,0,s,1,()=>{
      gallery(-4,327,223,66,8); roof(103,328,161,38)
      for(let x=7;x<280;x+=30) crown(x,404,r(51,92),colors)
      path('M61 483Q118 346 58 320Q146 338 167 241L171 242Q141 352 201 314Q148 349 103 489Z','#142125')
      for(let x=0;x<232;x+=45) at(x,0,1,.56,()=>crown(0,r(431,583),r(42,85),colors))
      for(let x=0;x<410;x+=37) crown(x,512,r(53,92),colors)
      path('M0 412Q69 356 127 359T255 412T383 465',null,dark,1.5)
      for(let x=0;x<223;x+=21) lamp(x,412-53*sin(x/81),.35)
    })
    // A bridge rising away into the illuminated entrance.
    const deck='M-57 560Q282 396 500 398Q718 396 1057 560Z'
    path(deck,wash(396,164,'#ffb556','#b55436','#5f2a30'))
    crop(deck,()=>{for(let k=0;k<18;k++) {
      let x=k/18,y=398+x*x*177
      path('M0 '+(y+34)+'Q500 '+(y-34)+' 1000 '+(y+34),null,'#52242c',1.6)
      path('M0 '+(y+36)+'Q500 '+(y-32)+' 1000 '+(y+36),null,'#fea35076',1.3)
    }})
    for(let side of [-1,1]) at(500,0,side,1,()=>{
      path('M56 400Q288 402 545 555L549 572Q298 434 56 400','#562232')
      for(let k=0;k<18;k++){
        const t=k/17,x=59+t*t*358,a=(x-58)/466,y=377-40*a+81*a*a,b=2+t*t*16,h=32+96*t**4
        box(x,y,b,h,'#ae1d25')
        box(x+1,y,b*.28,h,'#ff6442')
      }
      for(let j=0;j<2;j++) {
        const rail=j?'M58 376Q277 356 524 417':'M58 392Q277 380 524 499'
        for(let [color,w] of [['#5b1723',15],['#c62423',12],['#ff6331',5]]) path(rail,null,color,w)
      }
      for(let t of [.18,.43,.74,1]) at(47+t*t*341,369+t**5*24,t*t*.97+.2,t*t*.97+.2,()=>{
        box(-17,0,34,112,'#91212b')
        box(-13,0,20,112,'#d42c24');box(-10,0,5,112,'#f56136')
        box(-19,-12,38,18,dark); box(-18,0,36,2,'#c77a35')
        path('M-16 -13C-26 -28 -4 -34 0 -52C4 -34 26 -28 16 -13Z','#332327','#b78449',1.3)
        path('M-13 -18Q-16 -26 -1 -41Q-9 -27 -9 -19','#a86733')
        box(-2,-70,4,24,dark); lamp(0,-65,.74)
      })
    })
    halo(502,395,145,'#ff9b324a')
    for(let j=0;j<34;j++) {
      const x=r(80,922), y=r(146,477)
      halo(x,y,8,'#ffce4333');oval(x,y,1,1,'#ffed91')
    }
  }
  function train() {
    // Long horizontal clouds built up from thin blue and rose washes.
    box(0,0,1000,560,wash(0,378,'#305c9b','#6086c7','#9496ce','#ffad86','#ffe299'))
    function cloud(x,y,s,h=s) {
      at(x,y,s,h,()=>{
        c.transform(1,sin(x)*.062,-.42,1,0,0)
        for(let k=0;k<35;k++) {
          const a=r(-185,185)
          dab(a,r(-23,13),r(19,81),r(3,19),'#62547732',16)
        }
        for(let [u,v,w,h] of [[-113,-24,73,26],[-68,-43,79,41],[123,-31,68,32],[74,-51,70,45],[15,-66,81,66],[-6,-26,134,47]]) {
          u+=r(-25,25);v+=r(-23,8);h*=r(.83,1.21);w*=r(.87,1.18)
          const color=wash(v-h,h*1.7,'#ffdeafed','#ffb088e8','#b97486d4','#655478bf')
          dab(u,v,w,h,color,48)
          for(let j=0;j<54;j++){
            const a=r(-PI,0),b=r(.67,1.03),f=r(.06,.28)
            oval(u+w*cos(a)*b,v+h*sin(a)*b,w*f,h*f,pick(['#fff0bb2a','#ffe9b525','#f5b68d1c']),r(-.5,.5))
          }
        }
        for(let k=0;k<36;k++) {
          const a=r(-163,163)
          dab(a,r(-18,15),r(27,92),r(2,14),'#67588322',10)
        }
      })
    }
    for(let k=0;k<42;k++) {
      const x=r(0,974), y=r(55,274)
      oval(x,y,r(12,109),r(.5,4),'#f9c3b322',-.06)
    }
    cloud(362,175,.84,.66); cloud(12,278,.98,1.19); cloud(227,291,.68,.47)
    cloud(430,277,1.06,.8); cloud(938,240,1.24,.91); cloud(642,300,.54,.24)
    for(let k=0;k<54;k++) {
      const x=r(0,1000), y=r(290,360)
      dab(x,y,r(32,162),r(2,14),pick(['#493c713e','#eca08e71','#ee95795a','#674f7f53']),12)
    }
    halo(687,328,177,'#ff9c4de8')
    halo(687,328,91,'#ffca65df')
    oval(687,328,24,24,'#fff7c9')
    for(let k=0;k<27;k++) oval(r(272,902),r(320,361),r(28,197),r(.6,3),'#ffdb8685')
    path('M0 350Q76 323 170 344T370 349Q459 332 549 356Q673 378 722 360T878 345Q965 332 1000 337V385H0Z','#716283aa')
    path('M0 356Q118 350 177 359T355 361Q531 352 643 370Q799 345 1000 358V385H0Z','#604f7397')
    // The lonely cottage and its windblown tree.
    at(829,367,1,1,()=>{
      oval(0,-2,115,5,'#393951')
      oval(2,-7,87,8,'#3e4346')
      const trees=['#36314a','#413748','#6b514b','#bc8050']
      for(let x=-73;x<83;x+=17) crown(x,-13,r(7,14),trees)
      path('M22 -9L12 -89L-22 -123L13 -99L16 -128L23 -94L68 -127L27 -84L28 -58L70 -86L29 -49L36 -11Z','#3c2b40')
      for(let [u,v,s] of [[55,-87,35],[7,-95,41],[-20,-121,34],[40,-126,43],[11,-139,51],[23,-111,30]]) {
        at(u,v,1,.76,()=>crown(0,0,s,trees))
      }
      box(-67,-48,68,34,'#6b3c41')
      path('M-73 -45L-50 -69H-6L8 -45Z','#3b3047','#efae70')
      path('M-73 -45L-53 -66L-34 -45V-14H-69Z','#be7550')
      box(-21,-74,6,19,'#372d41')
      for(let x=-62;x<-4;x+=14) {
        box(x,-39,8,14,'#ffc76c');box(x+4,-39,1,14,'#914042')
        halo(x,-34,13,'#ffa85168')
      }
      for(let j=0;j<7;j++) dab(-20+j*4,-78-j*3,5+j,r(3,5),'#ffbbb239',12)
      for(let x=-76;x<74;x+=14) crown(x,-9,r(6,12),trees)
    })
    // Low platform and a two-car tram seen broadside.
    box(74,376,624,4,'#4d3955')
    box(77,375,614,1.5,'#ffda96')
    for(let j of [79,632]) {
      box(j,363,54,1.4,'#ffda96')
      for(let x=j;x<j+55;x+=10) box(x,360,1.5,15,'#ffe2a1')
    }
    box(661,277,1.6,98,'#fbdc9b')
    path('M659 278L674 278L690 289',null,'#f5e39b',1.3)
    halo(689,290,23,'#ffce58ab')
    oval(689,290,3,2,'#fff1ba')
    const plum='#392842'
    box(361,343,41,35,plum)
    for(let side of [1,-1]) at(381,383,side,1,()=>{
      for(let x of [-219,-202,-65,-48]) {
        oval(x,-6,7,7,plum); oval(x,-5,4,4,'#664657')
      }
      for(let x of [-214,-146,-78]) {
        box(x,-56,46,7,'#5f3d4b')
        box(x+2,-57,41,2,'#f8c788')
        for(let t=0;t<8;t++) box(x+t*5,-55,1,4,plum)
      }
      path('M-264 -7L-253 -44Q-250 -53 -238 -53H-10Q-3 -52 -3 -46V-8Z',wash(-55,47,'#ffd38d','#f5ae54','#de5936'),plum,1.6)
      path('M-254 -44Q-251 -53 -238 -53H-10Q-3 -52 -3 -46Z','#86394a',plum)
      box(-244,-51,235,1.5,'#fc9164')
      path('M-259 -23H-4V-9H-263Z','#973942')
      for(let x=-255;x<-8;x+=4) box(x,-21,1.5,10,'#ee7950')
      box(-260,-24,255,2,'#ffc06e')
      box(-264,-10,260,3,plum)
      for(let x=-205;x<-38;x+=16) {
        box(x,-41,15,16,'#ffde91'); box(x+1,-40,13,14,plum)
        box(x+2,-39,11,11,wash(-40,12,'#48354b','#ba7359'))
        if(random()<.6) oval(x+6,-30,2.5,3.5,'#3e2e41')
        box(x,-37,14,.8,'#feb662')
      }
      for(let x of [-225,-26]) {
        box(x,-42,16,34,plum); box(x+1,-41,14,31,'#ed9d48')
        box(x+3,-39,10,13,plum);box(x+3,-23,10,10,'#ffcb63')
      }
      path('M-255 -25L-250 -41H-244V-25ZM-241 -41H-230V-25H-241Z',plum,'#ffce73',1.1)
      oval(-261,-18,3,3,'#fff9b8')
      if(side>0) halo(-261,-18,26,'#ffc172c9')
      halo(-168,-38,86,'#ffb13c2a')
    })
    for(let [x,y,s] of [[242,115,1.1],[278,126,.7],[214,117,.62],[716,200,.6],[729,207,.37]]) at(x,y,s,s,()=>{
      c.rotate(-.23)
      path('M-13 -5Q-5 -5 0 0Q6 -6 14 -4Q3 -3 0 4Q-5 -3 -13 -5','#35304d')
    })
    // Reflect the painted sky and the train in fine, wind-shifted strips.
    box(0,383,1000,170,wash(383,163,'#554e7b','#827093','#665c92','#546eac'))
    const sky = document.createElement('canvas')
    sky.width=1600; sky.height=614
    sky.getContext('2d').drawImage(paper,0,0)
    c.globalAlpha=.62
    for(let y=383;y<548;y+=1.25) {
      const d=y-383, a=1+d*.035
      const dx=sin(y*.36)*a+r(-a,a)
      c.drawImage(sky,30.4,(381-d*.92)*1.6,1539,2,17-2*a+dx,y,966+4*a,1.4)
    }
    c.globalAlpha=1
    for(let j=0;j<830;j++) {
      const x=r(0,1000), y=r(383,547)
      oval(x,y,r(2,34)*(y-244)/263,r(.18,.81),pick(['#ffc38d40','#42427b36','#f7b5aa3c']))
    }
    for(let j=0;j<245;j++) {
      const y=r(385,553),a=24+(y-385)*.53,x=687+r(-a,a)*random()
      oval(x,y,r(1,13),r(.24,.95),pick(['#ffdc8ac7','#fa988570','#ffe5a4be']))
    }
    for(let k=0;k<15;k++) oval(r(60,704),r(379,386),r(4,42),.5,'#ffc979b9')
  }
  const titles = ['风穿过隧道', '华灯初上', '海上的晚霞']
  box(0,0,1000,600,'#fff6df')
  crop('M18 18H982V546H18Z', [garden,bath,train][i])
  c.fillStyle = '#49352a'
  c.font = 'bold 22px KaiTi, "STKaiti", serif'
  ;[...titles[i]].forEach((letter,k)=>c.fillText(letter,30+24*k,580))
  box(29+titles[i].length*24,572,28,1,'#b39c77')
  c.font = '16px KaiTi,"STKaiti",serif'
  c.fillText('千 与 千 寻',838,578)
  at(952,573,1,1,()=>{
    c.rotate(-.067)
    path('M-14 -14H14V14H-14Z','#b84830','#aa4531',1.5)
    path('M-12 -12H12V12H-12ZM-7 -5L6 -8M-8 -1H8M0 -6V8',null,'#fff3c6',1.35)
  })
  // The same warm paper and fine pigment grain across all three paintings.
  const img = c.getImageData(0,0,1600,960), px=img.data
  let fiber=seed|0
  for(let y=0;y<960;y++) {
    const streak = random()-.5, strength=y<875 ? .05 : .035
    for(let x=0;x<1600;x++) {
      fiber=Math.imul(fiber,1664525)+1013904223|0
      const p=4*(x+y*1600), n=((fiber>>>24)+(fiber>>>16&255)-255)*strength+streak
      px[p]+=n; px[p+1]+=n; px[p+2]+=n
    }
  }
  c.putImageData(img,0,0)
  return paper
}
