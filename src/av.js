/* ===== sound and original music ===== */
let ac,musicBus,musicTimer=null,step=0,nextAt=0,tense=false;
function audio(){
  try{
    ac=ac||new (window.AudioContext||window.webkitAudioContext)();
    if(ac.state==='suspended')ac.resume();
    return ac;
  }catch(e){return null}
}
function note(f,dur,{type='triangle',at,vol=.12,to,out}={}){
  const a=audio();if(!a)return;
  const t=at??a.currentTime,o=a.createOscillator(),g=a.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);
  if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);
  g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g).connect(out||a.destination);o.start(t);o.stop(t+dur+.02);
}
function noise(dur,{freq=1000,to,vol=.2,q=1,type='bandpass',when=0}={}){
  const a=audio();if(!a)return;
  const t=a.currentTime+when,n=Math.ceil(a.sampleRate*dur),buf=a.createBuffer(1,n,a.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();
  s.buffer=buf;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(freq,t);
  if(to)f.frequency.exponentialRampToValueAtTime(to,t+dur);
  g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol,t+dur*.25);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(f).connect(g).connect(a.destination);s.start(t);
}
const later0=(f,v,d,ty,w,to)=>{const a=audio();if(a)note(f,d,{type:ty,at:a.currentTime+w,vol:v,to})};
const fxs={
  play:()=>{noise(.16,{freq:900,to:3000,vol:.12})},
  flip:()=>{noise(.09,{freq:2500,vol:.14})},
  drum:()=>{for(let i=0;i<7;i++)later0(105,.07+i*.022,.12,'sine',i*.085,55)},
  gong:()=>{[98,147.500,196.800,293].forEach((f,i)=>later0(f,.16/(i+1),2.200,'sine',0))},
  fire:()=>{noise(.8,{freq:200,to:1800,vol:.32,q:.6});noise(.6,{freq:700,to:90,vol:.45,type:'lowpass',when:.7})},
  water:()=>{noise(.85,{freq:350,to:1400,vol:.3,q:1.500});noise(.7,{freq:1800,to:300,vol:.34,when:.75});later0(260,.1,.3,'sine',.78,700)},
  snow:()=>{noise(.95,{freq:2600,to:5200,vol:.18,q:3});[1568,2093,2637,3136].forEach((f,i)=>later0(f,.06,.35,'sine',.75+i*.06))},
  hit:()=>{later0(130,.35,.28,'sine',0,40);noise(.18,{freq:400,vol:.25,type:'lowpass'})},
  tie:()=>{later0(220,.12,.3,'square',0,110);noise(.3,{freq:1200,vol:.2})},
  charge:()=>{noise(1,{freq:120,to:3200,vol:.22,q:2});later0(110,.14,1,'sawtooth',0,660)},
  finish:()=>{noise(1.100,{freq:2000,to:60,vol:.6,type:'lowpass'});[98,147,196,294,392].forEach((f,i)=>later0(f,.2/(1+i*.4),1.800,'sine',0))},
  power:()=>[587,880,1175,1760].forEach((f,i)=>later0(f,.07,.3,'triangle',i*.07)),
  tick:()=>later0(1000,.06,.06,'square',0),
  victory:()=>[294,370,440,587,740].forEach((f,i)=>later0(f,.16,i===4?.9:.22,'triangle',i*.14)),
  defeat:()=>[440,349,294,220].forEach((f,i)=>later0(f,.13,.5,'triangle',i*.22))
};
const SFX=Object.fromEntries(Object.entries(fxs).map(([k,f])=>[k,()=>{if(!save.mute)f()}]));

/* an original four-bar dojo loop: plucked strings over a soft drum */
const SCALE={a:146.830,b:164.810,c:196,d:220,e:246.940,f:293.660,g:329.630,h:392,i:440,j:493.880};
const MELODY=('f . . h i . h . g . f . d . . . '+
              'g . . i j . i . h . g . f . . . '+
              'i . h . g . f . d . f . g . . . '+
              'f . d . c . d . f . . . . . . .').split(' ');
const BASS=['a','d','c','a'];
function schedule(){
  const a=audio();if(!a)return;
  const beat=60/(tense?132:92)/2;
  while(nextAt<a.currentTime+.25){
    const s=step%64,bar=Math.floor(s/16),m=MELODY[s];
    const o={at:nextAt,out:musicBus};
    if(!tense&&m&&m!=='.'){note(SCALE[m],.7,{...o,vol:.5});note(SCALE[m]*2,.25,{...o,type:'sine',vol:.14})}
    if(s%8===0)note(SCALE[BASS[bar]]/2,1.600,{...o,type:'sine',vol:.55});
    if(s%8===0||s%16===11)note(95,.22,{...o,type:'sine',vol:.8,to:45});
    if(tense?s%2===0:s%8===4)note(820,.04,{...o,type:'square',vol:.08});
    if(tense&&s%4===2)note(SCALE.a,.2,{...o,vol:.3});
    step++;nextAt+=beat;
  }
}
function startMusic(){
  if(musicTimer||!save.music)return;
  const a=audio();if(!a)return;
  musicBus=a.createGain();musicBus.gain.value=.16;musicBus.connect(a.destination);
  step=0;nextAt=a.currentTime+.05;musicTimer=setInterval(schedule,80);
}
function stopMusic(){
  clearInterval(musicTimer);musicTimer=null;
  if(musicBus){musicBus.disconnect();musicBus=null}
}
addEventListener('visibilitychange',()=>{if(document.hidden)stopMusic();else if(G)startMusic()});

/* ===== element attacks, drawn on the stage canvas ===== */
let parts=[],attacks=[],rings=[],stars=[],fxOn=false,cv,cx;
const PAL={fire:['#ff5a2a','#ff9a2f','#ffd45e','#fff1b0'],water:['#2f7de0','#48b0ff','#9fdcff','#eaf8ff'],snow:['#ffffff','#e4f6ff','#b8ddff'],tie:['#fff1c4','#f5c451','#ffffff']};
const R=(a,b)=>a+Math.random()*(b-a);
function part(x,y,vx,vy,r,c,life=1,g=0,fade=.025,shape=0){parts.push({x,y,vx,vy,r,c,life,g,fade,shape,a:R(0,6.280)})}
function sizeCanvas(){
  cv=$('#fxc');cx=cv.getContext('2d');
  const d=Math.min(devicePixelRatio||1,2);
  if(cv.width!==Math.round(cv.clientWidth*d)||cv.height!==Math.round(cv.clientHeight*d)){cv.width=cv.clientWidth*d;cv.height=cv.clientHeight*d}
  cx.setTransform(d,0,0,d,0,0);
}
function burst(el,x,y,n=80){
  for(let i=0;i<n;i++){
    const an=R(0,6.283),sp=R(1,9),c=pick(PAL[el]);
    if(el==='fire')part(x,y,Math.cos(an)*sp,Math.sin(an)*sp-2,R(4,12),c,1,-.09,.024);
    else if(el==='water')part(x,y,Math.cos(an)*sp*.8,Math.sin(an)*sp-4,R(2,8),c,1,.34,.02);
    else if(el==='snow')part(x,y,Math.cos(an)*sp,Math.sin(an)*sp,R(3,9),c,1,.06,.018,1);
    else part(x,y,Math.cos(an)*sp,Math.sin(an)*sp,R(2,6),c,1,0,.035);
  }
  rings.push({x,y,r:8,life:1,c:PAL[el][1]});
  stars.push({x,y,life:1,r:34+n*.35,c:PAL[el][2%PAL[el].length]});
  kick();
}
const blob=(x,y,r,c)=>{cx.fillStyle=c;cx.beginPath();cx.arc(x,y,Math.max(0,r),0,7);cx.fill()};
const ink=(w=3)=>{cx.strokeStyle='#160d14';cx.lineWidth=w;cx.lineJoin='round';cx.stroke()};
/* every attack draws itself from t = 0 to 1; k holds where it starts (from), lands (to), the floor and its size */
const MOVES={
 fire:[
  {name:'Ember Falcon',dur:760,draw(k,t,e,now){
    const x=k.from.x+(k.to.x-k.from.x)*e,y=k.from.y+(k.to.y-k.from.y)*e-Math.sin(e*Math.PI)*k.H*.3,r=(14+e*16)*k.s;
    for(let i=0;i<8;i++)part(x+R(-6,6),y+R(-6,6),-k.dir*R(0,3),R(-1.500,.5),R(5,r*.8),pick(PAL.fire),.9,-.05,.045);
    cx.save();cx.translate(x,y);cx.scale(k.dir,1);cx.fillStyle='#ffb23a';
    const flap=Math.sin(now/50)*r*.5;
    for(const s of [-1,1]){cx.beginPath();cx.moveTo(0,0);cx.quadraticCurveTo(-r*.6,s*(r*2+flap),-r*2.600,s*(r*1.600+flap));cx.quadraticCurveTo(-r*1.200,s*r*.7,-r*1.500,0);cx.fill();ink(2)}
    blob(0,0,r*.8,'#fff1b0');ink();
    cx.fillStyle='#ff7a2f';cx.beginPath();cx.moveTo(r*.6,-r*.3);cx.lineTo(r*1.600,0);cx.lineTo(r*.6,r*.3);cx.fill();blob(r*.2,-r*.25,r*.12,'#160d14');cx.restore();
  }},
  {name:'Flame Serpent',dur:980,draw(k,t,e){
    const at=u=>({x:k.from.x+(k.to.x-k.from.x)*u,y:k.from.y+(k.to.y-k.from.y)*u+Math.sin(u*Math.PI*3)*k.H*.13*(1-u*.4)});
    for(let i=15;i>0;i--){const u=e-i*.028;if(u<0)continue;const p=at(u),r=(19-i)*k.s;blob(p.x,p.y,r,i%2?'#ff7a2f':'#ff5a2a');ink(2.500);blob(p.x,p.y,r*.45,'#ffd45e');if(Math.random()<.4)part(p.x,p.y,R(-1,1),R(-2,0),R(3,7),pick(PAL.fire),.8,-.05,.05)}
    const h=at(e),q=at(Math.max(0,e-.03)),a=Math.atan2(h.y-q.y,h.x-q.x||k.dir),r=22*k.s;
    cx.save();cx.translate(h.x,h.y);cx.rotate(a);
    cx.fillStyle='#ffd45e';cx.beginPath();cx.moveTo(-r*.4,-r*.7);cx.lineTo(-r*1.500,-r*1.700);cx.lineTo(r*.2,-r*.8);cx.moveTo(-r*.4,r*.7);cx.lineTo(-r*1.500,r*1.700);cx.lineTo(r*.2,r*.8);cx.fill();ink(2);
    cx.fillStyle='#ff5a2a';cx.beginPath();cx.moveTo(-r,-r*.8);cx.quadraticCurveTo(r*.6,-r*1.100,r*1.700,-r*.25);cx.lineTo(r*.4,0);cx.lineTo(r*1.500,r*.6);cx.quadraticCurveTo(0,r*1.200,-r,r*.8);cx.closePath();cx.fill();ink();
    blob(r*.25,-r*.4,r*.24,'#fff');blob(r*.33,-r*.4,r*.12,'#160d14');cx.restore();
  }},
  {name:'Meteor Fall',dur:1000,draw(k,t){
    [[0,-.34,-34],[.16,-.12,30],[.32,-.24,0]].forEach(([delay,off,dx],i)=>{
      const u=(t-delay)/(1-delay-(2-i)*.1);if(u<0||u>1)return;
      const sx=k.to.x+off*k.W*k.dir,x=sx+(k.to.x+dx-sx)*u,y=-30+(k.to.y+30)*u*u,r=(13+i*3)*k.s;
      for(let j=0;j<4;j++)part(x+R(-5,5),y-R(0,r),R(-1,1),R(-3,-1),R(4,r),pick(PAL.fire),.8,0,.05);
      blob(x,y,r,'#8a3418');ink();blob(x-r*.2,y+r*.2,r*.55,'#ff9a2f');
      if(u>.93)burst('fire',x,y,14);
    });
  }}
 ],
 water:[
  {name:'Tidal Wave',dur:850,draw(k,t,e){
    const x=k.from.x+(k.to.x-k.from.x)*e,base=k.floor,h=k.H*(.16+.4*Math.sin(Math.min(1,e*1.150)*Math.PI*.6))*k.s,d=k.dir,W=k.W;
    const g=cx.createLinearGradient(0,base-h,0,base);g.addColorStop(0,'#bfeaffee');g.addColorStop(.3,'#48b0ffdd');g.addColorStop(1,'#2158b8bb');
    cx.fillStyle=g;cx.beginPath();cx.moveTo(x-d*W*.42,base);
    cx.quadraticCurveTo(x-d*W*.16,base-h*.2,x-d*30,base-h*.85);cx.quadraticCurveTo(x+d*24,base-h*1.150,x+d*46,base-h*.62);
    cx.quadraticCurveTo(x+d*8,base-h*.78,x+d*10,base-h*.45);cx.quadraticCurveTo(x+d*20,base-h*.15,x+d*56,base);cx.fill();ink();
    for(let i=0;i<4;i++)part(x+d*R(10,46),base-h*R(.6,1),d*R(1,5),R(-4,0),R(2,5),pick(PAL.water),.8,.3,.04);
  }},
  {name:'Geyser',dur:1000,draw(k,t,e,now){
    const x=k.to.x,base=k.floor;
    if(t<.4){for(let i=0;i<3;i++)part(x+R(-40,40)*(1-t),base,R(-.5,.5),R(-3,-1),R(3,7),pick(PAL.water),.7,.1,.04);
      cx.save();cx.translate(x,base);cx.scale(1,.25);blob(0,0,20+t*90,'#48b0ff99');cx.restore();return}
    const u=Math.min(1,(t-.4)/.3),h=(base-k.to.y+k.H*.3*k.s)*u,w=34*k.s;
    cx.beginPath();cx.moveTo(x-w*1.400,base);
    for(let i=0;i<=8;i++){const y=base-h*i/8;cx.lineTo(x-w*(.8+Math.sin(now/45+i*1.700)*.2),y)}
    cx.quadraticCurveTo(x,base-h-w*1.600,x+w*.8,base-h);
    for(let i=8;i>=0;i--){const y=base-h*i/8;cx.lineTo(x+w*(.8+Math.sin(now/45+i*2.300)*.2),y)}
    cx.lineTo(x+w*1.400,base);cx.fillStyle='#48b0ffd8';cx.fill();ink();
    cx.strokeStyle='#eaf8ff';cx.lineWidth=6;cx.beginPath();cx.moveTo(x-w*.3,base-8);cx.lineTo(x-w*.3,base-h*.9);cx.stroke();
    for(let i=0;i<5;i++)part(x+R(-w,w),base-h,R(-5,5),R(-6,-1),R(3,7),pick(PAL.water),.9,.35,.03);
  }},
  {name:'Tide Orb',dur:1050,draw(k,t,e,now){
    const grow=Math.min(1,t/.38),u=Math.max(0,(t-.38)/.62),v=u*u;
    const x=k.from.x+(k.to.x-k.from.x)*v,y=k.from.y+(k.to.y-k.from.y)*v-Math.sin(v*Math.PI)*k.H*.1,r=(8+30*grow)*k.s;
    if(t<.38)for(let i=0;i<3;i++){const a=R(0,6.283),d=r*2.500;part(x+Math.cos(a)*d,y+Math.sin(a)*d,-Math.cos(a)*d/14,-Math.sin(a)*d/14,R(2,5),pick(PAL.water),.7,0,.05)}
    else part(x,y,-k.dir*R(0,2),R(-2,2),R(4,9),pick(PAL.water),.8,.2,.05);
    blob(x,y,r,'#2f7de0');ink();
    cx.strokeStyle='#bfeaff';cx.lineWidth=4;for(let i=0;i<3;i++){cx.beginPath();const a=now/90+i*2.094;cx.arc(x,y,r*(.3+i*.22),a,a+2.200);cx.stroke()}
    blob(x-r*.35,y-r*.4,r*.18,'#fff');
  }}
 ],
 snow:[
  {name:'Blizzard',dur:850,draw(k){
    for(let i=0;i<8;i++){const life=R(.6,1);part(k.from.x+R(-10,20),k.from.y+R(-38,38)*k.s,(k.to.x-k.from.x)/R(22,34),(k.to.y-k.from.y)/30+R(-1.600,1.600),R(2,8),pick(PAL.snow),life,0,life/36,i<3?1:0)}
  }},
  {name:'Icicle Volley',dur:1000,draw(k,t){
    for(let i=0;i<6;i++){
      const u=(t-i*.09)/.5;if(u<0||u>1)continue;
      const dy=(i-2.500)*14,lift=Math.sin(u*Math.PI)*(i%2?-1:1)*k.H*.12;
      const x=k.from.x+(k.to.x-k.from.x)*u,y=k.from.y+(k.to.y+dy-k.from.y)*u+lift,u2=u+.04;
      const a=Math.atan2(k.from.y+(k.to.y+dy-k.from.y)*u2+Math.sin(u2*Math.PI)*(i%2?-1:1)*k.H*.12-y,(k.to.x-k.from.x)*.04),r=15*k.s;
      cx.save();cx.translate(x,y);cx.rotate(a);cx.beginPath();cx.moveTo(r*1.700,0);cx.lineTo(-r*.6,-r*.55);cx.lineTo(-r*1.800,0);cx.lineTo(-r*.6,r*.55);cx.closePath();cx.fillStyle='#cdeeff';cx.fill();ink(2.500);cx.strokeStyle='#fff';cx.lineWidth=2;cx.beginPath();cx.moveTo(-r,0);cx.lineTo(r,0);cx.stroke();cx.restore();
      part(x,y,0,R(-.5,.5),R(2,4),'#fff',.6,0,.05,1);
      if(u>.9)burst('snow',x,y,7);
    }
  }},
  {name:'Great Flake',dur:980,draw(k,t,e,now){
    const x=k.from.x+(k.to.x-k.from.x)*e,y=k.from.y+(k.to.y-k.from.y)*e-Math.sin(e*Math.PI)*k.H*.16,r=(16+34*Math.min(1,t*1.600))*k.s;
    cx.save();cx.translate(x,y);cx.rotate(now/110*k.dir);cx.lineCap='round';
    for(const [w,c] of [[13,'#160d14'],[7,'#eaf8ff']]){cx.strokeStyle=c;cx.lineWidth=w;cx.beginPath();for(let i=0;i<6;i++){const a=i*1.047,co=Math.cos(a),si=Math.sin(a);cx.moveTo(0,0);cx.lineTo(co*r,si*r);for(const s of [-.6,.6]){cx.moveTo(co*r*.6,si*r*.6);cx.lineTo(co*r*.6+Math.cos(a+s)*r*.32,si*r*.6+Math.sin(a+s)*r*.32)}}cx.stroke()}
    blob(0,0,r*.2,'#b8ddff');cx.restore();
    part(x+R(-r,r),y+R(-r,r),-k.dir,R(0,1),R(2,5),'#fff',.8,0,.03,1);
  }}
 ],
 tie:[{name:'Standoff',dur:760,draw(k,t,e){
    for(let i=0;i<5;i++){part(k.from.x+(k.W/2-k.from.x)*e,k.from.y+R(-9,9),0,0,R(4,9),pick(PAL.tie),.7,0,.06);part(k.to.x+(k.W/2-k.to.x)*e,k.to.y+R(-9,9),0,0,R(4,9),pick(PAL.tie),.7,0,.06)}
  }}]
};
const lastMove={};
/* never the same move twice running */
function chooseMove(el){
  let i=Math.floor(Math.random()*MOVES[el].length);
  if(MOVES[el].length>1&&i===lastMove[el])i=(i+1)%MOVES[el].length;
  lastMove[el]=i;return MOVES[el][i];
}
/* an attack travels from one fighter to the other, then calls land() */
function attack(el,move,from,to,{s=1,delay=0,floor}={},land){
  if(reduced){land&&land();return}
  sizeCanvas();
  attacks.push({el,move,from,to,land,s,floor:floor??cv.clientHeight*.92,dir:Math.sign(to.x-from.x)||1,t:performance.now()+delay});
  kick();
}
/* power gathering around the winner before a finishing move */
function charge(el,at){
  if(reduced)return;
  sizeCanvas();
  attacks.push({el,from:at,to:at,s:1,dir:1,t:performance.now(),move:{dur:900,draw(k,t){
    for(let i=0;i<6;i++){const a=R(0,6.283),d=R(60,130);part(at.x+Math.cos(a)*d,at.y+Math.sin(a)*d,-Math.cos(a)*d/16,-Math.sin(a)*d/16,R(3,8),pick(PAL[el]),.75,0,.05,el==='snow'?1:0)}
    blob(at.x,at.y,14+t*34,PAL[el][1]+'55');
  }},quiet:true});
  kick();
}
function kick(){if(!fxOn&&cv){fxOn=true;requestAnimationFrame(frame)}}
function frame(now){
  const W=cv.clientWidth,H=cv.clientHeight;
  cx.clearRect(0,0,W,H);
  attacks=attacks.filter(k=>{
    if(now<k.t)return true;
    const t=Math.min(1,(now-k.t)/k.move.dur),e=t*t*(3-2*t);
    k.W=W;k.H=H;k.move.draw(k,t,e,now);
    if(t<1)return true;
    if(!k.quiet){burst(k.el,k.el==='tie'?W/2:k.to.x,k.to.y,k.el==='tie'?60:Math.round(90*k.s));k.land&&k.land()}
    return false;
  });
  parts=parts.filter(p=>(p.life-=p.fade)>0);
  for(const p of parts){
    p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;p.vx*=.985;p.a+=.1;
    cx.globalAlpha=Math.min(1,p.life*1.300);
    const r=p.r*(.4+.6*p.life);
    if(p.shape){cx.strokeStyle=p.c;cx.lineWidth=1.800;cx.beginPath();for(let i=0;i<3;i++){const a=p.a+i*1.047;cx.moveTo(p.x-Math.cos(a)*r,p.y-Math.sin(a)*r);cx.lineTo(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r)}cx.stroke()}
    else blob(p.x,p.y,r,p.c);
  }
  rings=rings.filter(g=>(g.life-=.05)>0);
  for(const g of rings){g.r+=11;cx.globalAlpha=g.life;cx.strokeStyle=g.c;cx.lineWidth=7*g.life;cx.beginPath();cx.arc(g.x,g.y,g.r,0,7);cx.stroke()}
  /* comic-book impact star */
  stars=stars.filter(s=>(s.life-=.07)>0);
  for(const s of stars){
    cx.globalAlpha=Math.min(1,s.life*1.600);const r=s.r*(1.250-s.life*.4);
    cx.beginPath();for(let i=0;i<20;i++){const a=i*.314,d=i%2?r*.45:r*(i%4?1:.75);cx[i?'lineTo':'moveTo'](s.x+Math.cos(a)*d,s.y+Math.sin(a)*d)}
    cx.closePath();cx.fillStyle=s.c;cx.fill();ink();
  }
  cx.globalAlpha=1;
  if(parts.length||attacks.length||rings.length||stars.length)requestAnimationFrame(frame);else{fxOn=false;cx.clearRect(0,0,W,H)}
}
const clearFx=()=>{parts=[];attacks=[];rings=[];stars=[]};
