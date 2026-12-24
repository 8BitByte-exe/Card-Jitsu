/* ===== screen ===== */
const $=s=>document.querySelector(s);
const cap=s=>s[0].toUpperCase()+s.slice(1);
const rand=n=>Math.floor(Math.random()*n);
const pick=a=>a[rand(a.length)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const BELT_COLOR=[null,'#f4ecd8','#f0cd35','#ef8a2b','#35a86a','#3f7ae0','#d9434f','#8c55c9','#8a5a35','#14141a','#14141a'];

const KEY='emberfrost-v2';
let save={rank:0,xp:0,w:0,l:0,mute:false,music:true,deck:'all',color:'blue',color2:'red',hat:'none',hat2:'none'};
try{Object.assign(save,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const otherColor=(...not)=>pick(Object.keys(PENGUINS).filter(k=>!not.includes(k)));
if(!Object.hasOwn(PENGUINS,save.color))save.color='blue';
if(!Object.hasOwn(PENGUINS,save.color2)||save.color2===save.color)save.color2=otherColor(save.color);
for(const k of ['hat','hat2'])if(!hatOk(save[k]))save[k]='none';
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}};

let G=null,token=0,clock=null;
const later=(fn,ms)=>{const t=token;setTimeout(()=>{if(t===token)fn()},reduced?Math.min(ms,400):ms)};

function deckFor(mode){
  let d=save.deck==='starter'?STARTER.map(i=>CARDS[i]):CARDS.slice();
  if(mode==='sensei'&&save.rank<9)d=d.filter(c=>!c.pw);
  return d;
}
/* with a black belt facing you, Sensei holds five random cards like anyone else */
function dealOpponent(){
  if(G.mode!=='sensei')drawHand(G.m.p[1].hand,G.deck);
  else if(save.rank>=9)drawHand(G.m.p[1].hand,CARDS);
}
const beltLabel=()=>save.rank===10?'Ninja':save.rank?BELTS[save.rank]+' belt':'No belt yet';
function info(i){
  const color=PENGUINS[G.colors[i]]||SENSEI,hat=G.hats[i];
  if(G.mode==='tv')return {color,hat,name:G.names[i]||('Player '+(i+1)),sub:''};
  if(G.mode==='pvp')return {color,hat,name:'Player '+(i+1),sub:''};
  if(i===0)return {color,hat,name:'You',sub:beltLabel()};
  return G.mode==='sensei'?{color,hat,name:'Sensei',sub:'Master of the dojo'}:{color,hat,name:'Rival',sub:'Computer'};
}
const solo=()=>G.mode==='cpu'||G.mode==='sensei';
function say(a,b=''){
  const el=$('#say');el.textContent='';el.classList.toggle('none',!a&&!b);
  const s=document.createElement('strong');s.textContent=a;el.append(s);
  if(b){const p=document.createElement('span');p.textContent=b;el.append(p)}
}
function banner(text,cls=''){
  const b=$('#banner');b.className='';b.textContent=text;void b.offsetWidth;b.className='show '+cls;
}

/* ---- fit the duel canvas to the screen ---- */
function fitDuel(){
  const d=$('#duel');if(d.hidden)return;
  const cs=getComputedStyle(d),px=k=>parseFloat(cs[k])||0;
  const W=d.clientWidth-px('paddingLeft')-px('paddingRight'),H=d.clientHeight-px('paddingTop')-px('paddingBottom');
  if(W<=0||H<=0)return;
  const tall=!document.body.classList.contains('tv')&&W/H<1.2;
  const w=tall?900:1600,s=tall?Math.min(W/900,H/1200):Math.min(W/1600,H/900),h=tall?H/s:900;
  const b=$('#board');b.classList.toggle('tall',tall);b.style.height=h+'px';
  b.style.transform=`translate(${px('paddingLeft')+(W-w*s)/2}px,${px('paddingTop')+(H-h*s)/2}px) scale(${s})`;
}
addEventListener('resize',fitDuel);
document.addEventListener('fullscreenchange',fitDuel);

/* ---- fighters ---- */
const fighter=i=>$('#f'+i);
function pose(i,p){
  const f=fighter(i);f.classList.remove('ready','cast','hit','cheer','bow','down','by-fire','by-water','by-snow','leap','launched','charging');
  if(p){void f.offsetWidth;f.classList.add(p)}
}
function status(i,s){const f=fighter(i);f.classList.remove('frozen','soaked','singed');if(s)f.classList.add(s)}
function placeFighters(){
  for(const i of [0,1]){
    const n=info(i),f=fighter(i);
    f.className='fighter '+(i?'right':'left');
    f.querySelector('.art').innerHTML=fighterSVG(n.color,n.hat);
    f.querySelector('.plate b').textContent=n.name;
    f.querySelector('.plate small').textContent=n.sub;
  }
}
function badges(){
  const q=G.m.pend;
  for(const i of [0,1]){
    const t=[];
    if(q.plus[i])t.push(q.plus[i]>0?'+2 next':'−2 next');
    if(q.block[i])t.push('No '+q.block[i]);
    if(q.low)t.push('Low wins');
    fighter(i).querySelector('.badges').innerHTML=t.map(x=>`<i>${x}</i>`).join('');
  }
}

/* ---- cards ---- */
function powerShort(n){
  if(n===1)return 'Low wins';
  if(n===2)return '+2';
  if(n===3)return '−2';
  if(DISCARD_EL[n])return '✕ '+DISCARD_EL[n];
  if(DISCARD_COL[n])return '✕ '+DISCARD_COL[n];
  if(BLOCK[n])return 'No '+BLOCK[n];
  if(SWAP[n])return cap(SWAP[n][0])+'→'+cap(SWAP[n][1]);
  return '✕ all '+DISCARD_COL[n-12];
}
function cardEl(c,tag='div',asEl){
  const el=document.createElement(tag),e=asEl||c.el;
  el.className=`card c-${c.col}${c.pw?' power':''}${e!==c.el?' swapped':''}`;
  el.innerHTML=`<span class="pic">${glyph(e)}</span><span class="val">${c.v}</span><span class="cname">${cap(c.col)}</span>${c.pw?`<span class="pw">${powerShort(c.pw)}</span>`:''}`;
  el.setAttribute('aria-label',`${NAME[e]} ${c.v}, ${c.col}${c.pw?', power: '+powerShort(c.pw):''}`);
  if(tag==='div')el.setAttribute('role','img');
  return el;
}
const backEl=()=>{const d=document.createElement('div');d.className='card back';d.setAttribute('aria-label','Face-down card');d.setAttribute('role','img');return d};
function setSlot(i,el){const s=$('#slot'+i);s.innerHTML='';if(el)s.append(el)}
/* slide a freshly placed card in from where it started */
function fly(el,fromRect,ms=360){
  if(reduced||!fromRect||!el.animate)return;
  const to=el.getBoundingClientRect();
  if(!to.width)return;
  const k=to.width/el.offsetWidth||1;
  el.animate([{transform:`translate(${(fromRect.left+fromRect.width/2-to.left-to.width/2)/k}px,${(fromRect.top+fromRect.height/2-to.top-to.height/2)/k}px) scale(${fromRect.width/to.width}) rotate(-8deg)`},{transform:'none'}],{duration:ms,easing:'cubic-bezier(.2,.8,.3,1)'});
}

/* ---- collected cards, top corners ---- */
function rack(i,{added,gone=[]}={}){
  const bank=G.m.p[i].bank,all=[...bank,...gone];
  $('#rack'+i).innerHTML=ELS.map(e=>`<div class="col" aria-label="${NAME[e]} cards">${all.filter(c=>c.el===e).map(c=>`<div class="mini c-${c.col}${c===added?' new':''}${gone.includes(c)?' gone':''}" title="${NAME[e]} ${c.v}, ${c.col}">${glyph(e)}</div>`).join('')||`<div class="mini hole">${glyph(e)}</div>`}</div>`).join('');
}
/* the winning card flies up to its owner's corner */
function collect(i,card,done){
  const from=$('#slot'+i+' .card');
  const col=$('#rack'+i).children[ELS.indexOf(card.el)];
  if(reduced||!from||!from.animate){done();return}
  const a=from.getBoundingClientRect(),b=col.getBoundingClientRect();
  const ghost=from.cloneNode(true);ghost.classList.add('ghost');ghost.classList.remove('win','flip');
  Object.assign(ghost.style,{left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px',fontSize:a.width/10+'px'});
  $('#duel').append(ghost);from.style.visibility='hidden';
  ghost.animate([{transform:'none'},{transform:`translate(${b.left+b.width/2-a.left-a.width/2}px,${b.top+b.width/2-a.top-a.height/2}px) scale(${b.width/a.width}) rotate(360deg)`}],{duration:520,easing:'ease-in',fill:'forwards'});
  setTimeout(()=>ghost.remove(),560);
  later(done,500);
}

/* ---- hand ---- */
function renderHand(fresh){
  const h=$('#hand');h.innerHTML='';
  G.m.p[G.turn].hand.forEach((c,idx)=>{
    const b=cardEl(c,'button'),ok=playable(G.m,G.turn,c);
    if(!ok)b.classList.add('sealed');
    b.disabled=!ok||G.phase!=='choose';
    b.onclick=()=>choose(idx);
    if(fresh&&fresh.includes(c))b.classList.add('dealt');
    h.append(b);
  });
}

/* ---- timer: 20 seconds, then a card is picked at random ---- */
function setRing(left){
  $('#ring').style.strokeDashoffset=String(100-left/200);
  $('#secs').textContent=Math.ceil(left/1000);
  $('#timer').classList.toggle('low',left>0&&left<=5000);
}
function stopClock(){clearInterval(clock);clock=null;$('#timer').classList.add('idle');$('#timer').classList.remove('low')}
function startClock(){
  stopClock();
  const end=Date.now()+20000,t=token;let lastTick=99;
  $('#timer').classList.remove('idle');
  const run=()=>{
    if(t!==token)return;
    const left=Math.max(0,end-Date.now()),s=Math.ceil(left/1000);
    setRing(left);
    if(s<=5&&s>0&&s!==lastTick){lastTick=s;SFX.tick()}
    if(!left){
      const open=G.m.p[G.turn].hand.map((c,i)=>[c,i]).filter(([c])=>playable(G.m,G.turn,c));
      stopClock();choose(pick(open)[1]);
    }
  };
  clock=setInterval(run,200);run();
}

/* computer player: never sees your hand or your current pick, only what has been shown */
function rivalChoose(){
  const open=G.m.p[1].hand.filter(c=>playable(G.m,1,c));
  let pool=G.deck.filter(c=>playable(G.m,0,c));
  if(!pool.length)pool=G.deck;
  let best=null,top=-1e9;
  for(const c of open){
    let sum=0;
    for(const y of pool){
      const sim={pend:G.m.pend,p:[0,1].map(s=>({hand:[{el:'none'}],bank:G.m.p[s].bank.slice()}))};
      const r=resolveRound(sim,y,c);
      if(r.winner===1)sum+=1+(r.end?6:0)+.5*(G.m.p[0].bank.length-sim.p[0].bank.length);
      if(r.winner===0)sum-=1+(r.end?6:0);
    }
    const score=sum/pool.length+Math.random()*.35;
    if(score>top){top=score;best=c}
  }
  return best;
}

/* ---- a match ---- */
function startDuel(mode){
  token++;stopClock();clearFx();startMusic();
  G={mode,m:newMatch(),deck:deckFor(mode),colors:[save.color,mode==='sensei'?'':mode==='pvp'?save.color2:otherColor(save.color)],hats:[save.hat,mode==='pvp'?save.hat2:'none'],round:1,phase:'intro',turn:0,chosen:[null,null],used:[]};
  drawHand(G.m.p[0].hand,G.deck);dealOpponent();
  showScreen('duel');$('#tvCode').hidden=true;$('#btnFs').hidden=true;
  document.querySelectorAll('.ghost').forEach(g=>g.remove());
  $('#stage').classList.remove('finale');resetLeave();placeFighters();badges();rack(0);rack(1);setSlot(0);setSlot(1);
  $('#round').textContent='Round 1';$('#hand').innerHTML='';$('#banner').className='';
  setRing(20000);
  say(mode==='sensei'?'Sensei awaits':'Bow to your opponent');
  later(()=>{pose(0,'bow');pose(1,'bow')},500);
  later(()=>{SFX.gong();banner('Begin!','big')},1300);
  later(()=>{
    pose(0);pose(1);G.phase='choose';
    renderHand(G.m.p[0].hand.slice());say('Choose your card');
    if(mode==='pvp')handoff(0,'Player 2, look away.');else startClock();
  },2000);
}

function choose(idx){
  if(!G||G.mode==='tv'||G.phase!=='choose'||!$('#veil').hidden)return;
  const seat=G.turn,hand=G.m.p[seat].hand,c=hand[idx];
  if(!c||!playable(G.m,seat,c))return;
  const fromRect=$('#hand').children[idx]?.getBoundingClientRect();
  stopClock();SFX.play();
  G.chosen[seat]=c;
  let opp=null;
  if(G.mode==='cpu'){opp=rivalChoose();G.m.p[1].hand.splice(G.m.p[1].hand.indexOf(opp),1)}
  if(G.mode==='sensei'){
    if(save.rank<9)opp=senseiCounter(c,G.used);
    else{const h=G.m.p[1].hand;opp=pick(h.filter(k=>playable(G.m,1,k)));h.splice(h.indexOf(opp),1)}
  }
  hand.splice(idx,1);
  G.phase='wait';renderHand();
  const mine=backEl();
  setSlot(seat,mine);fly(mine,fromRect);pose(seat,'ready');
  if(G.mode==='pvp'){
    if(seat===0){G.turn=1;G.phase='choose';$('#hand').innerHTML='';later(()=>{renderHand();handoff(1,'Player 1 has chosen.')},450);return}
    $('#hand').innerHTML='';later(reveal,500);return;
  }
  G.chosen[1]=opp;
  say(info(1).name+' is choosing…');
  later(()=>{
    const card=backEl();setSlot(1,card);fly(card,fighter(1).getBoundingClientRect());pose(1,'ready');SFX.play();
    later(reveal,450);
  },500+Math.random()*900);
}

function reveal(){
  G.phase='reveal';
  const [a,b]=G.chosen;
  say('');SFX.drum();$('#duelCards').classList.add('shake');
  later(()=>{
    $('#duelCards').classList.remove('shake');
    const e0=cardEl(a),e1=cardEl(b);e0.classList.add('flip');e1.classList.add('flip');
    setSlot(0,e0);setSlot(1,e1);SFX.flip();
    later(judge,650);
  },650);
}

function describeEv(ev,names,me){
  const you=me>=0;
  const mine=you&&ev.seat===me?'your':names[ev.seat]+'’s',theirs=you&&ev.seat!==me?'your':names[1-ev.seat]+'’s';
  if(ev.k==='low')return 'Next round, the lower number wins a same-element match.';
  if(ev.k==='swap')return `${NAME[ev.from]} counts as ${ev.to} this round.`;
  if(ev.k==='plus')return `+2 on ${mine} next card.`;
  if(ev.k==='minus')return `−2 on ${theirs} next card.`;
  if(ev.k==='block')return `${NAME[ev.el]} can’t be played by ${you&&ev.seat!==me?'you':names[1-ev.seat]} next round.`;
  if(!ev.n)return `No ${ev.what} card to discard.`;
  return `${ev.n} ${ev.what} card${ev.n>1?'s':''} discarded from ${theirs} collection.`;
}
const describe=ev=>describeEv(ev,[info(0).name,info(1).name],solo()?0:-1);

/* where an attack starts and lands. Effects are drawn on an 800x450 grid laid over the canvas. */
function spot(i,front){
  const s=$('#field').getBoundingClientRect(),f=fighter(i).querySelector('.art').getBoundingClientRect(),k=s.width/800||1;
  const x=front?(i?.2:.8):.5;
  return {x:(f.left-s.left+f.width*x)/k,y:(f.top-s.top+f.height*(front?.6:.55))/k};
}

function judge(){
  const [a,b]=G.chosen,before=[0,1].map(s=>G.m.p[s].bank.slice());
  const r=resolveRound(G.m,a,b),w=r.winner;
  const swapped=r.el[0]!==a.el||r.el[1]!==b.el;
  if(swapped){
    [a,b].forEach((c,i)=>{if(r.el[i]!==c.el){const n=cardEl(c,'div',r.el[i]);n.classList.add('flip');setSlot(i,n)}});
    SFX.power();banner(r.events.filter(e=>e.k==='swap').map(e=>`${cap(e.from)} → ${cap(e.to)}`).join(' '),'power');
  }
  later(()=>clash(r,w,before),swapped?1100:0);
}

function clash(r,w,before){
  const [a,b]=G.chosen,cards=[$('#slot0 .card'),$('#slot1 .card')];
  let head,detail;
  if(w<0){head='Tie';detail=`Both ${r.el[0]} at ${r.vals[0]}. No card is scored.`}
  else{
    cards[w].classList.add('win');cards[1-w].classList.add('lose');
    head=solo()&&w===0?'You win the round':info(w).name+' wins the round';
    detail=r.el[0]!==r.el[1]?{fire:'Fire beats snow.',snow:'Snow beats water.',water:'Water beats fire.'}[r.el[w]]
      :`${r.vals[w]} against ${r.vals[1-w]}${r.low?', and the lower number wins':''}.`;
  }
  const extra=r.events.filter(e=>e.k!=='swap').map(describe).join(' ');
  const full=[detail,r.events.map(describe).join(' ')].filter(Boolean).join(' ');

  const after=()=>{
    say(head,[detail,extra].filter(Boolean).join(' '));
    const finishRound=()=>{
      for(const s of [0,1])rack(s,{added:s===w?G.chosen[w]:null,gone:before[s].filter(c=>!G.m.p[s].bank.includes(c))});
      badges();
      if(G.mode==='tv')mpBetween(r,w);
      const power=r.events.filter(e=>e.k!=='swap');
      if(power.length){
        SFX.power();
        banner(power.map(e=>({low:'Low wins!',plus:'Power +2',minus:'Power −2',block:`No ${e.el}!`,discard:e.n?'Card discarded!':'No card to take'})[e.k]).join(' · '),'power');
      }
      if(r.end){G.phase='over';later(()=>finale(r.end.seat,r.el[r.end.seat],()=>(G.mode==='tv'?tvEnding:ending)(r.end,full)),power.length?1500:700);return}
      later(G.mode==='tv'?tvNextRound:nextRound,G.mode==='tv'?(power.length?3200:2400):power.length?2100:G.mode==='pvp'?1700:1100);
    };
    if(w<0)finishRound();
    else{pose(w,'cheer');collect(w,G.chosen[w],finishRound)}
  };

  if(w<0){
    pose(0,'cast');pose(1,'cast');SFX.tie();
    attack('tie',MOVES.tie[0],spot(0,true),spot(1,true),{},()=>{pose(0,'hit');pose(1,'hit');later(after,450)});
    return;
  }
  const el=r.el[w],l=1-w,move=chooseMove(el),s=.85+(G.chosen[w].v-2)/10*.4;
  pose(w,'ready');fighter(w).classList.add('charging');pose(l,'ready');banner(move.name+'!',el);
  later(()=>{
    pose(w,'cast');pose(l);SFX[el]();
    attack(el,move,spot(w,true),spot(l,false),{s,floor:floorY(l)},()=>{
      impact(l,el);later(after,1000);
    });
  },350);
}
const floorY=i=>spot(i,false).y+fighter(i).querySelector('.art').offsetHeight*.4/FX;
function flash(){const s=$('#flash');s.classList.remove('go');void s.offsetWidth;s.classList.add('go')}
function quake(){const s=$('#stage');s.classList.remove('quake');void s.offsetWidth;s.classList.add('quake')}
function impact(l,el){
  SFX.hit();pose(l,'hit');fighter(l).classList.add('by-'+el);status(l,{fire:'singed',water:'soaked',snow:'frozen'}[el]);
  flash();quake();
}
/* the match-winning blow: gather power, then every move of that element at once */
function finale(w,el,done){
  const l=1-w;
  for(const i of [0,1]){pose(i);status(i)}
  if(reduced){pose(l,'down');done();return}
  setSlot(0);setSlot(1);
  $('#stage').classList.add('finale');
  banner('Final strike!','big');SFX.charge();
  pose(w,'ready');fighter(w).classList.add('charging','leap');pose(l,'ready');
  charge(el,spot(w,false));
  later(()=>{
    pose(w,'cast');fighter(w).classList.add('leap');SFX[el]();
    MOVES[el].forEach((m,i)=>attack(el,m,spot(w,true),spot(l,false),{s:1.500,delay:i*200,floor:floorY(l)},i<MOVES[el].length-1?()=>{impact(l,el)}:()=>{
      SFX.finish();flash();quake();pose(l,'hit');fighter(l).classList.add('launched');
      burst(el,spot(l,false).x,spot(l,false).y,220);
      later(()=>{$('#stage').classList.remove('finale');done()},1300);
    }));
  },1000);
}

function nextRound(){
  G.round++;G.chosen=[null,null];G.turn=0;G.phase='choose';
  const had=G.m.p[0].hand.slice(),had1=G.m.p[1].hand.slice();
  drawHand(G.m.p[0].hand,G.deck);dealOpponent();
  $('#round').textContent='Round '+G.round;
  setSlot(0);setSlot(1);
  for(const i of [0,1]){pose(i);status(i)}
  rack(0);rack(1);badges();
  renderHand(G.m.p[0].hand.filter(c=>!had.includes(c)));
  say('Choose your card');
  if(G.mode==='pvp')handoff(0,'Player 2, look away.');else{setRing(20000);startClock()}
}

/* ---- overlays ---- */
const veil=$('#veil');
function show(html,cls=''){veil.className='veil '+cls;veil.innerHTML=html;veil.hidden=false;const b=veil.querySelector('.btn');if(b)b.focus({preventScroll:true});veil.scrollTop=0}
const hide=()=>{veil.hidden=true;veil.innerHTML=''};
function handoff(seat,note){
  const n=info(seat);
  show(`<div class="panel">${bust(n.color,n.hat)}<h2>Pass to Player ${seat+1}</h2><p>${note}</p><button class="btn primary" id="ok">Show my cards</button></div>`,'solid');
  $('#ok').onclick=()=>{hide();say(`Player ${seat+1}, choose your card`);startClock()};
}
function ending(end,last){
  const w=end.seat,mode=G.mode,youWin=mode!=='pvp'&&w===0;
  for(const i of [0,1])status(i);
  pose(w,'cheer');pose(1-w,'down');$('#stage').classList.remove('finale');
  const title=mode==='pvp'?`Player ${w+1} wins`:youWin?'You win!':(mode==='sensei'?'Sensei wins':'Rival wins');
  banner(title,'big');say(title);
  mode==='pvp'||youWin?SFX.victory():SFX.defeat();
  let msg='';
  if(mode!=='pvp'){
    const up=award(save,mode==='sensei',youWin);
    youWin?save.w++:save.l++;persist();
    msg=up?(save.rank===10?'You beat Sensei and are now a ninja.':`You earned the ${BELTS[save.rank].toLowerCase()} belt.`)
      :save.rank<9?`+${youWin?5:1} belt point${youWin?'s':''}.`:'';
    if(up)placeBelt();
  }
  const why=end.set
    ?(new Set(end.set.map(c=>c.el)).size===1?`Three ${end.set[0].el} cards in three colors.`:'One of each element in three colors.')
    :`${mode!=='pvp'&&w===1?'You hold':info(1-w).name+' holds'} only ${end.blocked} cards, and ${end.blocked} is blocked.`;
  later(()=>{
    const n=info(w);
    show(`<div class="panel">${bust(n.color,n.hat)}<h2>${title}</h2><p>${why}</p><div class="row" id="set"></div>${msg?`<p><b>${msg}</b></p>`:''}<p class="quiet">${last}</p>
      <div class="row"><button class="btn primary" id="again">Play again</button><button class="btn" id="dojo">Back to dojo</button></div></div>`);
    (end.set||[]).forEach(c=>$('#set').append(cardEl(c)));
    $('#again').onclick=()=>{hide();startDuel(mode)};
    $('#dojo').onclick=goHome;
  },2200);
}
function placeBelt(){fighter(0).querySelector('.plate small').textContent=beltLabel()}
function rules(){
  show(`<div class="panel rules"><h2>How to play</h2>
   <p>Each player holds five cards from their deck. You have 20 seconds to pick one, or one is picked for you. Both cards are revealed together.</p>
   <h3>Winning a round</h3>
   <dl><dt>Fire</dt><dd>beats snow</dd><dt>Snow</dt><dd>beats water</dd><dt>Water</dt><dd>beats fire</dd><dt>Same element</dt><dd>higher number wins; equal numbers tie</dd></dl>
   <p>The winner keeps their card.</p>
   <h3>Winning the match</h3>
   <p>Hold three cards in three different colors, either all of one element or one of each. You also win if your opponent’s whole hand is a blocked element.</p>
   <h3>Power cards that work when played</h3>
   <dl><dt>Low wins</dt><dd>next round, the lower number wins a same-element match</dd><dt>Water→Fire</dt><dd>for this round, water cards count as fire (also Snow→Water and Fire→Snow)</dd></dl>
   <h3>Power cards that work only if they win</h3>
   <dl><dt>+2</dt><dd>adds 2 to your next card</dd><dt>−2</dt><dd>takes 2 off their next card</dd><dt>No fire</dt><dd>they can’t play that element next round</dd><dt>✕ fire</dt><dd>discards one of their scored fire cards (or water, or snow)</dd><dt>✕ red</dt><dd>discards one of their scored cards of that color</dd><dt>✕ all red</dt><dd>discards all of their scored cards of that color</dd></dl>
   <h3>Belts and Sensei</h3>
   <p>A win is worth 5 points and a loss 1. White takes 5 points, yellow 15, orange 30, green 50, blue 75, red 105, purple 140, brown 180 and black 225. Sensei can’t be beaten until you hold the black belt, and your power cards stay out of those matches until then. Beat him with it to become a ninja.</p>
   <button class="btn primary" id="ok">Got it</button></div>`);
  $('#ok').onclick=hide;
}

/* ---- choosing penguins ---- */
function setColor(k){
  save.color=k;if(save.color2===k)save.color2=otherColor(k);
  persist();SFX.flip();home();
  $('#homeColor [aria-pressed="true"]').focus({preventScroll:true});
}
function setHat(k){
  save.hat=k;persist();SFX.flip();home();
  $('#homeHats [aria-pressed="true"]').focus({preventScroll:true});
}
/* where space is tight, colours and hats share one spot behind two tabs */
let lookTab='color';
const LOOK_TABS='<div class="opts looktabs"><button class="btn small" type="button" data-look="color">Color</button><button class="btn small" type="button" data-look="hat">Hats</button></div>';
function lookTabs(root,redraw){
  root.querySelectorAll('[data-look]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.look===lookTab));b.onclick=()=>{lookTab=b.dataset.look;redraw()}});
}
function pickPair(){
  show(`<div class="panel"><h2>Choose your penguins</h2>${LOOK_TABS}
    <div class="pair"><div><div class="mini-peng" id="pp0"></div><b>Player 1</b><div id="ps0"></div></div><div><div class="mini-peng" id="pp1"></div><b>Player 2</b><div id="ps1"></div></div></div>
    <div class="row"><button class="btn primary" id="ok">Start</button><button class="btn" id="no">Cancel</button></div></div>`);
  const draw=()=>{
    lookTabs(veil,draw);
    $('#pp0').innerHTML=fighterSVG(PENGUINS[save.color],save.hat);$('#pp1').innerHTML=fighterSVG(PENGUINS[save.color2],save.hat2);
    if(lookTab==='hat'){
      hatRack($('#ps0'),save.hat,k=>{save.hat=k;persist();draw()});
      hatRack($('#ps1'),save.hat2,k=>{save.hat2=k;persist();draw()});
      return;
    }
    swatches($('#ps0'),save.color,[save.color2],k=>{save.color=k;persist();draw()});
    swatches($('#ps1'),save.color2,[save.color],k=>{save.color2=k;persist();draw()});
  };
  draw();$('#no').onclick=()=>{hide();home()};$('#ok').onclick=()=>{hide();startDuel('pvp')};
}

/* ---- deck screen ---- */
let deckTab='all';
function powerLong(n){
  if(n===1)return 'When played: next round, the lower number wins if the elements match.';
  if(n===2)return 'If it wins: adds 2 to your next card.';
  if(n===3)return 'If it wins: takes 2 off your opponent’s next card.';
  if(DISCARD_EL[n])return `If it wins: discards one of your opponent’s scored ${DISCARD_EL[n]} cards.`;
  if(DISCARD_COL[n])return `If it wins: discards one of your opponent’s scored ${DISCARD_COL[n]} cards.`;
  if(BLOCK[n])return `If it wins: your opponent can’t play ${BLOCK[n]} next round.`;
  if(SWAP[n])return `When played: ${SWAP[n][0]} cards count as ${SWAP[n][1]} this round.`;
  return `If it wins: discards all of your opponent’s scored ${DISCARD_COL[n-12]} cards.`;
}
function deckRender(){
  const all=deckFor('deck'),stacks=new Map();
  for(const c of all){const k=[c.el,c.col,c.v,c.pw].join();const s=stacks.get(k);s?s.n++:stacks.set(k,{c,n:1})}
  const tabs=[['all','All',all.length],...ELS.map(e=>[e,NAME[e],all.filter(c=>c.el===e).length]),['power','Power',all.filter(c=>c.pw).length]];
  $('#deckTabs').innerHTML='';
  for(const [k,label,n] of tabs){
    const b=document.createElement('button');b.className='btn small';b.textContent=`${label} (${n})`;b.setAttribute('aria-pressed',String(k===deckTab));
    b.onclick=()=>{deckTab=k;deckRender()};$('#deckTabs').append(b);
  }
  const cols=Object.values(COLOR),list=[...stacks.values()].filter(({c})=>deckTab==='all'||(deckTab==='power'?c.pw:c.el===deckTab));
  list.sort((a,b)=>ELS.indexOf(a.c.el)-ELS.indexOf(b.c.el)||a.c.v-b.c.v||a.c.pw-b.c.pw||cols.indexOf(a.c.col)-cols.indexOf(b.c.col));
  $('#deckInfo').textContent=`${all.length} cards, ${stacks.size} different. Tap a card to see what it does.`;
  const g=$('#deckGrid');g.innerHTML='';
  for(const e of ELS){
    const own=list.filter(s=>s.c.el===e);if(!own.length)continue;
    const h=document.createElement('h2');h.innerHTML=glyph(e)+NAME[e];g.append(h);
    const row=document.createElement('div');row.className='deckrow';g.append(row);
    for(const {c,n} of own){
      const b=cardEl(c,'button');
      if(n>1){const i=document.createElement('i');i.className='copies';i.textContent='×'+n;b.append(i);b.setAttribute('aria-label',b.getAttribute('aria-label')+`, ${n} copies`)}
      b.onclick=()=>deckCard(c,n,b);row.append(b);
    }
  }
  document.querySelectorAll('[data-deck]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.deck===save.deck)));
}
function deckCard(c,n,from){
  const beaten=BEATS[c.el],loses=ELS.find(e=>BEATS[e]===c.el);
  show(`<div class="panel deckcard"><div id="dc"></div><h2>${NAME[c.el]} ${c.v}</h2><p>${cap(c.col)}. Beats ${beaten}, loses to ${loses}.</p>${c.pw?`<p><b>${powerLong(c.pw)}</b></p>`:''}<p class="quiet">${n===1?'1 copy':n+' copies'} in this deck</p><button class="btn primary" id="ok">Close</button></div>`);
  $('#dc').append(cardEl(c));$('#ok').onclick=()=>{hide();from.focus({preventScroll:true})};
}

/* ---- home ---- */
function home(){
  const r=save.rank;
  $('#homeHare').innerHTML=fighterSVG(PENGUINS[save.color],save.hat);
  $('#homeOwl').innerHTML=fighterSVG(SENSEI);
  swatches($('#homeColor'),save.color,[],setColor);
  hatRack($('#homeHats'),save.hat,setHat);
  $('#beltNow').textContent=beltLabel();
  $('#belts').innerHTML=BELTS.slice(1,10).map((n,i)=>`<li class="${r>i?'got':''}"><span class="belt" style="--c:${BELT_COLOR[i+1]}"></span>${n}</li>`).join('');
  let pct=100,note='Challenge Sensei to become a ninja.';
  if(r<9){
    const lo=threshold(r),hi=threshold(r+1);
    pct=Math.max(0,(save.xp-lo)/(hi-lo)*100);
    note=`${hi-save.xp} points to the ${BELTS[r+1].toLowerCase()} belt. A win is 5, a loss is 1.`;
  }else if(r===10)note='You have beaten Sensei.';
  $('#progress').style.width=pct+'%';$('#progressNote').textContent=note;
  $('#senseiNote').textContent=r<9?'Sensei can’t be beaten until you hold the black belt.':'Sensei can now be beaten.';
  document.querySelectorAll('[data-deck]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.deck===save.deck)));
  $('#record').textContent=`${save.w} won, ${save.l} lost. Progress is saved in this browser.`;
  syncSound();
}
function syncSound(){
  document.querySelectorAll('.sound').forEach(b=>b.textContent=save.mute?'Sound off':'Sound on');
  document.querySelectorAll('.music').forEach(b=>b.textContent=save.music?'Music on':'Music off');
}
function goHome(){token++;stopClock();stopMusic();clearFx();mpLeave();G=null;hide();showScreen('home');home()}

let leaveArmed=false,resetArmed=false;
function resetLeave(){leaveArmed=false;$('#btnLeave').textContent='Leave'}
$('#btnLeave').onclick=()=>{
  if(leaveArmed){resetLeave();goHome();return}
  leaveArmed=true;$('#btnLeave').textContent='Tap again to leave';setTimeout(resetLeave,2500);
};
$('#btnReset').onclick=e=>{
  const b=e.target;
  if(!resetArmed){resetArmed=true;b.textContent='Tap again to erase your belts';setTimeout(()=>{resetArmed=false;b.textContent='Reset progress'},3000);return}
  resetArmed=false;b.textContent='Reset progress';save.rank=save.xp=save.w=save.l=0;persist();home();
};
$('#btnRules').onclick=rules;
$('#btnBelts').onclick=()=>startDuel('cpu');
$('#btnSensei').onclick=()=>startDuel('sensei');
$('#btnPvp').onclick=pickPair;
$('#btnDeck').onclick=()=>{showScreen('deck');$('#deck').scrollTop=0;deckRender()};
$('#btnDeckBack').onclick=()=>{showScreen('home');home()};
document.querySelectorAll('[data-deck]').forEach(b=>b.onclick=()=>{save.deck=b.dataset.deck;persist();home();if(!$('#deck').hidden)deckRender()});
document.querySelectorAll('.sound').forEach(b=>b.onclick=()=>{save.mute=!save.mute;persist();syncSound();SFX.flip()});
document.querySelectorAll('.music').forEach(b=>b.onclick=()=>{save.music=!save.music;persist();syncSound();if(!save.music)pauseMusic();else if(G||MP)startMusic()});
addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  if(G&&G.mode!=='tv'&&veil.hidden&&/^[1-5]$/.test(e.key))choose(+e.key-1);
});
document.querySelectorAll('.scene,.playfield').forEach(s=>s.insertAdjacentHTML('afterbegin',dojoBG()));
home();
