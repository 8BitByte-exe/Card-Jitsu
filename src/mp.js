/* ===== face to face over WebRTC: the TV is the host, phones are thin controllers ===== */
/* The TV page deals and holds every hand, so a phone only ever sees its own cards. */
const ICE_EXTRA=[];   /* optional: add TURN relay servers here, e.g. {urls:'turn:host:3478',username:'u',credential:'p'} */
const NETID='emberfrost-dojo-';
const LET='ABCDEFGHJKMNPQRSTUVWXYZ';
let MP=null,wakeLock=null;
const PID=(()=>{
  const mk=()=>'d'+Math.random().toString(36).slice(2,10)+Date.now().toString(36);
  try{let v=sessionStorage.getItem('emberfrost-pid');if(!v){v=mk();sessionStorage.setItem('emberfrost-pid',v)}return v}catch(e){return mk()}
})();
const clean=n=>String(n==null?'':n).replace(/[<>&"'`]/g,'').trim().slice(0,14);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const SCREENS=['home','deck','duel','tvlobby','pad'];
function showScreen(id){
  for(const s of SCREENS)$('#'+s).hidden=s!==id;
  document.body.classList.toggle('tv',id==='duel'&&!!MP&&MP.role==='host');
  fitDuel();
}
let toastT;
function mpMsg(t){const el=$('#toast');el.textContent=t;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{el.hidden=true},6000)}
async function wake(){try{if(navigator.wakeLock&&!wakeLock){wakeLock=await navigator.wakeLock.request('screen');wakeLock.addEventListener&&wakeLock.addEventListener('release',()=>{wakeLock=null})}}catch(e){}}
function unwake(){try{wakeLock&&wakeLock.release()}catch(e){}wakeLock=null}
function fullscreen(){
  const f=document.documentElement.requestFullscreen;
  (f?f.call(document.documentElement):Promise.reject()).catch(()=>mpMsg('Fullscreen isn’t available here. Use the cast or browser controls.'));
}

/* ---- connections ---- */
function makePeer(id){
  const C=window.Peer||(window.peerjs&&window.peerjs.Peer);
  const o=Object.assign({debug:0,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:global.stun.twilio.com:3478'},...ICE_EXTRA]}},window.__PEER_OPTS||{});
  return new C(id||undefined,o);
}
function openPeer(id){
  return new Promise((res,rej)=>{
    const p=makePeer(id);let done=false;
    const t=setTimeout(()=>{if(!done){done=true;try{p.destroy()}catch(e){}rej({type:'timeout'})}},12000);
    p.on('open',()=>{if(done)return;done=true;clearTimeout(t);res(p)});
    p.on('error',e=>{if(done)return;done=true;clearTimeout(t);try{p.destroy()}catch(_){}rej(e)});
  });
}
const netErr=e=>e&&e.type==='unavailable-id'?'That code is taken.':'Couldn’t reach the matchmaking service. Check your internet connection and try again.';
const send=(conn,msg)=>{try{if(conn&&conn.open)conn.send(msg)}catch(e){}};
const siteAddr=()=>/^https?:/.test(location.protocol)?location.origin+location.pathname.replace(/index\.html$/,''):'';
const shortAddr=()=>siteAddr().replace(/^https?:\/\//,'').replace(/\/$/,'');
function qrSVG(text){
  if(typeof qrcode!=='function'||!text)return '';
  const q=qrcode(0,'M');q.addData(text);q.make();
  const n=q.getModuleCount(),m=4;let d='';
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+=`M${c+m} ${r+m}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n+2*m} ${n+2*m}" shape-rendering="crispEdges" role="img" aria-label="QR code to join this match"><rect width="${n+2*m}" height="${n+2*m}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
const joinQR=code=>siteAddr()?qrSVG(siteAddr()+'?join='+code):'';
const OFF_LIMIT=90000;   /* a dropped player forfeits after this long */

function mpInit(){
  const ok=!!(window.Peer||window.peerjs)&&!!window.RTCPeerConnection;
  $('#btnHost').disabled=$('#btnJoin').disabled=!ok;
  $('#mpNote').textContent=ok?'Everyone needs an internet connection. No accounts are needed.':'This browser can’t make direct connections, so friends can’t join from here. The single-device modes still work.';
}

/* ================= host: the TV ================= */
async function hostStart(){
  if(MP)return;
  $('#btnHost').disabled=true;
  let peer=null,code;
  for(let i=0;i<8&&!peer;i++){
    code=Array.from({length:4},()=>LET[rand(LET.length)]).join('');
    try{peer=await openPeer(NETID+code)}
    catch(e){if(e&&e.type==='unavailable-id')continue;mpMsg(netErr(e));$('#btnHost').disabled=false;return}
  }
  $('#btnHost').disabled=false;
  if(!peer){mpMsg('Couldn’t make a match code. Try again.');return}
  token++;
  const main={game:1,status:'lobby',phase:'lobby',round:0,seats:[],off:[false,false],bank:[[],[]],pend:noPend(),last:null,end:null,lk:[false,false],deck:save.deck,ver:1};
  MP={role:'host',code,peer,main,players:new Map(),seatPid:[null,null],watch:null,net:null};
  const M=MP;
  peer.on('connection',conn=>{
    conn.on('data',d=>hostMsg(conn,d));
    conn.on('close',()=>hostDrop(conn));
    conn.on('error',()=>hostDrop(conn));
  });
  peer.on('error',()=>{});
  M.net=setInterval(()=>{if(MP===M&&peer.disconnected&&!peer.destroyed)try{peer.reconnect()}catch(e){}},4000);
  startMusic();wake();
  showScreen('tvlobby');lobbyRender();
}
/* two players never share a colour: the wanted one if it's free, otherwise the first free one */
const takenBy=pid=>[...MP.players.values()].filter(p=>p.pid!==pid&&p.online).map(p=>p.color);
function freeColor(want,pid){
  const t=takenBy(pid),ok=k=>Object.hasOwn(PENGUINS,k)&&!t.includes(k);
  return typeof want==='string'&&ok(want)?want:Object.keys(PENGUINS).find(ok);
}
const seatOf=pid=>MP.seatPid.indexOf(pid);
function hostMsg(conn,d){
  if(!MP||MP.role!=='host'||!d||typeof d!=='object')return;
  if(d.t==='join'){
    const pid=String(d.pid||''),name=clean(d.name);
    if(!/^[A-Za-z0-9]{6,40}$/.test(pid)||!name)return;
    let p=MP.players.get(pid);
    if(!p&&MP.main.status!=='lobby'){
      /* a dropped player coming back in a new tab, or on another phone, reclaims the seat by name */
      const s=MP.seatPid.findIndex(id=>{const q=MP.players.get(id);return q&&!q.online&&q.name.toLowerCase()===name.toLowerCase()});
      if(s<0){send(conn,{t:'full',why:'started'});return}
      p=MP.players.get(MP.seatPid[s]);MP.players.delete(p.pid);
      p.pid=pid;MP.players.set(pid,p);MP.seatPid[s]=pid;
    }
    if(!p){
      if([...MP.players.values()].filter(x=>x.online).length>=2){send(conn,{t:'full',why:'full'});return}
      p={pid,name,t:Date.now(),online:true,off:0,conn:null};MP.players.set(pid,p);
    }
    if(MP.main.status==='lobby'){p.name=name;p.color=freeColor(d.color,pid);p.hat=hatOk(d.hat)?d.hat:'none'}
    if(p.conn&&p.conn!==conn){const old=p.conn;p.conn=null;try{old.close()}catch(e){}}
    p.conn=conn;conn.__pid=pid;p.online=true;p.off=0;p.seen=Date.now();
    const s=MP.main.status==='play'?seatOf(pid):-1;
    if(s>=0&&MP.main.off[s]){MP.main.off[s]=false;hw({off:MP.main.off.slice()})}
    else{lobbyRender();sendState(p)}
    return;
  }
  const pid=conn.__pid,p=pid&&MP.players.get(pid);
  if(!p||p.conn!==conn)return;
  p.seen=Date.now();
  if(!p.online){p.online=true;p.off=0;const s=seatOf(pid);if(s>=0){MP.main.off[s]=false;hw({off:MP.main.off.slice()})}}
  if(d.t==='ping'){send(conn,{t:'pong'})}
  else if(d.t==='color'){if(MP.main.status==='lobby'&&freeColor(d.color,pid)===d.color)p.color=d.color;lobbyRender()}
  else if(d.t==='hat'){if(MP.main.status==='lobby'&&hatOk(d.hat))p.hat=d.hat;lobbyRender()}
  else if(d.t==='pick'){hostPick(p,d)}
  else if(d.t==='leave'){hostGone(p)}
}
function hostDrop(conn){
  if(!MP||MP.role!=='host')return;
  const p=conn.__pid&&MP.players.get(conn.__pid);
  if(!p||p.conn!==conn)return;
  p.conn=null;p.online=false;p.off=Date.now();
  if(MP.main.status==='lobby'){MP.players.delete(p.pid);lobbyRender()}
  else{const s=seatOf(p.pid);if(s>=0&&MP.main.status==='play'){MP.main.off[s]=true;hw({off:MP.main.off.slice()})}}
}
function hostGone(p){
  if(MP.main.status==='lobby'){try{p.conn&&p.conn.close()}catch(e){}MP.players.delete(p.pid);lobbyRender();return}
  const s=seatOf(p.pid);
  if(s>=0&&MP.main.status==='play'&&G&&G.phase!=='over')hostEnd({seat:1-s,reason:'left'});
}
function sendState(p){
  if(!MP||!p||!p.conn)return;
  const m=MP.main,seat=m.status==='lobby'?-1:seatOf(p.pid),live=G&&G.mode==='tv'&&seat>=0&&m.status!=='lobby';
  send(p.conn,{t:'state',code:MP.code,color:p.color,hat:p.hat,taken:m.status==='lobby'?takenBy(p.pid):[],seat:seat>=0?seat:null,main:m,
    hand:live?G.m.p[seat].hand.map(c=>c.id):[],
    mine:live&&G.chosen[seat]?G.chosen[seat].id:null,
    left:m.phase==='choose'&&G?Math.max(0,G.deadline-Date.now()):0});
}
const bcast=()=>{if(MP&&MP.role==='host')for(const p of MP.players.values())sendState(p)};
const hw=patch=>{if(!MP||MP.role!=='host')return;Object.assign(MP.main,patch);MP.main.ver++;bcast();rejoinRender()};
/* while a seated player is missing, the TV shows how to get back in */
function rejoinRender(){
  const el=$('#rejoin'),M=MP;
  const gone=M&&M.role==='host'&&M.main.status==='play'?[0,1].filter(i=>M.main.off[i]):[];
  if(!gone.length){el.hidden=true;el.dataset.sig='';return}
  const names=gone.map(i=>M.main.seats[i].name),sig=M.code+names.join('|');
  if(el.dataset.sig!==sig){
    el.dataset.sig=sig;
    el.innerHTML=`<div class="qr">${joinQR(M.code)}</div><div><strong></strong><p></p><p class="quiet" id="rejoinIn"></p></div>`;
    el.querySelector('strong').textContent=`Waiting for ${names.join(' and ')}`;
    el.querySelector('p').textContent=`Scan the code, or go to ${shortAddr()||'this page'} and enter ${M.code}. Use the same name.`;
  }
  el.hidden=false;
  const since=Math.min(...gone.map(i=>M.players.get(M.seatPid[i])?.off||Date.now()));
  $('#rejoinIn').textContent=`Forfeits in ${Math.max(0,Math.ceil((OFF_LIMIT-(Date.now()-since))/1000))}s`;
}

function lobbyRender(){
  if(!MP||MP.role!=='host')return;
  $('#lobbyCode').textContent=MP.code;
  const qr=$('#lobbyQR');
  if(qr.dataset.code!==MP.code){
    qr.dataset.code=MP.code;qr.innerHTML=joinQR(MP.code);qr.hidden=!qr.firstChild;
    const ad=shortAddr();
    $('#lobbyHow').textContent=ad?`Scan the code with your phone camera, or go to ${ad}, tap Join with phone and enter`:'On your phone, open this page, tap Join with phone and enter';
  }
  const pl=[...MP.players.values()].filter(p=>p.online).sort((a,b)=>a.t-b.t);
  for(const i of [0,1]){
    const st=$('#lobbyStand'+i),k=pl[i]?pl[i].color:i?'red':'blue',h=pl[i]?pl[i].hat:'none';
    if(st.dataset.color!==k||st.dataset.hat!==h){st.dataset.color=k;st.dataset.hat=h;st.innerHTML=fighterSVG(PENGUINS[k],h)}
    $('#seatName'+i).textContent=pl[i]?pl[i].name:'Waiting…';
    st.classList.toggle('empty',!pl[i]);
  }
  $('#btnStartMatch').disabled=pl.length<2||MP.main.status!=='lobby';
  $('#lobbyNote').textContent=pl.length<2?`${pl.length} of 2 players have joined`:'Both players are in.';
  bcast();
}
function hostBegin(){
  if(!MP||MP.main.status!=='lobby')return;
  const pl=[...MP.players.values()].filter(p=>p.online).sort((a,b)=>a.t-b.t).slice(0,2);
  if(pl.length<2)return;
  /* fill the screen for the audience; browsers only allow this from a click, and some not at all */
  try{const f=document.documentElement.requestFullscreen;f&&f.call(document.documentElement).catch(()=>{})}catch(e){}
  for(const p of [...MP.players.values()])if(!pl.includes(p)){try{p.conn&&p.conn.close()}catch(e){}MP.players.delete(p.pid)}
  MP.seatPid=pl.map(p=>p.pid);
  MP.main.seats=pl.map(p=>({name:p.name,color:p.color,hat:p.hat}));
  hw({status:'play',phase:'intro',round:1,deck:save.deck,off:[false,false],bank:[[],[]],pend:noPend(),last:null,end:null,lk:[false,false]});
  startTv();
}
function hostRematch(){
  hide();
  hw({game:MP.main.game+1,status:'play',phase:'intro',round:1,off:[!MP.players.get(MP.seatPid[0])?.online,!MP.players.get(MP.seatPid[1])?.online],bank:[[],[]],pend:noPend(),last:null,end:null,lk:[false,false]});
  startTv();
}
function startTv(){
  token++;stopClock();clearFx();startMusic();
  const names=MP.main.seats.map((s,i)=>s.name||'Player '+(i+1));
  const deck=save.deck==='starter'?STARTER.map(i=>CARDS[i]):CARDS.slice();
  G={mode:'tv',m:newMatch(),deck,round:1,phase:'intro',turn:0,chosen:[null,null],lock:[false,false],used:[],names,colors:MP.main.seats.map(s=>s.color),hats:MP.main.seats.map(s=>s.hat),deadline:0};
  showScreen('duel');
  $('#tvCode').hidden=false;$('#tvCode').textContent='Code '+MP.code;$('#btnFs').hidden=false;
  document.querySelectorAll('.ghost').forEach(g=>g.remove());
  $('#stage').classList.remove('finale');resetLeave();placeFighters();badges();rack(0);rack(1);setSlot(0);setSlot(1);
  $('#round').textContent='Round 1';$('#hand').innerHTML='';$('#banner').className='';
  setRing(20000);
  say(`${names[0]} vs ${names[1]}`,'Bow to your opponent');
  later(()=>{pose(0,'bow');pose(1,'bow')},700);
  later(()=>{SFX.gong();banner('Begin!','big')},1800);
  later(tvOpenRound,2900);
  clearInterval(MP.watch);MP.watch=setInterval(hostWatch,500);
}
function tvOpenRound(){
  G.phase='choose';G.chosen=[null,null];G.lock=[false,false];
  for(const i of [0,1])drawHand(G.m.p[i].hand,G.deck);
  G.deadline=Date.now()+20000;
  $('#round').textContent='Round '+G.round;
  setSlot(0);setSlot(1);
  for(const i of [0,1]){pose(i);status(i)}
  say(`${G.names[0]} and ${G.names[1]}, choose your cards`,'Each hand is on a phone');
  tvClock(G.deadline);
  hw({phase:'choose',round:G.round,lk:[false,false]});
}
function tvNextRound(){G.round++;rack(0);rack(1);badges();tvOpenRound()}
function tvClock(end){
  stopClock();$('#timer').classList.remove('idle');
  const t=token;let last=99;
  const run=()=>{
    if(t!==token)return;
    const left=Math.max(0,end-Date.now()),s=Math.ceil(left/1000);
    setRing(left);
    if(s<=5&&s>0&&s!==last){last=s;SFX.tick()}
  };
  clock=setInterval(run,200);run();
}
function hostPick(p,d){
  const seat=seatOf(p.pid);
  if(seat<0||!G||G.mode!=='tv'||G.phase!=='choose'||G.lock[seat]||d.game!==MP.main.game||d.round!==G.round){sendState(p);return}
  const idx=G.m.p[seat].hand.findIndex(c=>c.id===d.id);
  if(idx<0||!playable(G.m,seat,G.m.p[seat].hand[idx])){sendState(p);return}
  lockSeat(seat,idx);
}
function lockSeat(seat,idx){
  const c=G.m.p[seat].hand.splice(idx,1)[0];
  G.chosen[seat]=c;G.lock[seat]=true;
  tvLocked(seat);
  if(G.lock[0]&&G.lock[1]){G.phase='collect';stopClock();hw({phase:'reveal',lk:[true,true]});later(reveal,700)}
  else hw({lk:G.lock.slice()});
}
function tvLocked(i){
  const card=backEl();setSlot(i,card);fly(card,fighter(i).getBoundingClientRect());pose(i,'ready');SFX.play();
  const other=1-i;
  say(G.lock[other]?'Both locked in':`${G.names[i]} has locked in`,G.lock[other]?'':`Waiting for ${G.names[other]}…`);
}
function hostWatch(){
  if(!MP||MP.role!=='host'||!G||G.mode!=='tv'||G.phase==='over')return;
  const now=Date.now();
  if(G.phase==='choose'&&now>=G.deadline){
    for(const i of [0,1])if(!G.lock[i]&&G.phase==='choose'){
      const open=G.m.p[i].hand.map((c,k)=>[c,k]).filter(([c])=>playable(G.m,i,c));
      if(open.length)lockSeat(i,pick(open)[1]);
    }
  }
  for(const i of [0,1]){
    const p=MP.players.get(MP.seatPid[i]);
    if(!p)continue;
    if(p.online&&now-p.seen>10000){p.online=false;p.off=now;MP.main.off[i]=true;hw({off:MP.main.off.slice()})}
    if(!p.online&&p.off&&now-p.off>OFF_LIMIT){hostEnd({seat:1-i,reason:'left'});return}
  }
  rejoinRender();
}
function hostEnd(end){
  if(!G||G.mode!=='tv'||G.phase==='over')return;
  token++;G.phase='over';
  tvEnding(end,'');
}
/* after each round the phones get the result, the new collections and any pending effects */
function mpBetween(r,w){
  const last={round:G.round,ids:G.chosen.map(c=>c.id),el:r.el,vals:r.vals,w,low:!!r.low,ev:r.events};
  hw({phase:'between',last,bank:G.m.p.map(p=>p.bank.map(c=>c.id)),pend:G.m.pend});
}
function tvEnding(end,last){
  const w=end.seat;
  stopClock();G.phase='over';
  for(const i of [0,1])status(i);
  $('#stage').classList.remove('finale');
  const reason=end.reason||(end.set?'set':'blocked');
  let title,why='';
  if(w==null){title='Match ended';say(title)}
  else{
    title=`${G.names[w]} wins!`;
    pose(w,'cheer');pose(1-w,'down');SFX.victory();banner(title,'big');say(title);
    why=end.set?(new Set(end.set.map(c=>c.el)).size===1?`Three ${end.set[0].el} cards in three colors.`:'One of each element in three colors.')
      :reason==='blocked'?`${G.names[1-w]} holds only ${end.blocked} cards, and ${end.blocked} is blocked.`
      :`${G.names[1-w]} left the match.`;
  }
  hw({phase:'over',status:'over',end:{seat:w,reason,blocked:end.blocked||null,set:(end.set||[]).map(c=>c.id)},bank:G.m.p.map(p=>p.bank.map(c=>c.id))});
  later(()=>{
    const k=w==null?{color:PENGUINS.yellow}:info(w);
    show(`<div class="panel">${bust(k.color,k.hat)}<h2>${esc(title)}</h2><p>${esc(why)}</p><div class="row" id="set"></div>${last?`<p class="quiet">${esc(last)}</p>`:''}
      <div class="row"><button class="btn primary" id="again">Rematch</button><button class="btn" id="dojo">End match</button></div></div>`);
    (end.set||[]).forEach(c=>$('#set').append(cardEl(c)));
    $('#again').onclick=hostRematch;
    $('#dojo').onclick=goHome;
  },2300);
}

/* ================= player: a phone ================= */
function joinDialog(preset=''){
  show(`<div class="panel"><h2>Join a match</h2><p>Enter the code shown on the TV.</p>
    <input id="jCode" class="field code" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="CODE" aria-label="Match code" value="${esc(preset)}">
    <input id="jName" class="field" maxlength="14" autocomplete="nickname" placeholder="Your name" aria-label="Your name" value="${esc(lsGet('emberfrost-name')||'')}">
    <div class="quiet" id="jErr" role="status"></div>
    <div class="row"><button class="btn primary" id="jGo">Join</button><button class="btn" id="jX">Cancel</button></div></div>`);
  const err=t=>{$('#jErr').textContent=t};
  $('#jCode').oninput=e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z]/g,'')};
  $('#jX').onclick=hide;
  if(preset&&!$('#jName').value)$('#jName').focus({preventScroll:true});
  $('#jGo').onclick=async()=>{
    const code=$('#jCode').value.trim().toUpperCase(),name=clean($('#jName').value);
    if(code.length!==4)return err('The code has four letters.');
    if(!name)return err('Type a name for the scoreboard.');
    $('#jGo').disabled=true;err('Joining…');
    const r=await playerJoin(code,name);
    if(r){err(r);$('#jGo').disabled=false}
  };
}
async function playerJoin(code,name){
  if(MP)return 'Leave the current match first.';
  lsSet('emberfrost-name',name);
  const P={role:'player',code,name,main:{status:'lobby'},seat:null,hand:[],mine:null,sel:null,online:false,loaded:false,closing:false,closed:false,full:'',tries:0,peer:null,conn:null,end:0,lastTick:99,hsig:'',lastRes:0,overSeen:false,fresh:[],retry:null,tick:null};
  MP=P;
  const r=await padConnect(true);
  if(r){padTeardown(P);if(MP===P)MP=null;return r}
  hide();showScreen('pad');wake();padRender();
  P.ran=P.heard=Date.now();
  P.tick=setInterval(()=>{
    if(MP!==P)return;
    const now=Date.now();
    if(now-P.ran>4000)P.heard=now;          /* the phone was asleep: give the link a moment */
    P.ran=now;
    if(P.online&&!P.closing){
      if(now-(P.pinged||0)>3000){P.pinged=now;send(P.conn,{t:'ping'})}
      if(now-P.heard>12000)padLost();
    }
    const left=P.end-now;padTime(left);
    const s=Math.ceil(left/1000);
    if(left>0&&s<=5&&s!==P.lastTick&&padCan()){P.lastTick=s;SFX.tick()}
  },200);
  return '';
}
/* one attempt to reach the TV; the first attempt reports why it failed, later ones retry quietly */
function padConnect(first){
  const P=MP;
  return new Promise(resolve=>{
    let settled=false;
    const fin=v=>{if(settled)return;settled=true;clearTimeout(to);resolve(v)};
    const to=setTimeout(()=>{
      if(first)fin('Couldn’t connect to the TV. Join the same Wi-Fi as the TV, turn off any VPN, and check that the TV still shows the code.');
      else{settled=true;padLost()}
    },15000);
    P.onFirst=m=>{if(m==='ok')fin('');else fin(m)};
    (async()=>{
      try{if(!P.peer||P.peer.destroyed||P.peer.disconnected){try{P.peer&&P.peer.destroy()}catch(e){}P.peer=await openPeer(null)}}
      catch(e){if(first)fin(netErr(e));else{settled=true;clearTimeout(to);padLost()}return}
      if(MP!==P||P.closing)return fin('');
      const peer=P.peer;
      peer.on('error',e=>{
        if(e&&e.type==='peer-unavailable'){first?fin('No match with that code.'):(settled||(settled=true,clearTimeout(to),padLost()))}
      });
      const conn=peer.connect(NETID+P.code,{reliable:true,serialization:'json'});
      P.conn=conn;
      conn.on('open',()=>send(conn,{t:'join',pid:PID,name:P.name,color:save.color,hat:save.hat}));
      conn.on('data',d=>padMsg(conn,d));
      conn.on('close',()=>{if(P.conn===conn)padLost()});
      conn.on('error',()=>{});
    })();
  });
}
function padMsg(conn,d){
  const P=MP;
  if(!P||P.role!=='player'||P.conn!==conn||!d||typeof d!=='object')return;
  P.heard=Date.now();
  if(d.t==='pong')return;
  if(d.t==='full'){
    P.full=d.why==='started'?'This match has already started.':'This match already has two players.';
    P.closing=true;padTeardown(P);
    if(P.onFirst){const f=P.onFirst;P.onFirst=null;f(P.full)}
    return;
  }
  if(d.t==='closed'){P.closed=true;P.closing=true;padTeardown(P);padRender();return}
  if(d.t!=='state'||!d.main)return;
  const prev=P.hand.map(c=>c.id),m=d.main;
  P.online=true;P.tries=0;P.loaded=true;
  P.main=m;P.seat=d.seat;P.mine=d.mine;
  P.color=Object.hasOwn(PENGUINS,d.color)?d.color:save.color;P.hat=hatOk(d.hat)?d.hat:'none';P.taken=Array.isArray(d.taken)?d.taken:[];
  P.hand=(d.hand||[]).map(i=>CARDS[i]).filter(Boolean);
  P.fresh=P.hand.filter(c=>!prev.includes(c.id)).map(c=>c.id);
  if(P.sel!=null&&!P.hand.some(c=>c.id===P.sel))P.sel=null;
  P.end=m.phase==='choose'&&P.mine==null?Date.now()+(d.left||0):0;
  if(P.onFirst){const f=P.onFirst;P.onFirst=null;f('ok')}
  if(P.screenReady!==false)padRender();
}
function padLost(){
  const P=MP;
  if(!P||P.role!=='player'||P.closing)return;
  P.online=false;P.end=0;
  try{P.conn&&P.conn.close()}catch(e){}
  P.conn=null;
  padRender();
  clearTimeout(P.retry);
  if(P.tries>=14){padRender();return}
  const wait=Math.min(1500+P.tries*700,6000);P.tries++;
  P.retry=setTimeout(()=>{if(MP===P&&!P.closing){padConnect(false).then(r=>{if(r&&MP===P)padRender()})}},wait);
}
function padTeardown(P){
  P.closing=true;clearTimeout(P.retry);clearInterval(P.tick);
  try{P.conn&&P.conn.close()}catch(e){}
  setTimeout(()=>{try{P.peer&&P.peer.destroy()}catch(e){}},400);
}
const padCan=()=>{const P=MP,m=P&&P.main;return !!(P&&P.seat!=null&&P.online&&m&&m.status==='play'&&m.phase==='choose'&&P.mine==null)};
function padTime(left){
  const P=MP,on=!!P&&P.role==='player'&&padCan();
  const bar=$('#padTime');bar.style.visibility=on?'visible':'hidden';
  if(!on)return;
  bar.querySelector('i').style.width=Math.max(0,Math.min(100,left/200))+'%';
  bar.classList.toggle('low',left<=5000);
  $('#padSecs').textContent=Math.max(0,Math.ceil(left/1000))+'s';
}
function padLock(){
  const P=MP;
  if(!padCan()||P.sel==null)return;
  const c=P.hand.find(k=>k.id===P.sel);if(!c)return;
  const blk=P.main.pend&&P.main.pend.block?P.main.pend.block[P.seat]:null;
  if(c.el===blk)return;
  send(P.conn,{t:'pick',game:P.main.game,round:P.main.round,id:c.id});
  P.mine=c.id;P.hand=P.hand.filter(k=>k.id!==c.id);P.sel=null;P.end=0;
  try{navigator.vibrate&&navigator.vibrate(30)}catch(e){}
  padRender();
}
const rackHTML=ids=>ELS.map(e=>`<div class="col">${(ids||[]).map(i=>CARDS[i]).filter(c=>c.el===e).map(c=>`<div class="mini c-${c.col}">${glyph(e)}</div>`).join('')||`<div class="mini hole">${glyph(e)}</div>`}</div>`).join('');
function describeLast(l,names,me){
  const w=l.w;let head,detail;
  if(w<0){head='Tie';detail=`Both ${l.el[0]} at ${l.vals[0]}. No card is scored.`}
  else{
    head=w===me?'You win the round':names[w]+' wins the round';
    detail=l.el[0]!==l.el[1]?{fire:'Fire beats snow.',snow:'Snow beats water.',water:'Water beats fire.'}[l.el[w]]
      :`${l.vals[w]} against ${l.vals[1-w]}${l.low?', and the lower number wins':''}.`;
  }
  const fx=(l.ev||[]).map(ev=>describeEv(ev,names,me)).join(' ');
  return {head,detail:[detail,fx].filter(Boolean).join(' ')};
}
function padArena(list,sig){
  const a=$('#padArena');
  if(a.dataset.sig===sig)return;
  a.dataset.sig=sig;
  [...a.children].forEach(c=>{if(!c.classList.contains('dojo'))c.remove()});
  list.forEach(el=>a.append(el));
}
function padRender(){
  const P=MP;if(!P||P.role!=='player')return;
  const m=P.main,seat=P.seat;
  const names=[0,1].map(i=>clean(m.seats&&m.seats[i]&&m.seats[i].name)||'Player '+(i+1));
  $('#padCode').textContent='Code '+P.code;
  const seated=seat!=null&&m.status!=='lobby'&&m.status!=='closed';
  $('#padVs').hidden=$('#padRacks').hidden=!seated;
  const say2=(a,b='')=>{$('#padState').textContent=a;$('#padSub').textContent=b};
  let arena=[],sig='none',lobby=false;
  if(seated){
    const op=1-seat;
    const who=(el,i,tail)=>{el.innerHTML=bust(PENGUINS[m.seats[i]&&m.seats[i].color]||PENGUINS[i?'red':'blue'],m.seats[i]&&m.seats[i].hat)+'<b></b>';el.querySelector('b').textContent=names[i]+tail};
    who($('#padMe'),seat,' (you)');who($('#padOp'),op,'');
    $('#padRackMe').innerHTML=rackHTML(m.bank&&m.bank[seat]);$('#padRackOp').innerHTML=rackHTML(m.bank&&m.bank[op]);
    const opLocked=!!(m.lk&&m.lk[op]),opOff=!!(m.off&&m.off[op]);
    const mine=P.mine!=null?CARDS[P.mine]:null;
    if(m.phase==='intro')say2('Get ready','Bow to your opponent.');
    else if(m.phase==='choose'){
      const blk=m.pend&&m.pend.block?m.pend.block[seat]:null;
      if(mine){
        say2('Locked in',opLocked?`${names[op]} has locked in too.`:opOff?`${names[op]} lost connection…`:`Waiting for ${names[op]}…`);
        arena=[cardEl(mine),backEl()].map((e,i)=>{if(i&&!opLocked)e.style.visibility='hidden';return e});
        sig='lock'+m.round+opLocked;
      }else say2('Pick a card',blk?`Your ${blk} cards are blocked this round.`:'Tap a card, then lock it in. If time runs out, a card is chosen for you.');
    }else if(m.phase==='reveal'){
      say2('Reveal!','Watch the TV.');
      arena=[mine?cardEl(mine):backEl(),backEl()];sig='rev'+m.round;
    }else if(m.phase==='between'&&m.last&&m.last.round===m.round){
      const t=describeLast(m.last,names,seat);
      say2(t.head,t.detail);
      const l=m.last,els=[0,1].map(i=>{const e=cardEl(CARDS[l.ids[i]],'div',l.el[i]);if(l.w>=0)e.classList.add(l.w===i?'win':'lose');return e});
      arena=seat?[els[1],els[0]]:els;sig='res'+m.round+m.ver;
      if(P.lastRes!==m.round){P.lastRes=m.round;SFX.flip()}
    }else if(m.phase==='over'&&m.end){
      const e=m.end,win=e.seat===seat;
      say2(e.seat==null?'Match ended':win?'You win!':names[e.seat]+' wins',
        e.set&&e.set.length?(new Set(e.set.map(i=>CARDS[i].el)).size===1?`Three ${CARDS[e.set[0]].el} cards in three colors.`:'One of each element in three colors.')
        :e.reason==='blocked'?`${win?names[op]:'You'} held only ${e.blocked} cards, and ${e.blocked} was blocked.`
        :e.reason==='left'?(win?`${names[op]} left the match.`:'You left the match.'):'');
      arena=(e.set||[]).map(i=>cardEl(CARDS[i]));sig='over'+m.game;
      if(!P.overSeen){P.overSeen=true;e.seat==null?0:win?SFX.victory():SFX.defeat()}
    }else say2('Waiting…','');
    if(m.phase!=='over')P.overSeen=false;
  }else if(!P.loaded)say2('Joining…');
  else if(seat==null&&m.status==='lobby'){
    say2('You’re in!','Pick a color and a hat while you wait for the host to start.');
    lobby=true;sig='peng'+P.color+P.hat;
    const d=document.createElement('div');d.className='padpeng';d.innerHTML=fighterSVG(PENGUINS[P.color],P.hat);arena=[d];
  }
  else if(seat==null)say2('This match is full','Two players are already fighting.');
  if(P.closed){say2('The host ended the match','Tap Leave to go back.');arena=[];sig='closed'}
  else if(!P.online&&P.loaded){
    if(P.tries>=14)say2('Lost connection to the TV','Check that the TV page is still open, then tap Leave and join again.');
    else say2('Reconnecting…','Hang on while we find the TV again.');
  }
  padArena(arena,sig);
  const cp=$('#padColors');cp.hidden=!lobby||!P.online||P.closed;
  const drawLook=()=>{
    const box=$('#padPick');lookTabs(cp,drawLook);
    if(lookTab==='hat')hatRack(box,P.hat,k=>{save.hat=k;persist();SFX.flip();send(P.conn,{t:'hat',hat:k})});
    else swatches(box,P.color,P.taken||[],k=>{save.color=k;persist();SFX.flip();send(P.conn,{t:'color',color:k})});
  };
  const cs=[P.color,P.hat,(P.taken||[]).join()].join('|');
  if(!cp.hidden&&cp.dataset.sig!==cs){
    if(!cp.firstChild)cp.innerHTML=LOOK_TABS+'<div id="padPick"></div>';
    cp.dataset.sig=cs;drawLook();
  }
  padHand();
  padTime(P.end?P.end-Date.now():0);
}
function padHand(){
  const P=MP,m=P.main,h=$('#padHand');
  const can=padCan();
  const blk=m.pend&&m.pend.block&&P.seat!=null?m.pend.block[P.seat]:null;
  const sig=[can,P.sel,blk,P.hand.map(c=>c.id).join()].join('|');
  const btn=$('#padLock');
  btn.hidden=!can;
  if(can){const c=P.hand.find(k=>k.id===P.sel);btn.disabled=!c;btn.textContent=c?`Lock in ${NAME[c.el]} ${c.v}`:'Pick a card first'}
  if(sig===P.hsig)return;
  P.hsig=sig;h.innerHTML='';
  P.hand.forEach(c=>{
    const b=cardEl(c,'button'),ok=c.el!==blk;
    if(!ok)b.classList.add('sealed');
    if(c.id===P.sel)b.classList.add('picked');
    if(P.fresh&&P.fresh.includes(c.id))b.classList.add('dealt');
    b.disabled=!can||!ok;
    b.onclick=()=>{P.sel=P.sel===c.id?null:c.id;SFX.flip();padRender()};
    h.append(b);
  });
  P.fresh=[];
}

function mpLeave(){
  if(!MP)return;
  const m=MP;MP=null;
  clearInterval(m.watch);clearInterval(m.net);clearInterval(m.tick);clearTimeout(m.retry);
  try{
    if(m.role==='host'){
      for(const p of m.players.values())send(p.conn,{t:'closed'});
      setTimeout(()=>{try{m.peer.destroy()}catch(e){}},500);
    }else{
      if(m.conn&&m.conn.open)send(m.conn,{t:'leave'});
      m.closing=true;setTimeout(()=>{try{m.conn&&m.conn.close()}catch(e){}try{m.peer&&m.peer.destroy()}catch(e){}},400);
    }
  }catch(e){}
  unwake();
  $('#rejoin').hidden=true;$('#rejoin').dataset.sig='';$('#lobbyQR').dataset.code='';
  document.body.classList.remove('tv');
}

/* ---- wiring ---- */
$('#btnHost').onclick=hostStart;
$('#btnJoin').onclick=()=>joinDialog();
$('#btnStartMatch').onclick=hostBegin;
$('#btnLobbyBack').onclick=goHome;
document.querySelectorAll('.fs').forEach(b=>{b.onclick=fullscreen});
let padLeaveArmed=false;
$('#padLock').onclick=padLock;
$('#padLeave').onclick=()=>{
  const b=$('#padLeave'),P=MP;
  const risky=P&&P.role==='player'&&P.seat!=null&&P.main&&P.main.status==='play'&&P.main.phase!=='over'&&!P.closed&&P.online;
  if(padLeaveArmed||!risky){padLeaveArmed=false;b.textContent='Leave';goHome();return}
  padLeaveArmed=true;b.textContent='Tap again to leave';setTimeout(()=>{padLeaveArmed=false;b.textContent='Leave'},2500);
};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden||!MP)return;
  wake();
  if(MP.role==='player'&&!MP.closing&&!MP.online&&MP.loaded){clearTimeout(MP.retry);MP.tries=Math.min(MP.tries,6);padLost()}
});
mpInit();
/* opened from the QR code: go straight to joining */
const linked=(new URLSearchParams(location.search).get('join')||'').toUpperCase();
if(/^[A-Z]{4}$/.test(linked)&&!$('#btnJoin').disabled)joinDialog(linked);
