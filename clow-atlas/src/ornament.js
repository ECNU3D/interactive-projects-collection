const glyph = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.45"/><rect x="14" y="3" width="7" height="7" rx="1.45"/><rect x="3" y="14" width="7" height="7" rx="1.45"/><rect x="14" y="14" width="7" height="7" rx="1.45"/>',
  muted:'<path d="M10.5 5 6 9H3v6h3l4.5 4ZM16 9l6 6m0-6-6 6"/>',
  sound:'<path d="M10.5 5 6 9H3v6h3l4.5 4ZM15 8a5.7 5.7 0 0 1 0 8M18.5 5a10 10 0 0 1 0 14"/>',
  expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  compact:'<path d="M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5"/>',
  drag:'<path d="m3 13 6 8h9l2-9c.5-2.3-2.4-2.7-3-1V9a1.6 1.6 0 0 0-3-.8v-1a1.6 1.6 0 0 0-3-.5V3.8a1.6 1.6 0 0 0-3 0V14l-2.8-3c-1.4-1.3-3.2.1-2.2 2Z"/>',
  mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  chevron:'<path d="m9 4 8 8-8 8"/>',
  double:'<path d="m5 5 7 7-7 7M12 5l7 7-7 7"/>',
  star:'<path d="m12 2.3 3 6.3 6.9.9-5 4.9 1.2 6.9-6.1-3.4-6.1 3.4 1.2-6.9-5-4.9 6.9-.9Z"/>',
  book:'<path d="M12 6.5C9.3 4.6 5.3 4 2 5v14a13 13 0 0 1 10 1 13 13 0 0 1 10-1V5a13 13 0 0 0-10 1.5Zm0 0V20"/>',
  flip:'<path d="M7.5 8V4.4c0-.65.47-1.12 1.15-1.2l6.65-.98c.76-.1 1.2.29 1.2 1.06V8m0 7v5.8q0 1.2-1.2.98l-6.65-1c-.68-.08-1.15-.53-1.15-1.2V16M18.8 9.5c4.8 1.3 4.6 4-1.1 5.2-4.4 1-11 0-13.8-1.48-2.5-1.32-2.1-2.6 1.05-3.62M14.8 12.6l2.9 2.1-2.2 2.7"/>',
  plus:'<path d="M4 12h16M12 4v16"/>',minus:'<path d="M4 12h16"/>',
  reset:'<path d="M4 11a8.2 8.2 0 1 1 1.7 6M3.4 5.4v5.8h5.8"/>',
  close:'<path d="m5 5 14 14M5 19 19 5"/>',
  search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>'
}
export function icon(el,key){
  el.dataset.icon=key
  el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+glyph[key]+'</svg>'
}
export function symbolFor(id){
  const symbols={
    C01:'<path d="M3 23h27c13 0 12-16 3-16-4 0-7 3-7 7M8 29h32c11 0 11-12 5-12-3 0-5 1-5 4M12 35h17c12 0 10 14 3 14-4 0-6-3-6-6M9 17h6c6 0 6-8 2-8"/>',
    C04:'<path d="M28 5C20 17 12 24 12 33a16 16 0 1 0 32 0C44 24 36 17 28 5ZM19 33q1 8 8 9"/>',
    C37:'<path d="M26 5c18 12 8 22 15 20q3-3 1-9c16 24-3 34-13 34S4 38 16 20q-1 8 3 9c-1-10 13-14 7-24ZM25 49c-10-10 4-11 3-22 10 11 8 17 4 22"/>',
    C52:'<path d="m4 40 15-22 5 9L33 9l19 31H4Zm12-4 8-9 7 9m0-13 3 5 4-7m-25 25h30"/>',
    C49:'<path d="M32 6a21 21 0 1 0 16 31A21 21 0 0 1 32 6Z"/><path d="m39 11 2 8 7 2-7 2-2 8-2-8-7-2 7-2Z"/>',
    C50:'<circle cx="28" cy="28" r="13"/>'+Array.from({length:12},(_,j)=>'<path d="M28 3v7" transform="rotate('+j*30+' 28 28)"/>').join('')
  }
  return '<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">'+(symbols[id]||'<path stroke-width="1.2" d="m28 2 6.5 18L54 28l-19.5 8-6.5 18-7-18-19-8 19-8Z M12 12l16 8 16-8-8 16 8 16-16-8-16 8 8-16Z"/><circle cx="28" cy="28" r="3"/>')+'</svg>'
}
// All radii live in the same 600-unit coordinate space. Layers rotate independently.
export function buildSeal(node){
  const xy=(a,r)=>[Math.sin(a*Math.PI/180)*r,-Math.cos(a*Math.PI/180)*r].map(x=>x.toFixed(2)).join(',')
  const line=(a,r,b,q)=>'M'+xy(a,r)+'L'+xy(b,q)
  const circle=(r,w,alpha)=>'<circle r="'+r+'" stroke-width="'+w+'" opacity="'+alpha+'"/>'
  const group=(a,s)=>'<g transform="rotate('+a+')">'+s+'</g>'
  const path=(d,w=.85,alpha=.8)=>'<path d="'+d+'" stroke-width="'+w+'" opacity="'+alpha+'"/>'
  const repeat=(count,fn)=>Array.from({length:count},(_,i)=>fn(i,i*360/count)).join('')
  const star=(r,h)=>'<g transform="translate(0,-'+r+')"><path d="M0 -'+h+'Q0 0 '+h*.73+' 0Q0 0 0 '+h+'Q0 0 -'+h*.73+' 0Q0 0 0 -'+h+'" fill="#fff4c8" stroke-width="1"/></g>'
  const poly=(n,r,delta,skip)=>'M'+Array.from({length:n},(_,j)=>xy(delta+360*j*skip/n,r)).join('L')+'Z'
  function layer(name,content){
    return '<svg class="'+name+'" viewBox="-300 -300 600 600" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">'+content+'</svg>'
  }
  const corona=circle(294,.75,.57)+circle(289.5,1.65,.78)+circle(273,.6,.72)+circle(246,.7,.85)+circle(241,1.35,.85)
    +path(repeat(216,(i,a)=>line(a,288,a,i%9===0?274:i%3===0?279:284)),.75,.72)
    +repeat(12,(i,a)=>group(a,'<path d="M0-302 6-290 0-278-6-290Z" fill="#713b64" stroke-width=".9"/>'+star(290,i%3?6:10)))
  const inner=path(poly(3,238,0,1)+poly(3,238,60,1),1.4,.9)+path(poly(3,232,0,1)+poly(3,232,60,1),.65,.78)
    +circle(201,1.1,.73)+circle(197,.8,.5)+circle(158,1.25,.68)+circle(150,.7,.74)
    +repeat(6,(_,a)=>group(a,'<circle cy="-219" r="13" fill="#412856" stroke-width="1"/><circle cy="-219" r="10.5" stroke-width=".6"/>'+star(219,9)))
    +path(repeat(24,(i,a)=>line(a-7,157,a,i%2?174:194)+line(a,i%2?174:194,a+7,157)),.68,.7)
  const runes=repeat(60,(i,a)=>{
    const marks=['M-3-254V-264L3-258H-3','M0-254V-265M-4-261L0-265 4-261','M-4-264L3-254V-264L-4-254','M-3-264L3-259-3-254ZM3-254V-264','M-4-254V-264L0-258 4-264V-254','M-3-264L0-255 3-264M-3-259H3','M-3-257L1-264 4-257 1-254Z','M0-254V-264M-4-258L4-262','M-3-264V-254L4-259Z']
    return group(a,i%5===0?star(259,6):path(marks[(i*7+Math.floor(i/5))%marks.length],1.05,.93))
  })
  const still=repeat(4,(i,a)=>group(a+45,'<path d="M0-312 8-290 0-268-8-290Z" fill="#633561" stroke="#ffdfa1"/>'+star(290,14)+path('M-18-288Q0-324 18-288M-14-283Q0-258 14-283',.8)))
  node.innerHTML=layer('outer',corona)+layer('rotor',inner)+layer('glyphs',runes)+layer('marks',still)
}

