/* ===== original art: dojo and fighters ===== */
const GLYPH={
 fire:'<path fill="#ff7a2f" d="M17 2c1 6 9 9 9 18a10 10 0 0 1-20 0c0-4 2-7 4-9 0 3 1 4 3 5-1-6 1-10 4-14z"/><path fill="#ffd45e" d="M16 17c2 3 5 5 5 8a5 5 0 0 1-10 0c0-3 3-5 5-8z"/>',
 water:'<path fill="#3aa0f5" d="M16 2C11 10 6 15 6 21a10 10 0 0 0 20 0c0-6-5-11-10-19z"/><path fill="none" stroke="#e8f7ff" stroke-width="2.4" stroke-linecap="round" d="M10 21c2-2.5 4-2.5 6 0s4 2.5 6 0"/>',
 snow:'<g stroke="#e8f7ff" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M16 3v26M4.700 9.500l22.600 13M4.700 22.500l22.600-13"/><path d="M12 5l4 4 4-4M12 27l4-4 4 4M4 15l6-1.500L8.500 8M28 17l-6 1.500 1.500 5.500M8.500 24L10 18.500 4 17M23.500 8L22 13.500l6 1.500"/></g>'
};
const glyph=e=>`<svg viewBox="0 0 32 32" aria-hidden="true">${GLYPH[e]}</svg>`;

/* the background is a picture: replace assets/dojo.webp (16:9) to change it */
const dojoBG=()=>'<img class="dojo" src="assets/dojo.webp" alt="" draggable="false">';

const INK='#160d14';
const O=`stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
/* one penguin for everybody: colour is the only thing that changes */
const PENGUINS={red:'#e2483f',orange:'#f5862c',yellow:'#f6c63a',green:'#46ab52',teal:'#25aba4',blue:'#3f86e8',purple:'#8f5bd0',pink:'#f07fb0',brown:'#9a6540',lime:'#a5cf3c'};
const SENSEI='#6f7694';                       /* only Sensei wears this one */
const CREAM='#fff6e0',ORANGE='#ffa52e',ORANGE_LOW='#e37d1c';
const BEAK='M87 113Q90 98 112 98Q138 98 156 103Q172 107 171 118Q170 128 154 130Q132 135 112 133Q88 130 87 113Z';       /* belly; beak and feet */
/* faces: both eyes are one white shape, and that shape squashes and stretches to show the mood; the closed beak
   gets a mouth line only when attacking, hit or winning. CSS shows one of each at a time */
const SMALL='transform="translate(108 88) scale(.72) translate(-118 -94)"';
const eye=(cls,d,inner)=>`<g class="ex ex-${cls}"><g ${SMALL}><path d="${d}" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>${inner}</g></g>`;
/* tall pupils, low beside the beak and turned toward the opponent */
const pupils=(ry,...p)=>`<g class="look" fill="${INK}">${p.map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="6" ry="${ry}"/>`).join('')}</g>`;
const line=(cls,d)=>`<path class="${cls}" d="${d}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
/* closed eyes are plain lines, never a sliver of white */
const SHUT=line('','M81 86q12 9 24 0')+line('','M114 86q12 9 24 0');
const FACE=`<g class="ex ex-open"><g class="lid">${eye('w','M118 64C110 54 77 54 77 84Q79 108 96 124H146Q159 106 160 84C160 54 126 54 118 64Z',pupils(10,[116,93],[142,93]))}</g><g class="lidline">${SHUT}</g></g>
  ${eye('fierce','M73 67Q97 70 118 85Q139 70 163 67Q165 100 146 124H96Q74 102 73 67Z',pupils(7,[112,97],[138,96]))}
  ${eye('ko','M116 68C108 44 70 50 73 84Q76 108 96 124H146Q158 106 158 88C157 68 128 62 116 68Z',line('','M86 74l16 16m0-16l-16 16M131 80l13 13m0-13l-13 13'))}
  <g class="ex ex-joy">${line('','M81 91q12-21 24 0')}${line('','M114 91q12-21 24 0')}</g>
  <g class="ex ex-shut">${SHUT}</g>
  <g class="beak"><path d="${BEAK}" fill="${ORANGE}"/><path d="M87 115Q108 125 138 122Q160 121 172 113Q172 128 154 130Q132 135 112 133Q88 130 87 115Z" fill="${ORANGE_LOW}"/>
   <path d="M104 106Q124 103 146 107" fill="none" stroke="#ffd291" stroke-width="5" stroke-linecap="round"/><path d="${BEAK}" fill="none" ${O}/>
   ${line('m-fierce','M156 120Q136 111 116 121')}${line('m-hurt','M156 118q-7-6-14 0t-14 0-14 0')}${line('m-joy','M157 114Q136 131 113 112')}</g>`;
/* head and body are one piece: a rounded cone that widens into the body. Light comes from the front, so the
   back edge, the underside and anything below the beak or belt fall into shadow */
const CONE='M103 34C130 34 145 62 148 94C151 124 164 150 164 188C164 224 140 240 102 240C62 240 40 224 40 188C40 150 53 124 57 94C61 62 76 34 103 34Z';
const BELLY='M116 140C138 154 148 230 106 233C64 232 66 158 86 140Q101 134 116 140Z';
/* each colour gets its own richer, darker shadow instead of a grey film */
const dark=c=>'#'+[[1,.83],[3,.74],[5,.85]].map(([i,k])=>Math.round(parseInt(c.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
let torsoN=0;
const torso=c=>{const id='to'+(++torsoN),under='<ellipse cx="127" cy="127" rx="32" ry="15"/><path d="M30 198Q100 219 174 198V250H30Z"/>';
  return `<clipPath id="${id}"><path d="${CONE}"/></clipPath><clipPath id="${id}b"><path d="${BELLY}"/></clipPath><path d="${CONE}" fill="${c}"/>
    <g clip-path="url(#${id})"><g fill="${dark(c)}"><path d="M96 20C82 54 78 82 73 104C69 124 60 138 42 147H10V20Z"/>${under}</g>
     <path d="${BELLY}" fill="${CREAM}"/><g clip-path="url(#${id}b)" fill="#dcc9a6">${under}</g>
     <path d="M112 46Q121 50 126 58" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="7" stroke-linecap="round"/></g>
    <path d="${CONE}" fill="none" ${O}/>`};
/* Sensei's long white beard hangs from under the beak; his fluffy eyebrows sit over the eyes and move with his mood */
const BEARD=`<g class="beard"><path d="M100 120Q126 134 150 120Q151 137 140 146Q146 158 136 168Q140 182 130 192Q134 208 124 218Q123 231 108 240Q113 226 106 216Q98 208 105 196Q96 184 105 172Q96 160 104 148Q96 134 100 120Z" fill="#fbfbf6" ${O}/>
  <path d="M103 130Q102 140 108 149Q101 160 109 172Q101 184 110 196Q103 207 110 215Q115 223 113 232Q118 222 116 214Q108 207 115 196Q107 184 114 172Q106 160 113 148Q104 140 103 130Z" fill="#c9d0e0"/>
  <path d="M126 142Q122 154 128 164M122 172Q120 182 124 190M119 200Q117 208 120 214" fill="none" stroke="#c9d0e0" stroke-width="3.5" stroke-linecap="round"/></g>`;
const BROW='M108 60Q104 50 95 54Q87 47 80 55Q70 56 68 72Q75 67 80 68Q86 72 93 67Q102 71 108 60Z';
const BROWS=`<g transform="translate(0 10)"><g class="brow brow-back"><path d="${BROW}" fill="#fbfbf6" ${O}/></g><g class="brow brow-front"><path d="${BROW}" transform="translate(216 0) scale(-1 1)" fill="#fbfbf6" ${O}/></g></g>`;
/* Sensei's straw hat: the old master's mark. Same two-tone shading as the body, brim just above the eyes */
const HAT_SHAPE='M104 0Q128 24 176 55Q180 61 170 63Q140 71 104 71Q66 71 37 62Q28 59 33 54Q78 26 104 0Z';
const HAT=`<g class="hat" transform="translate(0 -4)"><path d="${HAT_SHAPE}" fill="#e3b457"/><path d="M104 0Q78 26 33 54Q28 59 37 62Q52 66 68 68Q76 36 104 0Z" fill="#bd8a37"/>
  <path d="M106 14Q122 30 150 47" fill="none" stroke="#ffdf96" stroke-width="5" stroke-linecap="round"/><path d="${HAT_SHAPE}" fill="none" ${O}/></g>`;
function fighterSVG(c){
  const foot=(x,t)=>`<g class="${t}"><path d="M${x-20} 248q-6-20 14-24 26-1 34 24z" fill="${ORANGE}" ${O}/><path d="M${x-19} 245.500q-1-4 0-7 20 4 41 0l4 7z" fill="${ORANGE_LOW}"/></g>`;
  /* the outline is left open at the shoulder, so the fin grows out of the body */
  const FIN='M-9.5-16Q20-21 52-13Q72-7 69 5Q62 18 36 18Q14 20-9.5 16';
  const LINE={'arm-back':'M10-18.500Q30-19 52-13Q72-7 69 5Q62 18 36 18Q14 20-9.5 16','arm-front':'M-9.5-16Q20-21 52-13Q72-7 69 5Q62 18 36 18Q22 19 10 18.500'};
  const fin=(cls,x,y)=>`<g class="${cls}"><g transform="translate(${x} ${y}) scale(.85)"><path d="${FIN}Q-18 0-9.5-16Z" fill="${c}"/><path d="M12 19Q42 11 69 1Q68 18 36 18Z" fill="${dark(c)}"/><path d="${LINE[cls]}" fill="none" ${O}/></g></g>`;
  /* everyone wears white; Sensei is a master, so his belt is black, with a lighter edge to keep its folds visible */
  const master=c===SENSEI,W=`fill="${master?'#2d2a38':'#fff'}" ${O}`,FOLD=master?'#5a566e':'#c3c8dc';
  return `<svg viewBox="0 0 200 260" aria-hidden="true">
  <ellipse cx="102" cy="249" rx="68" ry="9" fill="#000" opacity=".28"/>
  <g class="rig">
   ${foot(64,'foot-back')}${foot(130,'foot-front')}
   <g class="upper">
    ${torso(c)}
    <path d="M39 187Q100 206 165 187L163 205Q100 224 42 205Z" ${W}/><path d="M43 199Q100 217 162 199L161 203Q100 221 44 203Z" fill="${FOLD}"/>
    <g class="sash"><path d="M108 206L96 232l13 5 9-27z" ${W}/><path d="M116 206l14 27 12-7-15-23z" ${W}/><path d="M107 213l-2.500 5.500 8 3 3-8.500zM121 212l3.500 6.500 6-4-3.500-6z" fill="${FOLD}"/></g><rect x="105" y="194" width="19" height="18" rx="6" ${W}/><path d="M108 205.500h13v1.500q0 2.500-3 2.500h-7q-3 0-3-2.500z" fill="${FOLD}"/>
    ${master?'':`<g class="head">${FACE}</g>`}
    ${fin('arm-back',54,160)}${fin('arm-front',150,160)}
    ${master?`<g class="head">${BEARD}${FACE}${BROWS}${HAT}</g>`:''}
   </g>
   <g transform="translate(102 24) scale(1 .34)" class="stars"><g class="orbit" fill="#ffe27a" stroke="${INK}" stroke-width="3">${[0,120,240].map(a=>`<path transform="rotate(${a}) translate(64 0) scale(1.7)" d="M0-11l3 7 8 1-6 6 2 8-7-4-7 4 2-8-6-6 8-1z"/>`).join('')}</g></g>
   <g class="ice"${master?' transform="translate(0 -12) scale(1 1.05)"':''}><path d="M40 20L92-4l64 12 44 60-4 104-26 76-62 12-64-14-30-86 6-84z" fill="#bfe9ff" fill-opacity=".52" stroke="#f2fbff" stroke-width="5" stroke-linejoin="round"/><path d="M36 66l26-34M32 112l32-46M158 200l18-32" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/></g>
   <g class="drips" fill="#5bb8ff"><path d="M54 60q-9 15 0 17t0-17zM168 100q-9 15 0 17t0-17zM96 160q-9 15 0 17t0-17zM150 180q-9 15 0 17t0-17zM48 180q-9 15 0 17t0-17z"/></g>
   <g class="smoke" fill="#4a3f46"><circle cx="66" cy="32" r="14"/><circle cx="106" cy="12" r="19"/><circle cx="150" cy="38" r="12"/></g>
  </g></svg>`;
}
/* round portrait for panels */
let bustN=0;
const bust=c=>{const id='bu'+(++bustN);return `<svg class="big" viewBox="0 0 200 200" aria-hidden="true"><clipPath id="${id}"><circle cx="100" cy="100" r="98"/></clipPath><circle cx="100" cy="100" r="98" fill="#f3d9a4"/><g clip-path="url(#${id})"><g transform="${c===SENSEI?'translate(-2 12) scale(1)':'translate(-18 -4) scale(1.1)'}">${torso(c)}${c===SENSEI?BEARD:''}${FACE}${c===SENSEI?BROWS+HAT:''}</g></g></svg>`};
/* a row of colour buttons; taken colours can't be picked */
function swatches(el,now,taken,cb){
  el.className='swatches';el.innerHTML='';
  for(const k in PENGUINS){
    const b=document.createElement('button');b.type='button';b.className='swatch';b.style.setProperty('--c',PENGUINS[k]);b.dataset.color=k;
    b.setAttribute('aria-label',k[0].toUpperCase()+k.slice(1)+' penguin');b.setAttribute('aria-pressed',String(k===now));
    b.disabled=taken.includes(k);b.onclick=()=>cb(k);el.append(b);
  }
}
