/* ===== rules ===== */
const ELS=['fire','water','snow'];
const NAME={fire:'Fire',water:'Water',snow:'Snow'};
const BEATS={fire:'snow',snow:'water',water:'fire'};
const COLOR={r:'red',b:'blue',y:'yellow',g:'green',o:'orange',p:'purple'};
const CARDS=CARD_DATA.split(' ').map((s,id)=>{
  const m=/^([fws])([rbgyop])(\d+)(?::(\d+))?$/.exec(s);
  return {id,el:{f:'fire',w:'water',s:'snow'}[m[1]],col:COLOR[m[2]],v:+m[3],pw:+(m[4]||0)};
});
/* power numbers: 1 low wins, 2 +2, 3 -2, 4-6 discard one element, 7-12 discard one color,
   13-15 block, 16-18 element swap, 19-24 discard all of a color */
const DISCARD_EL={4:'snow',5:'water',6:'fire'};
const DISCARD_COL={7:'red',8:'blue',9:'green',10:'yellow',11:'orange',12:'purple'};
const BLOCK={13:'snow',14:'fire',15:'water'};
const SWAP={16:['water','fire'],17:['snow','water'],18:['fire','snow']};
const noPend=()=>({low:false,plus:[0,0],block:[null,null]});
const newMatch=()=>({p:[{hand:[],bank:[]},{hand:[],bank:[]}],pend:noPend()});

function findSet(bank){
  const by=ELS.map(e=>bank.filter(c=>c.el===e));
  for(const list of by){
    const seen=[];
    for(const c of list)if(!seen.some(x=>x.col===c.col)){seen.push(c);if(seen.length===3)return seen}
  }
  for(const a of by[0])for(const b of by[1])for(const c of by[2])
    if(a.col!==b.col&&a.col!==c.col&&b.col!==c.col)return [a,b,c];
  return null;
}
const playable=(m,seat,c)=>c.el!==m.pend.block[seat];

/* a and b are the cards already removed from each hand */
function resolveRound(m,a,b){
  const {low,plus}=m.pend,cards=[a,b],el=[a.el,b.el],events=[];
  m.pend=noPend();
  /* these two powers work as soon as the card is played, win or lose */
  cards.forEach((c,s)=>{
    if(c.pw===1){m.pend.low=true;events.push({k:'low',seat:s})}
    if(SWAP[c.pw]){
      const [from,to]=SWAP[c.pw];
      for(let i=0;i<2;i++)if(el[i]===from)el[i]=to;
      events.push({k:'swap',seat:s,from,to});
    }
  });
  let x=a.v,y=b.v;
  if(low&&el[0]===el[1])[x,y]=[y,x];
  x+=plus[0];y+=plus[1];
  const winner=el[0]!==el[1]?(BEATS[el[0]]===el[1]?0:1):x===y?-1:x>y?0:1;
  let end=null;
  if(winner>=0){
    const c=cards[winner],loser=1-winner,them=m.p[loser];
    m.p[winner].bank.push(c);
    /* every other power works only when its card scores */
    if(c.pw===2){m.pend.plus[winner]+=2;events.push({k:'plus',seat:winner})}
    if(c.pw===3){m.pend.plus[loser]-=2;events.push({k:'minus',seat:winner})}
    if(BLOCK[c.pw]){m.pend.block[loser]=BLOCK[c.pw];events.push({k:'block',seat:winner,el:BLOCK[c.pw]})}
    if(DISCARD_EL[c.pw]){
      const i=them.bank.map(k=>k.el).lastIndexOf(DISCARD_EL[c.pw]);
      if(i>=0)them.bank.splice(i,1);
      events.push({k:'discard',seat:winner,what:DISCARD_EL[c.pw],n:i>=0?1:0});
    }
    if(DISCARD_COL[c.pw]){
      let i=-1;
      for(const e of ELS){i=them.bank.findIndex(k=>k.el===e&&k.col===DISCARD_COL[c.pw]);if(i>=0)break}
      if(i>=0)them.bank.splice(i,1);
      events.push({k:'discard',seat:winner,what:DISCARD_COL[c.pw],n:i>=0?1:0});
    }
    if(c.pw>=19){
      const col=DISCARD_COL[c.pw-12],n=them.bank.length;
      them.bank=them.bank.filter(k=>k.col!==col);
      events.push({k:'discard',seat:winner,what:col,n:n-them.bank.length,all:true});
    }
    const set=findSet(m.p[winner].bank);
    if(set)end={seat:winner,set};
  }
  /* a player whose whole hand is blocked loses the match */
  if(!end)for(const s of [0,1]){
    const blk=m.pend.block[s];
    if(blk&&m.p[s].hand.every(c=>c.el===blk))end={seat:1-s,blocked:blk};
  }
  return {winner,el,vals:[a.v+plus[0],b.v+plus[1]],low:low&&el[0]===el[1],events,end};
}

/* five cards, drawn at random from the deck, not counting cards already in hand */
function drawHand(hand,deck){
  const rest=deck.filter(c=>!hand.includes(c));
  while(hand.length<5&&rest.length)hand.push(rest.splice(Math.floor(Math.random()*rest.length),1)[0]);
}

/* before the black belt, Sensei answers each card with one that beats it */
function senseiCounter(card,used){
  if(used.length>=6)used.length=0;
  const start=Math.floor(Math.random()*CARDS.length);
  for(let pass=0;pass<2;pass++){
    for(let i=0;i<CARDS.length;i++){
      const c=CARDS[(start+i)%CARDS.length];
      if(used.includes(c.col)||c.pw===1||SWAP[c.pw])continue;
      if(c.el!==card.el?BEATS[c.el]===card.el:c.v>card.v){used.push(c.col);return c}
    }
    used.length=0;
  }
}

/* belts: 5 points for a win, 1 for a loss; each belt costs 5 more than the last */
const BELTS=['No belt','White','Yellow','Orange','Green','Blue','Red','Purple','Brown','Black','Ninja'];
const threshold=r=>r*(r+1)/2*5;
function award(save,sensei,won){
  const before=save.rank;
  if(sensei&&won){if(save.rank<10)save.rank++}
  else if(save.rank<9){
    save.xp+=won?5:1;
    if(save.xp>=threshold(save.rank+1))save.rank++;
  }
  return save.rank>before;
}
