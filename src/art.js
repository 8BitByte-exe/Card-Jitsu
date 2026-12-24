/* ===== original art: dojo and fighters ===== */
const GLYPH={
 fire:'<path fill="#ff7a2f" d="M17 2c1 6 9 9 9 18a10 10 0 0 1-20 0c0-4 2-7 4-9 0 3 1 4 3 5-1-6 1-10 4-14z"/><path fill="#ffd45e" d="M16 17c2 3 5 5 5 8a5 5 0 0 1-10 0c0-3 3-5 5-8z"/>',
 water:'<path fill="#3aa0f5" d="M16 2C11 10 6 15 6 21a10 10 0 0 0 20 0c0-6-5-11-10-19z"/><path fill="none" stroke="#e8f7ff" stroke-width="2.4" stroke-linecap="round" d="M10 21c2-2.5 4-2.5 6 0s4 2.5 6 0"/>',
 snow:'<g stroke="#e8f7ff" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M16 3v26M4.700 9.500l22.600 13M4.700 22.500l22.600-13"/><path d="M12 5l4 4 4-4M12 27l4-4 4 4M4 15l6-1.500L8.500 8M28 17l-6 1.500 1.500 5.500M8.500 24L10 18.500 4 17M23.500 8L22 13.500l6 1.500"/></g>'
};
const glyph=e=>`<svg viewBox="0 0 32 32" aria-hidden="true">${GLYPH[e]}</svg>`;

function dojoSVG(){
  let s='<svg class="dojo" viewBox="0 0 800 500" preserveAspectRatio="xMidYMax slice" aria-hidden="true">';
  s+='<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2554"/><stop offset=".6" stop-color="#b9567a"/><stop offset="1" stop-color="#f4a261"/></linearGradient><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b1f17"/><stop offset="1" stop-color="#7a4329"/></linearGradient><linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a32"/><stop offset="1" stop-color="#c98f52"/></linearGradient><radialGradient id="glow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>';
  s+='<rect width="800" height="370" fill="url(#wall)"/>';
  /* round window on the mountains */
  s+='<g><circle cx="400" cy="190" r="128" fill="url(#sky)"/><circle cx="448" cy="140" r="26" fill="#ffe9b8"/><path d="M292 150q10-18 30-8 14-20 34-4 24-2 22 14h-84z" fill="#f4c6c0" stroke="#160d14" stroke-width="3"/><clipPath id="win"><circle cx="400" cy="190" r="128"/></clipPath><g clip-path="url(#win)"><path d="M262 300l80-112 44 56 50-84 110 140z" fill="#453462" stroke="#160d14" stroke-width="5"/><path d="M420 188l16-28 22 29-12-5-9 9-7-9z" fill="#f4ecd8"/><path d="M262 330q70-58 140-24t140-30v60H262z" fill="#2a1f40" stroke="#160d14" stroke-width="5"/></g><circle cx="400" cy="190" r="134" fill="none" stroke="#2a140e" stroke-width="14"/><path d="M400 62v256M272 190h256" stroke="#2a140e" stroke-width="4" opacity=".55"/></g>';
  /* paper screens */
  for(const x of [34,618]){
    s+=`<rect x="${x}" y="74" width="148" height="270" fill="#efdcb4"/>`;
    for(let i=0;i<=3;i++)s+=`<path d="M${x+i*49.300} 74v270" stroke="#4a2718" stroke-width="7"/>`;
    for(let j=0;j<=5;j++)s+=`<path d="M${x} ${74+j*54}h148" stroke="#4a2718" stroke-width="5"/>`;
  }
  /* beams */
  s+='<rect width="800" height="46" fill="#24110c"/><rect y="46" width="800" height="10" fill="#5a2f1c"/>';
  for(const x of [8,206,576,772])s+=`<rect x="${x}" y="46" width="22" height="304" fill="#2a140e"/>`;
  /* element banners */
  for(const [x,e,c] of [[232,'fire','#8e2b22'],[528,'water','#1f4c7a']])
    s+=`<g><path d="M${x} 92h42v168l-21-18-21 18z" fill="${c}" stroke="#14080a" stroke-width="5"/><path d="M${x-6} 92h54" stroke="#d8a648" stroke-width="7" stroke-linecap="round"/><g transform="translate(${x+4} 128) scale(1.050)">${GLYPH[e]}</g></g>`;
  /* lanterns */
  for(const [x,l] of [[128,62],[400,26],[672,62]])
    s+=`<g class="lantern"><path d="M${x} 46v${l-30}" stroke="#14080a" stroke-width="3"/><circle cx="${x}" cy="${l+18}" r="62" fill="url(#glow)"/><ellipse cx="${x}" cy="${l+18}" rx="21" ry="26" fill="#e4572e" stroke="#14080a" stroke-width="4"/><path d="M${x-19} ${l+9}h38M${x-21} ${l+20}h42M${x-18} ${l+31}h36" stroke="#ffb45e" stroke-width="2" opacity=".8"/><rect x="${x-12}" y="${l-12}" width="24" height="7" rx="2" fill="#14080a"/><rect x="${x-12}" y="${l+42}" width="24" height="7" rx="2" fill="#14080a"/></g>`;
  /* floor and mat */
  s+='<rect y="344" width="800" height="156" fill="url(#floor)"/><rect y="344" width="800" height="12" fill="#2a140e"/>';
  for(let i=-6;i<=6;i++)s+=`<path d="M${400+i*62} 356L${400+i*128} 500" stroke="#6b4022" stroke-width="2" opacity=".55"/>`;
  s+='<ellipse cx="400" cy="432" rx="330" ry="58" fill="#4e6b45"/><ellipse cx="400" cy="432" rx="330" ry="58" fill="none" stroke="#d8c38c" stroke-width="7"/><ellipse cx="400" cy="432" rx="118" ry="24" fill="none" stroke="#d8c38c" stroke-width="3" opacity=".7"/>';
  return s+'</svg>';
}

const INK='#160d14';
const O=`stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
/* open eye that blinks, a knocked-out cross and a joyful arch; CSS shows one at a time */
function eyes(pts,brow){
  let open='',ko='',joy='';
  for(const [x,y,r] of pts){
    open+=`<g class="lid"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.500"/><circle cx="${x+2}" cy="${y+.5}" r="${r*.58}" fill="${INK}"/><circle cx="${x+3.500}" cy="${y-2}" r="${r*.22}" fill="#fff"/></g>`;
    ko+=`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.500"/><path d="M${x-4} ${y-4}l8 8m0-8l-8 8" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
    joy+=`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.500"/><path d="M${x-5} ${y+2}q5-8 10 0" fill="none" stroke="${INK}" stroke-width="3.500" stroke-linecap="round"/>`;
  }
  return `<g class="ex ex-open">${open}</g><g class="ex ex-ko">${ko}</g><g class="ex ex-joy">${joy}</g><path class="brow" d="${brow}" fill="none" stroke="${INK}" stroke-width="5.500" stroke-linecap="round"/>`;
}
const beak=(top,low,mouth)=>`<g class="beak-low"><path d="${low}" fill="${mouth}" ${O}/></g><path d="${top}" fill="${mouth}" ${O}/>`;
const skull=`<ellipse cx="106" cy="82" rx="43" ry="41" fill="#262b3d" ${O}/><path d="M74 66q10-20 32-22" fill="none" stroke="#56607f" stroke-width="6" stroke-linecap="round"/>`;
/* three real species, so each fighter has its own silhouette and markings */
const LOOK={
  gentoo:{gi:'#f4ead2',shade:'#d8c6a0',trim:'#c93b48',foot:'#f08a3c',chest:'#fbfdff',
    head:`${skull}<path d="M84 63q14-25 41-18 22 7 24 25-18-13-33-8-17 6-32 1z" fill="#fbfdff"/><path d="M100 109q26 8 45-10-5 25-33 24z" fill="#262b3d"/>
      <path d="M72 62q36-12 76 2l-1 11q-38-13-75 0z" fill="#c93b48" ${O}/><path d="M74 66l-31-9 12 13-15 10 34-6z" fill="#c93b48" ${O}/>
      ${beak('M135 86q22-5 52 9-25 4-50 4z','M137 98q18 3 42 1-18 13-40 9z','#f5793b')}<path d="M172 91q9 1 15 4l-13 2z" fill="${INK}"/>
      ${eyes([[113,83,9.500],[136,82,8]],'M101 70l20 7M128 76l18-6')}`},
  macaroni:{gi:'#1f7478',shade:'#155559',trim:'#f0b44c',foot:'#e89090',chest:'#fbfdff',
    head:`${skull}<path d="M86 104q24 16 58-2-6 24-34 23-20-3-24-21z" fill="#262b3d"/>
      ${beak('M134 85q18-12 36 0 13 9 9 17-20-6-44 0z','M137 101q20-4 38 3-18 16-36 8z','#b8472f')}<path d="M135 100q-4 7 3 12" fill="none" stroke="#f0a0a8" stroke-width="6" stroke-linecap="round"/>
      ${eyes([[111,81,9],[134,80,7.500]],'M99 70l20 8M127 77l17-8')}
      <g class="crest"><path d="M134 62Q108 40 56 40l24 9-44 9 36 4-30 19 40-9-12 17q34-14 66-19z" fill="#ffb62e" ${O}/><path d="M128 60q-30-10-62-8M118 63q-24-1-48 9" fill="none" stroke="#ffe27a" stroke-width="4" stroke-linecap="round"/></g>`},
  emperor:{gi:'#62429a',shade:'#472d75',trim:'#e8b54a',foot:'#6b6274',chest:'#fff3c4',
    head:`${skull}<path d="M72 82q17-8 28 7 6 20-8 35-20-6-20-42z" fill="#ffae2b"/><path d="M76 96q10 2 16 12 0 9-6 16-10-10-10-28z" fill="#ffe27a"/>
      ${beak('M136 87q30-3 58 17-32-9-57-6z','M138 98q27 0 49 13-28 0-48-4z','#35303f')}<path d="M140 101q20 0 36 7" fill="none" stroke="#f08a6c" stroke-width="3.500" stroke-linecap="round"/>
      ${eyes([[113,82,9],[135,82,7.500]],'M100 72l21 5M127 76l18-4')}
      <g fill="none" stroke="#e8b54a" stroke-width="3"><path d="M101 86a13 13 0 0 0 25 0zM127 86a10 10 0 0 0 19 0zM101 86l-28-8"/></g>
      <path d="M97 67q13-11 27-3M128 63q11-6 21 3" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`}
};
const flipper=(d,line)=>`<path d="${d}" fill="#262b3d" ${O}/><path d="${line}" fill="none" stroke="#56607f" stroke-width="5" stroke-linecap="round"/>`;
function fighterSVG(kind,belt){
  const L=LOOK[kind],cord=belt||'#b9936a';
  const foot=x=>`<path d="M${x-13} 226q-4 8-2 14l-13 7q4 6 14 3 4 5 12 1 9 4 14-1 10 2 12-4l-14-7q2-6-2-13z" fill="${L.foot}" ${O}/>`;
  return `<svg viewBox="0 0 200 260" aria-hidden="true">
  <ellipse cx="103" cy="248" rx="68" ry="10" fill="#000" opacity=".32"/>
  <g class="rig">
   ${foot(78)}${foot(132)}
   <g class="upper">
    <path d="M68 196L34 228l40-6z" fill="#262b3d" ${O}/>
    <g class="arm-back">${flipper('M84 126Q52 134 36 180q-4 12 7 11 30-12 48-44z','M76 138q-20 12-31 40')}</g>
    <path d="M80 100C76 128 52 152 54 192c2 32 24 44 52 44s50-14 50-46c0-36-20-62-24-90z" fill="#262b3d" ${O}/>
    <path d="M106 108c-6 24-26 46-26 80 0 28 16 43 34 42 24-2 37-19 35-45-2-32-17-54-21-77z" fill="${L.chest}"/>
    <path d="M82 122Q60 150 58 190l4 18q18 8 34 8l6-58-10-38zM136 122q14 28 17 66l-6 22q-14 6-28 5l-2-55 8-36z" fill="${L.gi}" ${O}/>
    <path d="M66 176q0 20 6 30 10 5 20 6l2-18q-18-4-28-18z" fill="${L.shade}"/>
    <path d="M93 120l26 46M135 120l-16 40" fill="none" stroke="${L.trim}" stroke-width="7" stroke-linecap="round"/>
    <path d="M56 184q48 14 98-2l1 16q-49 17-97 1z" fill="${cord}" ${O}/>
    <path d="M112 196l-13 34 14 3 8-32zM122 196l18 29 12-8-20-24z" fill="${cord}" ${O}/><circle cx="117" cy="196" r="8" fill="${cord}" ${O}/>
    <g class="head">${L.head}</g>
    <g class="arm-front">${flipper('M112 128q36 2 58 36 7 13-6 14-32-4-56-28z','M126 140q22 6 36 27')}</g>
   </g>
   <g transform="translate(108 34) scale(1 .34)" class="stars"><g class="orbit" fill="#ffe27a" stroke="${INK}" stroke-width="3">${[0,120,240].map(a=>`<path transform="rotate(${a}) translate(46 0) scale(1.5)" d="M0-11l3 7 8 1-6 6 2 8-7-4-7 4 2-8-6-6 8-1z"/>`).join('')}</g></g>
   <g class="ice"><path d="M52 34L96 10l54 14 38 62-12 92-22 66-56 10-62-14-18-78 14-76z" fill="#bfe9ff" fill-opacity=".52" stroke="#f2fbff" stroke-width="5" stroke-linejoin="round"/><path d="M48 76l22-30M58 108l34-50M150 196l16-30" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/></g>
   <g class="drips" fill="#5bb8ff"><path d="M70 60q-9 15 0 17t0-17zM160 100q-9 15 0 17t0-17zM96 150q-9 15 0 17t0-17zM158 176q-9 15 0 17t0-17zM58 190q-9 15 0 17t0-17z"/></g>
   <g class="smoke" fill="#4a3f46"><circle cx="78" cy="42" r="14"/><circle cx="118" cy="24" r="19"/><circle cx="156" cy="50" r="12"/></g>
  </g></svg>`;
}
/* round portrait for panels */
const bust=(kind,bg)=>`<svg class="big" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="98" fill="${bg}"/><g transform="translate(-12 18)">${LOOK[kind].head}</g></svg>`;
