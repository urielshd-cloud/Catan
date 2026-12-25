(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra?' ('+extra+')':''));if(!c)pass=false;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let pushes=0;const realPush=pushState;pushState=async()=>{pushes++;};
const spy=()=>{let n=0;const o=updateAwards;updateAwards=function(){n++;return o.apply(this,arguments);};return {get n(){return n;},off(){updateAwards=o;}};};

// A. knight recruited -> longest road recounted
T.start(3,{ck:true});G.phase='main';G.turn=0;closeModal();T.give(0,{pasture:5,mountains:5,fields:5});
G.mode='recruit';let tv=[...targets().v];
if(tv.length){const s=spy();sel={kind:'v',id:tv[0]};confirmMove();ok('recruit recounts longest road',s.n>=1,'calls '+s.n);s.off();}else ok('recruit spot found',false);
ok('intrigue/move/ask code recounts',['knMoveTo(sel.id);sel=null;G.mode=null;updateAwards();',"displaceKnight(o,id);G.mode=null;sel=null;updateAwards();","updateAwards();if(checkWin())return;render();}"].every(x=>document.documentElement.innerHTML.includes(x)||[...document.scripts].some(sc=>sc.textContent.includes(x))));

// B. refresh while choosing whom to rob
T.start(3);G.turn=0;for(let i=0;i<3;i++)T.give(i,{forest:2,hills:2});
let found=-1;
for(let h=0;h<G.hexes.length&&found<0;h++){const hx=G.hexes[h];if(h===G.robber||!['forest','hills','pasture','fields','mountains'].includes(hx.t))continue;
  const fv=hx.v.filter(v=>G.verts[v].owner<0);if(fv.length<2)continue;
  G.verts[fv[0]].owner=1;G.players[1].settle.push(fv[0]);G.verts[fv[1]].owner=2;G.players[2].settle.push(fv[1]);
  G.phase='robber';G.turn=0;G.afterRobber='main';closeModal();moveRobber(h);if(Array.isArray(G.stv)&&G.stv.length>=2)found=h;}
ok('victim choice saved in game',found>=0&&G.stv.length>=2,'hex '+found);
const mid=snap();closeModal();loadState(mid);render();await wait(80);
ok('choice reopens after refresh',!$('#modal').hidden&&document.querySelectorAll('[data-do="stealFrom"]').length===G.stv.length);
const before0=G.players[0].res;const tot=p=>Object.values(p.res).reduce((a,b)=>a+b,0);const t0=tot(G.players[0]);
MH.stealFrom({i:'0'});ok('cannot rob outside the list',G.phase==='robber'&&tot(G.players[0])===t0);
const vic=G.stv[0];MH.stealFrom({i:String(vic)});ok('rob works and clears choice',G.stv===null&&G.phase==='main'&&tot(G.players[0])===t0+1);

// C. X during free roads
T.start(3);G.phase='main';G.turn=0;closeModal();G.mode='road';G.freeRoads=2;let te=[...targets().e];sel={kind:'e',id:te[0]};
$('#selNo').onclick();ok('X un-picks spot, free roads kept',G.freeRoads===2&&G.mode==='road'&&sel===null);
$('#selNo').onclick();ok('second X cancels',G.freeRoads===0&&G.mode===null);

// D1. Road Building with no room stays in hand
T.start(3);G.phase='main';G.turn=0;G.turnNo=9;closeModal();const p0=G.players[0];p0.dev=[{t:'roadb',no:1}];
const saveE=G.edges.map(e=>e.owner);G.edges.forEach(e=>{if(e.owner<0)e.owner=2;});
MH.playDev({t:'roadb'});ok('road building kept when no room',p0.dev.length===1&&!G.devPlayed&&G.freeRoads===0);
G.edges.forEach((e,i)=>e.owner=saveE[i]);MH.playDev({t:'roadb'});ok('road building plays when room',p0.dev.length===0&&G.devPlayed&&G.freeRoads===2&&G.mode==='road');
// D2. Invention / Monopoly cancel
for(const k of ['invent','mono']){T.start(3);G.phase='main';G.turn=0;G.turnNo=9;closeModal();G.players[0].dev=[{t:k,no:1}];
  MH.playDev({t:k});const hasBtn=!!document.querySelector('[data-do="devBack"]');document.querySelector('[data-do="devBack"]')?.click();
  ok(k+' can be cancelled',hasBtn&&G.players[0].dev.length===1&&!G.devPlayed&&$('#modal').hidden);}

// E. turn timer: deadline in game state, other device acts for an absent player
T.start(3);CFG.timer=60;MP.on=true;MP.uid='u1';MP.seat=1;MP.host=true;MP.order=['u0','u1','u2'];G.phase='roll';G.turn=0;closeModal();render();
ok('deadline saved in game',!!G.dl&&JSON.parse(snap()).dl&&JSON.parse(snap()).dl.k===G.dl.k);
const s2=snap();loadState(s2);ok('deadline survives load',G.dl&&G.dl.k===JSON.parse(s2).dl.k);
G.dl.t=Date.now()-5000;DL.next=0;tick();ok('no move during grace',G.phase==='roll');
G.dl.t=Date.now()-25000;DL.next=0;tick();await wait(1600);ok('host rolls for absent player',G.phase!=='roll','phase '+G.phase);
// main: end turn for them
G.phase='main';G.turn=0;G.root=null;G.mode='road';closeModal();render();G.dl.t=Date.now()-25000;DL.next=0;tick();ok('host ends absent turn',G.turn===1&&G.phase==='roll'&&G.mode===null,'turn '+G.turn+' '+G.phase);
// non-host waits longer
MP.host=false;MP.seat=2;G.turn=0;G.root=null;G.phase='main';closeModal();render();G.dl.t=Date.now()-25000;DL.next=0;tick();ok('guest waits while host may act',G.turn===0);
G.dl.t=Date.now()-65000;DL.next=0;tick();ok('guest acts when host also gone',G.turn===1);MP.host=true;MP.seat=1;
// discard: auto discard for absent player
G.phase='discard';G.turn=1;T.clr(0);T.give(0,{forest:5,hills:5});G.discardQ=[0];G.afterDiscard='robber';closeModal();render();G.dl.t=Date.now()-25000;DL.next=0;tick();
ok('discards half for absent player',Object.values(G.players[0].res).reduce((a,b)=>a+b,0)===5,'phase '+G.phase);
G.phase='robber';G.turn=0;G.root=null;G.afterRobber='main';G.discardQ=[];closeModal();render();G.dl.t=Date.now()-25000;DL.next=0;tick();ok('robber moved for absent player',G.phase==='main'&&!G.stv,'phase '+G.phase);
// own device: when it's my turn and time runs out, I end my own turn as before
G.phase='main';G.turn=1;G.root=null;G.discardQ=[];closeModal();render();G.dl.t=Date.now()-1000;DL.next=0;tick();ok('own turn ends at deadline',G.turn===2);
// setup proxy
T.start(3);CFG.timer=60;MP.on=true;MP.seat=2;MP.host=true;
G.phase='setup';G.step=0;G.stage='settle';G.seq=[0,1,2,2,1,0];G.verts.forEach(v=>{v.owner=-1;v.city=false;});G.players.forEach(p=>{p.settle=[];p.roads=[];});G.edges.forEach(e=>e.owner=-1);closeModal();render();
G.dl.t=Date.now()-25000;DL.next=0;tick();ok('setup placed for absent player',G.players[0].settle.length===1&&G.stage==='road');
MP.on=false;MP.seat=-1;MP.host=false;CFG.timer=0;

// H. gold next to second settlement in Seafarers
let goldOk=false,tries=0;
while(!goldOk&&tries++<10){names=['A','B','C'];nPlayers=3;CFG.ck=false;CFG.sf='new';CFG.timer=0;MP.on=false;MP.seat=-1;newGame();show('game');render();
  let g=0;while(G.phase==='setup'&&g++<200){const t=targets();const k=G.stage==='settle'?'v':'e';let s=[...t[k]];
    if(k==='v'&&G.step>=3){const gs=s.filter(i=>G.verts[i].hex.some(h=>h.t==='gold'));if(gs.length)s=gs;}
    sel={kind:k,id:s[0]};confirmMove();if(G.phase==='gold')break;}
  if(G.phase==='gold')goldOk=true;}
ok('gold pick at end of setup',goldOk&&!$('#modal').hidden&&M&&M.kind==='gold','tries '+tries);
if(goldOk){const s3=snap();loadState(s3);ok('next step saved',G.goldNext==='roll');closeModal();askGold();
  let k=0;while(G.phase==='gold'&&k++<6){if(!M)askGold();autoGold();}ok('after gold the game goes to roll',G.phase==='roll','phase '+G.phase);}

// I. barbarians: the player picks the city (v3.3); the automatic pick for tests takes the weakest
T.start(3,{ck:true});const pb=G.players[0];const cs=pb.settle.slice(0,2);
if(cs.length===2){cs.forEach(i=>G.verts[i].city=true);G.ck.walls=[cs[1]];const val=i=>G.verts[i].hex.reduce((a,h)=>a+pipOf(h),0)+(G.ck.walls.includes(i)?2:0);
  const weak=val(cs[0])<=val(cs[1])?cs[0]:cs[1],strong=weak===cs[0]?cs[1]:cs[0];
  G.askq=[];pillage(0);ok('two cities: the player chooses (nothing lost yet)',G.askq.length===1&&G.askq[0].k==='pill'&&G.verts[weak].city&&G.verts[strong].city);
  G.phase='ask';askAuto();ok('auto choice (tests) takes the weakest city',!G.verts[weak].city&&G.verts[strong].city,val(weak)+' vs '+val(strong));}
else ok('two settlements for barbarian test',false);

// J. rematch keeps colours
T.start(3);G.players[0].color='#e0509a';G.players[2].color='#d7263d';G.phase='over';G.winner=0;closeModal();showWin();
document.querySelector('[data-do="rematch"]').click();ok('rematch keeps colours',G.players[0].color==='#e0509a'&&G.players[2].color==='#d7263d');

// G. lobby colour + ready
ok('colours stay unique',JSON.stringify(seatCols([{c:2},{c:2},{}]))==='[2,0,1]');
const upd=[];MP.db={doc:p=>({update:async d=>{upd.push([p,d]);}}),collection:()=>({})};
MP.on=true;MP.code='ABCD';MP.uid='u1';MP.host=false;MP.room={host:'h'};MP.seats=[{uid:'h',name:'H',t:1},{uid:'u1',name:'me',t:2,c:3,r:true},{uid:'u2',name:'X',t:3}];
show('mplobby');drawMpLobby();
const dot=document.querySelector('#mpSeats [data-col]');ok('my colour shown',dot&&/240, ?138, ?36|f08a24/i.test(dot.getAttribute('style')),dot&&dot.getAttribute('style'));
ok('ready button shows ready',!!document.querySelector('#mpSeats .rdy.on'));
dot.click();await wait(20);const cp=document.getElementById('colpick');ok('tap opens the colour picker with every colour',cp&&cp.querySelectorAll('[data-cp]').length===COLORS.length);
ok('colours of other players are taken',cp&&cp.querySelector('[data-cp="0"]').disabled===true&&cp.querySelector('[data-cp="1"]').disabled===true&&!cp.querySelector('[data-cp="4"]').disabled);
cp.querySelector('[data-cp="4"]').click();await wait(20);ok('picking a colour saves it',upd.length&&upd[0][1].c===4&&!document.getElementById('colpick'),JSON.stringify(upd));
document.querySelector('#mpSeats [data-rdy]').click();await wait(20);ok('ready toggles',upd[1]&&upd[1][1].r===false);
MP.host=true;MP.uid='h';drawMpLobby();ok('host sees ready count',$('#mpHint').textContent.includes('1 מתוך 2'),$('#mpHint').textContent);
MP.on=false;MP.code=null;

// F. home and voice costs
const src=[...document.scripts].map(s=>s.textContent).join('\n');
ok('my games watched by membership only',src.includes("where('order','array-contains',MP.uid).onSnapshot")&&!src.includes("where('status','==','playing').onSnapshot"));
let q=[];MP.ready=true;MP.db={collection:()=>{const c={where:(...a)=>{q.push(a);return c;},limit:n=>{q.push(['limit',n]);return c;},get:async()=>({docs:[{id:'YYYY',data:()=>({host:'y',status:'closed',created:Date.now(),at:Date.now()})},{id:'ZZZZ',data:()=>({host:'x',hostName:'X',status:'playing',settings:{},players:['X'],order:['x'],created:Date.now(),at:Date.now()})}]})};return c;}};
await ogPlayFetch();ok('games in progress: all rooms with a move in last 3h, no cap',q.some(a=>a[0]==='at'&&a[1]==='>')&&!q.some(a=>a[0]==='limit')&&OG.play&&OG.play.length===1);
ok('voice: only recent messages, old ones deleted',src.includes("vmsg`).where('t','>',Date.now()-60000).onSnapshot")&&src.includes("where('from','==',MP.uid).get()"));
MP.db=null;MP.ready=false;
pushState=realPush;
}catch(e){out.push('ERR '+String(e.stack).slice(0,300));pass=false;}
out.push('PASS='+pass);return out.join('\n');})()
