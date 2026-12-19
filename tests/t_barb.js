// Barbarian Attack (Traders & Barbarians), 3-4 players, on its own. Every check names the rule id in the rules document.
// Run: node tests/run.js index.html tests/t_barb.js
(()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x!==undefined?' ('+x+')':''));if(!c)pass=false;};
try{
const Q=a=>{const q=a.slice();return ()=>q.length?q.shift():7;};
const hexN=n=>G.ba.coast.find(i=>G.hexes[i].n===n);
const edgesOf=hi=>G.edges.map((e,i)=>i).filter(i=>G.edges[i].hx.some(h=>h.ix===hi));
const fresh=(n)=>{window.baRoll=null;window.baDie=null;T.start(n||3,{ba:true,win:12});G.phase='main';G.turn=0;G.root=0;closeModal();};
fresh();
// ---------- setup ----------
const rows=[[-2,'c3','c8','D'],[-1,'c9','i4','i5','c10'],[0,'c12','i6','i10','i8','c11'],[1,'c4','i9','i3','c5'],[2,'K','c6','c2']];
let lay=true;rows.forEach(([r,...cs])=>{const hs=G.hexes.filter(h=>h.r===r).sort((a,b)=>a.cx-b.cx);cs.forEach((c,k)=>{const h=hs[k];if(c==='D'?h.t!=='desert':c==='K'?h.t!=='castle':h.n!==+c.slice(1)||(c[0]==='c')!==G.ba.coast.includes(h.ix))lay=false;});});
ok('R2.2 fixed 3-4 layout (numbers, castle, desert, coast)',lay&&G.hexes.length===19);
const cnt=(arr)=>arr.reduce((o,t)=>(o[t]=(o[t]||0)+1,o),{});
const ct=cnt(G.ba.coast.map(i=>G.hexes[i].t)),it=cnt(G.hexes.filter(h=>h.n&&!G.ba.coast.includes(h.ix)).map(h=>h.t));
ok('R2.3 coast tiles 2 hills 2 forest 3 pasture 2 fields 1 mountain',ct.hills===2&&ct.forest===2&&ct.pasture===3&&ct.fields===2&&ct.mountains===1,JSON.stringify(ct));
ok('R2.4 inner tiles 1 hill 1 forest 1 pasture 2 fields 2 mountains',it.hills===1&&it.forest===1&&it.pasture===1&&it.fields===2&&it.mountains===2,JSON.stringify(it));
ok('R2.1 one 11 disc only, no robber, no base dev cards',G.hexes.filter(h=>h.n===11).length===1&&G.robber===-1&&!robOn()&&G.deck.length===0);
ok('R2.6 one barbarian on the 2 and on the 12, rest in supply',G.ba.b[hexN(2)]===1&&G.ba.b[hexN(12)]===1&&G.ba.b.reduce((a,b)=>a+b,0)===2&&G.ba.sup===34);
const dk=cnt(G.ba.deck);
ok('R1.5 26 cards: 4 capture 14 knighthood 4 swift 4 treason',G.ba.deck.length===26&&dk.cap===4&&dk.kh===14&&dk.sk===4&&dk.tr===4);
ok('R2.8 six knights each, none on the board',G.players.every((p,i)=>baKLeft(i)===6));
ok('R2.9 second setup placement is a city',G.players.every(p=>p.settle.length===2&&G.verts[p.settle[1]].city&&!G.verts[p.settle[0]].city));
ok('D1 setup builds bring no barbarians',G.ba.b.reduce((a,b)=>a+b,0)===2);
ok('R7.6 check order starts at the 4 next to the castle',G.hexes[G.ba.coast[0]].n===4&&G.hexes[G.ba.coast[0]].v.some(v=>G.verts[v].hex.some(h=>h.t==='castle')));
ok('R7.6 clockwise (up the left side: 4, 12, 9, 3)',G.ba.coast.slice(0,4).map(i=>G.hexes[i].n).join()==='4,12,9,3',G.ba.coast.map(i=>G.hexes[i].n).join());
const ch=G.hexes.find(h=>h.t==='castle');let ori=true;
for(let k=0;k<6;k++){const e=G.edges.findIndex(x=>(x.a===ch.v[k]&&x.b===ch.v[(k+1)%6])||(x.b===ch.v[k]&&x.a===ch.v[(k+1)%6]));if(baEdgeOri(e)!==baDieOri(BA_EDGE_DIE[k]))ori=false;}
ok('R1.6 castle dice: 1/6 purple, 2/5 green, 3/4 brown on parallel edges',ori&&BA_EDGE_DIE.join()==='2,3,6,5,4,1');
// setup resources: castle gives nothing
fresh();
ok('R2.9 castle gives no card in setup',G.players.every(p=>sum(p.res)<=3));
// ---------- barbarian attack ----------
fresh();G.ba.b=G.hexes.map(()=>0);G.ba.sup=36;
window.baRoll=Q([7,3,3,9,7,8]);baAttack();
ok('R5.2/R5.3 three rolls, 7 and repeats re-rolled: 3, 9, 8',G.ba.b[hexN(3)]===1&&G.ba.b[hexN(9)]===1&&G.ba.b[hexN(8)]===1&&G.ba.sup===33);
G.ba.b[hexN(8)]=3;window.baRoll=Q([8,4,5]);baAttack();
ok('R5.3a a conquered hex takes no barbarian (step still used)',G.ba.b[hexN(8)]===3&&G.ba.b[hexN(4)]===1&&G.ba.b[hexN(5)]===1);
G.ba.b[hexN(6)]=2;window.baRoll=Q([6,2,12]);baAttack();
ok('R5.4 third barbarian conquers',baCq(hexN(6))&&G.log.some(t=>t.includes('נכבש')));
G.ba.sup=1;const b0=G.ba.b.reduce((a,b)=>a+b,0);window.baRoll=Q([3,9,10]);baAttack();
ok('R5.3 stops when the supply is empty',G.ba.sup===0&&G.ba.b.reduce((a,b)=>a+b,0)===b0+1);
// building triggers an attack
fresh();G.ba.sup=36;T.give(0,{forest:5,hills:5,pasture:5,fields:9,mountains:9});
G.mode='road';let te=[...targets().e];sel={kind:'e',id:te[0]};confirmMove();G.mode='road';te=[...targets().e];sel={kind:'e',id:te[0]};confirmMove();
G.mode='settle';let tv=[...targets().v];
if(!tv.length){G.mode='road';te=[...targets().e];sel={kind:'e',id:te[1]||te[0]};confirmMove();G.mode='settle';tv=[...targets().v];}
const s0=G.ba.sup;
if(tv.length){window.baRoll=Q([3,9,10]);sel={kind:'v',id:tv[0]};confirmMove();}
ok('R5.1 building a settlement starts an attack',tv.length&&G.ba.sup===s0-3,s0-G.ba.sup);
G.mode='city';tv=[...targets().v];const s1=G.ba.sup;window.baRoll=Q([4,5,11]);sel={kind:'v',id:tv[0]};confirmMove();
ok('R5.1 upgrading to a city starts an attack',G.ba.sup===s1-3);
const nr=G.ba.sup;G.mode='road';te=[...targets().e];if(te.length){sel={kind:'e',id:te[0]};confirmMove();}
ok('R5.1 a road is not a building (no attack)',G.ba.sup===nr);
// conquered hex: no production, no building, conquered buildings
fresh();G.ba.b=G.hexes.map(()=>0);
const h9=hexN(9),H9=G.hexes[h9];
G.verts.forEach(v=>{v.owner=-1;v.city=false;});G.players.forEach(p=>{p.settle=[];p.roads=[];});G.edges.forEach(e=>{e.owner=-1;});
const lone=H9.v.find(v=>G.verts[v].hex.length===1),shared=H9.v.find(v=>G.verts[v].hex.length===3);
G.verts[lone].owner=0;G.players[0].settle.push(lone);G.verts[shared].owner=1;G.players[1].settle.push(shared);
T.clr(0);T.clr(1);G.ba.b[h9]=3;produce(9);
ok('R5.4 conquered hex does not produce',sum(G.players[0].res)===0&&sum(G.players[1].res)===0);
ok('R5.6 building touching only conquered hexes and frame is conquered',baVCq(lone)&&!baVCq(shared));
ok('R5.6 conquered building gives no VP',vp(0,false)===0&&vp(1,false)===1,vp(0,false)+'/'+vp(1,false));
const oe=edgesOf(h9).find(i=>G.edges[i].owner<0);G.edges[oe].owner=1;G.players[1].roads.push(oe);
G.turn=1;G.mode='road';const rt=targets().e;G.mode='settle';const st=targets().v;G.mode='city';const ct2=targets().v;G.mode=null;
ok('R5.5 no road on a conquered hex edge',edgesOf(h9).every(i=>!rt.has(i)));
ok('R5.5 no settlement or city on a conquered hex intersection',H9.v.every(v=>!st.has(v))&&!ct2.has(shared));
// port next to a conquered building
const pe=G.ports.find(p=>G.edges[p.edge].hx.length===1);
if(pe){const ph=G.edges[pe.edge].hx[0].ix,pv=G.edges[pe.edge].a;G.verts.forEach(v=>{v.owner=-1;});G.players[2].settle=[pv];G.verts[pv].owner=2;
  const r0=ratio(G.players[2],pe.type==='any'?'forest':pe.type);G.ba.b[ph]=3;const allc=G.verts[pv].hex.every(h=>baCq(h));const r1=ratio(G.players[2],pe.type==='any'?'forest':pe.type);
  ok('R5.6 no port next to a conquered building',r0<4&&(allc?r1===4:true),r0+'→'+r1);}
// liberation by capture (R6.4)
G.ba.b[h9]=3;G.turn=0;G.ba.pend='cap';G.mode='bcap';sel={kind:'h',id:h9};confirmMove();
ok('R6.3/R6.4 capture: prisoner taken, hex liberated, building back',G.players[0].pr===1&&G.ba.b[h9]===2&&!baCq(h9)&&!baVCq(lone)&&vp(0,false)===1);
// ---------- 7 ----------
fresh();[0,1,2].forEach(T.clr);G.players[0].gc=0;G.players[1].gc=9;G.players[2].gc=0;T.give(1,{forest:8});T.give(2,{hills:1});
G.phase='roll';G.dice=null;window.__d=[3,4];const nd=nextDice;nextDice=()=>[3,4];rollDice();nextDice=nd;
ok('R4.4 coins not counted for the hand limit',G.discardQ.join()==='1'&&G.phase==='discard');
autoDiscard();
ok('R3.1 after discards: choose whom to rob (no robber)',G.phase==='robber'&&Array.isArray(G.stv)&&G.stv.length===2&&!robOn());
MH.stealFrom({i:'1'});
ok('R3.1/R4.4 one random card stolen, coins never',sum(G.players[0].res)===1&&G.players[1].gc===9&&G.players[0].gc===0&&G.phase==='main');
// ---------- coins ----------
fresh();T.clr(0);T.give(0,{forest:4});G.players.forEach(p=>{p.settle=p.settle.filter(v=>!G.portAt[v]);});
openTradePanel();TR.mode='bank';trGive('forest');trWantAdd('gc');trSend();
ok('R4.2 4 cards for 1 gold at the bank',G.players[0].gc===1&&G.players[0].res.forest===0);
G.players[0].gc=7;T.clr(0);openTradePanel();TR.mode='bank';trGive('gc');trWantAdd('mountains');trSend();
ok('R4.3 2 gold buy 1 resource',G.players[0].gc===5&&G.players[0].res.mountains===1);
openTradePanel();TR.mode='bank';trGive('gc');trWantAdd('fields');trSend();
openTradePanel();TR.mode='bank';trGive('gc');const third=TR.give.gc;
ok('R4.3 only two purchases a turn',G.players[0].gc===3&&G.players[0].res.fields===1&&third===0);
closeTradePanel();G.ba.end=true;endTurn();G.turn=0;G.root=0;G.phase='main';openTradePanel();TR.mode='bank';trGive('gc');
ok('R4.3 purchases reset next turn',TR.give.gc===2);closeTradePanel();
// trade gold with a player (one device)
T.clr(0);T.clr(1);G.players[0].gc=3;G.players[1].gc=0;T.give(1,{hills:1});
openTradePanel();TR.mode='players';trGive('gc');trGive('gc');trWantAdd('hills');trSend();trExecPlayer(1);
ok('R4.1 coins can be traded with players',G.players[0].gc===1&&G.players[1].gc===2&&G.players[0].res.hills===1);
// ---------- development cards ----------
fresh();T.clr(0);G.ba.b=G.hexes.map(()=>0);G.ba.b[hexN(5)]=1;
G.ba.deck=['kh','cap'];G.ba.disc=[];T.give(0,{pasture:1,fields:1,mountains:1});buyDev();closeModal();
ok('R6.1 card paid and played at once (capture waits for a hex)',G.ba.pend==='cap'&&G.mode==='bcap'&&sum(G.players[0].res)===0&&G.ba.disc.includes('cap'));
ok('R6.1 the turn cannot end and the choice cannot be cancelled',$('#acts').innerHTML.includes('disabled')&&(()=>{$('#selNo').click();return G.mode==='bcap';})());
sel={kind:'h',id:hexN(5)};confirmMove();
ok('R6.3 capture: barbarian to your prisoners',G.players[0].pr===1&&G.ba.b[hexN(5)]===0&&!G.ba.pend);
G.ba.b=G.hexes.map(()=>0);G.ba.deck=['sk','cap'];T.give(0,{pasture:1,fields:1,mountains:1});buyDev();closeModal();
ok('R6.3 capture with no barbarians: discarded, next card drawn',G.ba.pend==='sk'&&G.ba.disc.filter(c=>c==='cap').length===2);
const anyE=[...targets().e];sel={kind:'e',id:anyE[5]};confirmMove();
ok('R6.6 swift knight on any free edge',G.ba.kn.length===1&&G.ba.kn[0].e===anyE[5]&&anyE.length===G.edges.length);
G.ba.deck=['kh'];T.give(0,{pasture:1,fields:1,mountains:1});buyDev();closeModal();
const ke=[...targets().e];
ok('R6.5 knighthood: only free castle edges',ke.length===6&&ke.every(e=>G._ce.has(e)));
sel={kind:'e',id:ke[0]};confirmMove();
ok('R6.5 knight on the castle',G.ba.kn.length===2&&G._ce.has(G.ba.kn[1].e));
G.ba.kn.push(...[1,2,3,4].map(j=>({id:90+j,e:anyE[10+j],o:0})));
G.ba.deck=['kh'];T.give(0,{pasture:1,fields:1,mountains:1});buyDev();closeModal();
ok('D5 no knight left: no effect',!G.ba.pend&&G.ba.kn.filter(k=>k.o===0).length===6);
G.ba.deck=[];G.ba.disc=['tr','tr'];T.give(0,{pasture:1,fields:1,mountains:1});const g0=G.players[0].gc;buyDev();closeModal();
ok('R6.2 empty stack: discards reshuffled',G.ba.deck.length===1&&G.ba.disc.length===1);
G.ba.pend=null;G.mode=null;G.ba.tr=null;
// treason
fresh();G.ba.b=G.hexes.map(()=>0);G.ba.b[hexN(3)]=2;G.ba.b[hexN(10)]=3;G.ba.b[hexN(11)]=2;const gold0=G.players[0].gc;
G.ba.deck=['tr'];T.give(0,{pasture:1,fields:1,mountains:1});buyDev();closeModal();
ok('R6.7 treason: 2 gold',G.players[0].gc===gold0+2&&G.ba.pend==='tr');
let th=[...targets().h];ok('R6.7 sources: coast hexes with barbarians',th.length===3);
sel={kind:'h',id:hexN(10)};confirmMove();
ok('R6.8 moving a barbarian off a conquered hex liberates it',!baCq(hexN(10)));
sel={kind:'h',id:hexN(10)};confirmMove();ok('R6.7 two different source hexes',G.ba.tr.s.length===1);
sel={kind:'h',id:hexN(3)};confirmMove();
th=[...targets().h];ok('R6.7 destinations exclude the sources',!th.includes(hexN(3))&&!th.includes(hexN(10))&&th.every(i=>G.ba.b[i]<3));
sel={kind:'h',id:hexN(11)};confirmMove();
ok('R6.8 third barbarian moved there conquers',baCq(hexN(11)));
th=[...targets().h];ok('R6.7 conquered hex is no destination',!th.includes(hexN(11)));
sel={kind:'h',id:hexN(4)};confirmMove();
ok('R6.7 two barbarians moved, card done',G.ba.b[hexN(4)]===1&&G.ba.b[hexN(3)]===1&&G.ba.b[hexN(10)]===2&&!G.ba.pend);
G.ba.b=G.hexes.map(()=>0);G.ba.b[hexN(3)]=1;const sp=G.ba.sup;G.ba.deck=['tr'];T.give(0,{pasture:1,fields:1,mountains:1});buyDev();closeModal();
ok('R6.7 one hex with barbarians: second comes from the supply',G.ba.tr.need===1&&G.ba.tr.mv===2);
sel={kind:'h',id:hexN(3)};confirmMove();sel={kind:'h',id:hexN(5)};confirmMove();sel={kind:'h',id:hexN(6)};confirmMove();
ok('R6.7 supply used for the missing barbarian',G.ba.b[hexN(5)]===1&&G.ba.b[hexN(6)]===1&&G.ba.sup===sp-1&&!G.ba.pend);
// ---------- end of turn: knights ----------
fresh();G.ba.b=G.hexes.map(()=>0);T.clr(0);
const ce=[...G._ce][0];G.ba.kn=[{id:1,e:ce,o:0}];G.ba.nid=5;
endTurn();
ok('R7.1 end of turn: knights can move first',G.phase==='bend');
ok('R7.3 castle knight must move: finishing is blocked',(()=>{baFinishEnd();return G.phase==='bend';})()&&$('#acts').innerHTML.includes('disabled'));
baPickKnight(1);let mt=[...targets().e];const R=baReach(G.ba.kn[0]);
ok('R7.2 up to 3 edges without wheat',mt.length>0&&mt.every(e=>R.get(e)<=3));
ok('R7.5 never ends on a castle edge',mt.every(e=>!G._ce.has(e)));
T.give(0,{fields:1});G.ba.ks=null;baPickKnight(1);mt=[...targets().e];
ok('R7.2 with 1 wheat: up to 5 edges',mt.some(e=>R.get(e)===5)&&mt.every(e=>R.get(e)<=5));
const far=mt.find(e=>R.get(e)===5);sel={kind:'e',id:far};confirmMove();
ok('R7.2 the wheat is paid for a long move',G.players[0].res.fields===0&&G.ba.kn[0].e===far);
ok('R7.1 each knight moves once',(()=>{baPickKnight(1);return G.mode!=='bmv';})());
// R7.4: blocked end spot, free passage
fresh();G.ba.b=G.hexes.map(()=>0);T.clr(0);
const e0=G.edges.findIndex((e,i)=>!G._ce.has(i)&&G._ea[i].length===4);const e1=G._ea[e0][0];
G.ba.kn=[{id:1,e:e0,o:0},{id:2,e:e1,o:1}];endTurn();baPickKnight(1);mt=[...targets().e];
ok('R7.4 cannot end on another knight, may pass it',!mt.includes(e1)&&G._ea[e1].some(f=>f!==e0&&mt.includes(f)));
baFinishEnd();
ok('turn passes after expelling',G.turn===1&&G.phase==='roll');
// ---------- expel ----------
const setupX=()=>{fresh();G.ba.b=G.hexes.map(()=>0);G.players.forEach(p=>{p.gc=0;p.pr=0;});G.ba.kn=[];G.ba.nid=50;};
const put=(hi,owners)=>{const es=edgesOf(hi).filter(i=>!G.ba.kn.some(k=>k.e===i));owners.forEach((o,j)=>G.ba.kn.push({id:G.ba.nid++,e:es[j],o}));};
setupX();const hA=hexN(9);G.ba.b[hA]=2;put(hA,[0,0]);window.baDie=Q([1]);baExpel();
ok('R7.7 equal knights and barbarians: no victory',G.ba.b[hA]===2);
setupX();G.ba.b[hA]=2;put(hA,[0,0,0]);window.baDie=()=>1;baExpel();
ok('R7.8 only player involved takes all prisoners',G.players[0].pr===2&&G.ba.b[hA]===0);
setupX();G.ba.b[hA]=3;put(hA,[0,0,1,1]);window.baDie=()=>1;window.baRoll=Q([9,4]);baExpel();
ok('R7.9 one each, tie for the extra: roll, loser gets 3 gold',G.players[0].pr+G.players[1].pr===3&&G.players[0].pr===2&&G.players[1].gc>=3);
setupX();G.ba.b[hA]=3;put(hA,[0,0,0,1]);window.baDie=()=>1;baExpel();
ok('R7.9 extra prisoner to the most knights',G.players[0].pr===2&&G.players[1].pr===1);
setupX();G.ba.b[hA]=1;put(hA,[0,1]);window.baDie=()=>1;window.baRoll=Q([5,10]);baExpel();
ok('R7.10 not enough prisoners: highest roll, the other gets 3 gold',G.players[1].pr===1&&G.players[0].pr===0&&G.players[0].gc>=3);
setupX();G.ba.b[hA]=3;const vsC=G.hexes[hA].v.find(v=>G.verts[v].hex.length===1);
G.verts.forEach(v=>{v.owner=-1;v.city=false;});G.players.forEach(p=>{p.settle=[];});G.verts[vsC].owner=2;G.players[2].settle=[vsC];
const before=vp(2,false);put(hA,[0,0,0,0]);window.baDie=()=>1;baExpel();
ok('R7.12 liberated: disc up, building counts again',before===0&&vp(2,false)===1&&!baCq(hA));
setupX();G.ba.b[hA]=1;put(hA,[0,0,0,0,0,0]);window.baDie=()=>3;const nB=G.ba.kn.filter(k=>baEdgeOri(k.e)==='b').length;baExpel();
ok('R7.13 die 3: brown (upright) edges lose their knights, 3 gold each',G.ba.kn.length===6-nB&&nB===2&&G.players[0].gc===3*nB&&G.ba.kn.every(k=>baEdgeOri(k.e)!=='b'));
ok('R7.11 2 prisoners = 1 VP',(()=>{G.players[0].pr=5;return baPrVP(G.players[0])===2;})());
// order: a knight lost on the first hex does not help the next
setupX();const c0=G.ba.coast[0],c1=G.ba.coast[1];const sh=G.edges.findIndex(e=>e.hx.some(h=>h.ix===c0)&&e.hx.some(h=>h.ix===c1));
const only=(a,b)=>edgesOf(a).find(i=>!G.edges[i].hx.some(h=>h.ix===b)&&baEdgeOri(i)!==baEdgeOri(sh));
const f1=only(c0,c1),f2=only(c1,c0);
G.ba.b[c0]=1;G.ba.b[c1]=1;G.ba.kn.push({id:1,e:sh,o:0},{id:2,e:f1,o:0},{id:3,e:f2,o:1});window.baDie=()=>({p:1,g:2,b:3})[baEdgeOri(sh)];baExpel();
ok('R7.6 hexes checked in order; the lost knight is gone for the next hex',G.ba.b[c0]===0&&G.ba.b[c1]===1&&!G.ba.kn.some(k=>k.id===1)&&G.players[0].pr===1&&G.players[1].pr===0);
// ---------- winning ----------
setupX();G.verts.forEach(v=>{v.owner=-1;v.city=false;});G.players.forEach(p=>{p.settle=[];});
G.verts.filter(v=>v.hex.length===3).slice(0,5).forEach((v,j)=>{const i=G.verts.indexOf(v);v.owner=0;v.city=true;G.players[0].settle.push(i);});
G.players[0].pr=3;G.ba.b[hA]=1;put(hA,[0,0]);window.baDie=()=>1;G.phase='main';G.turn=0;endTurn();if(G.phase==='bend')document.querySelector('#acts [data-act="bfin"]').click();
ok('R8.1 12 VP reached at the end of turn wins',G.phase==='over'&&G.winner===0,vp(0,true));
ok('R8.1 default win for this scenario is 12',(()=>{S.ba=false;S.sf='';S.ck=false;const fake={target:{closest:s=>s==='[data-m]'?{dataset:{m:'ba'}}:null}};S.mp=false;show('room');document.querySelector('[data-m="ba"]').click();const w=S.win;document.querySelector('[data-m="ck"]').click();const w2=S.win;S.ck=false;S.ba=false;show('game');return w===12&&w2===13;})());
// ---------- save / load ----------
fresh();G.ba.b[hexN(5)]=2;G.ba.kn=[{id:1,e:7,o:1}];G.players[1].gc=4;G.players[1].pr=3;const sv=snap();loadState(sv);
ok('state survives a round trip (online play)',G.ba&&G.ba.b[hexN(5)]===2&&G.ba.kn[0].e===7&&G.players[1].gc===4&&G.players[1].pr===3&&G._ea&&G._ce.size===6&&G.hexes[0].ix===0);
render();ok('renders with no error after load',!!document.querySelector('#svg'));
}catch(e){out.push('ERR '+e.stack);pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
