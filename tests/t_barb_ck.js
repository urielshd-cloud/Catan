// Barbarian Attack combined with Cities & Knights (official combination sheet). Run: node tests/run.js index.html tests/t_barb_ck.js
(()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x!==undefined?' ('+x+')':''));if(!c)pass=false;};
try{
const Q=a=>{const q=a.slice();return ()=>q.length?q.shift():7;};
const hexN=n=>G.ba.coast.find(i=>G.hexes[i].n===n);
const edgesOf=hi=>G.edges.map((e,i)=>i).filter(i=>G.edges[i].hx.some(h=>h.ix===hi));
const fresh=n=>{window.baRoll=null;window.baDie=null;window.nextEv=null;T.start(n||4,{ba:true,ck:true,win:13});G.phase='main';G.turn=0;G.root=0;closeModal();G.ba.b=G.hexes.map(()=>0);G.players.forEach(p=>{p.gc=0;p.pr=0;});G.ck.kn=[];};
fresh();
ok('C1 board is the Barbarian Attack board, C&K barbarian track not used',G.hexes.some(h=>h.t==='castle')&&!document.getElementById('barb'));
ok('C1 no Traders & Barbarians knights or cards',G.ba.kn.length===0&&G.ba.deck.length===0);
ok('C15 barbarians unlimited',G.ba.sup<0);
ok('C3 second setup placement is a city',(()=>{T.start(4,{ba:true,ck:true,win:13});return G.players.every(p=>G.verts[p.settle[1]].city);})());
fresh();
// C4: ship on the event die
G.phase='roll';const nd=nextDice;nextDice=()=>[4,5];window.nextEv=()=>0;const b0=G.ba.b[hexN(9)];const barb0=G.ck.barb;rollDice();nextDice=nd;
ok('C4 black ship: barbarian on the coast hex of the roll',G.ba.b[hexN(9)]===b0+1&&G.ck.barb===barb0);
G.phase='roll';nextDice=()=>[3,4];window.nextEv=()=>1;const tot0=G.ba.b.reduce((a,b)=>a+b,0);T.clr(0);rollDice();nextDice=nd;
ok('C4 ship with a 7: no hex, no barbarian; then the 7 steal (K1)',G.ba.b.reduce((a,b)=>a+b,0)===tot0&&(G.phase==='robber'||G.phase==='main'||G.phase==='discard'));
while(G.phase==='discard')autoDiscard();if(G.phase==='robber'&&G.stv)MH.stealFrom({i:String(G.stv[0])});
G.phase='roll';nextDice=()=>[2,4];window.nextEv=()=>4;rollDice();nextDice=nd;
ok('C4 a gate on the event die still draws progress cards, no barbarian',G.ba.b[hexN(6)]===0&&G.phase==='main');
// C8: city improvement lands one barbarian
fresh();const p=G.players[0];p.res.paper=5;window.baRoll=Q([10]);buyImprove('science');
ok('C8 improvement: one roll, one barbarian',p.imp.science===1&&G.ba.b[hexN(10)]===1&&G.ba.b.reduce((a,b)=>a+b,0)===1);
window.baRoll=Q([7]);p.res.paper=5;buyImprove('science');
ok('K2 improvement roll of 7: nothing lands',G.ba.b.reduce((a,b)=>a+b,0)===1);
// K3: settlement still brings the 3-roll attack
window.baRoll=Q([3,4,5]);const s0=G.ba.b.reduce((a,b)=>a+b,0);baAttack();
ok('K3 building attack in the combined game',G.ba.b.reduce((a,b)=>a+b,0)===s0+3);
// C7: recruit on a free castle path
fresh();T.clr(0);T.give(0,{pasture:3,mountains:3,fields:2});
startBuild('recruit');let te=[...targets().e];
ok('C7 recruit only on free castle paths, never intersections',te.length===6&&te.every(e=>G._ce.has(e))&&targets().v.size===0);
sel={kind:'e',id:te[0]};confirmMove();
ok('C7 paid as in C&K (wool + ore), basic and inactive',G.ck.kn.length===1&&G.ck.kn[0].e===te[0]&&G.ck.kn[0].v===-1&&G.ck.kn[0].l===1&&!G.ck.kn[0].a&&G.players[0].res.pasture===2);
startBuild('recruit');sel={kind:'e',id:[...targets().e][0]};confirmMove();
startBuild('recruit');ok('C7 at most 2 basic knights',G.mode===null||targets().e.size===0);G.mode=null;
// knight sheet: activate and promote, no move/chase
openKnightSheet(te[0]);ok('K4 knight sheet: activate and promote only',$('#sheet').innerHTML.includes('data-kn="act"')&&!$('#sheet').innerHTML.includes('data-kn="mov"'));
knAction('act');ok('C&K activation still costs 1 grain',G.ck.kn[0].a&&G.players[0].res.fields===1);
// C10: movement, active +2 then inactive
fresh();T.clr(0);const e0=[...G._ce][0];G.ck.kn=[{id:1,v:-1,e:e0,o:0,l:1,a:false,n:false,p:false}];G.ba.nid=9;
endTurn();ok('C10 knights move after trading and building',G.phase==='bend');
baPickKnight(1);let mt=[...targets().e];let R=baReach(G.ck.kn[0]);
ok('C10 inactive knight: up to 3 paths, any path (no roads needed)',mt.length>0&&mt.every(e=>R.get(e)<=3)&&mt.every(e=>!G._ce.has(e)));
G.ck.kn[0].a=true;G.ba.ks=null;baPickKnight(1);mt=[...targets().e];
ok('C10 active knight: up to 2 more paths',mt.some(e=>R.get(e)===5));
const far=mt.find(e=>R.get(e)===5);sel={kind:'e',id:far};confirmMove();
ok('C10 the long move deactivates it, no grain spent',!G.ck.kn[0].a&&G.ck.kn[0].e===far);
baFinishEnd();
// C11: displacement
fresh();T.clr(0);T.clr(1);const a0=G.edges.findIndex((e,i)=>!G._ce.has(i)&&G._ea[i].length===4);const a1=G._ea[a0].find(i=>!G._ce.has(i));
G.ck.kn=[{id:1,v:-1,e:a0,o:0,l:2,a:true,n:false,p:false},{id:2,v:-1,e:a1,o:1,l:1,a:true,n:false,p:false}];G.ba.nid=9;
endTurn();baPickKnight(1);mt=[...targets().e];
ok('C11 an active knight may displace a weaker one',mt.includes(a1));
sel={kind:'e',id:a1};confirmMove();
const k1=G.ck.kn.find(k=>k.id===1),k2=G.ck.kn.find(k=>k.id===2);
ok('C11/K5 displaced knight deactivated and moved away; the mover too',k1.e===a1&&!k1.a&&k2&&!k2.a&&k2.e!==a1&&(k2.e>=0||G.phase==='ask'));
if(G.phase==='ask'){askAuto();render();}
ok('K5 after the owner moves it, the knight phase goes on',G.phase==='bend'&&k2.e>=0&&!G._ce.has(k2.e));
baFinishEnd();
fresh();G.ck.kn=[{id:1,v:-1,e:a0,o:0,l:1,a:true,n:false,p:false},{id:2,v:-1,e:a1,o:1,l:1,a:true,n:false,p:false}];G.ba.nid=9;endTurn();baPickKnight(1);
ok('C11 no displacing an equal knight',![...targets().e].includes(a1));baAutoEnd();
// C12-C14 battle
const setX=()=>{fresh();G.ck.kn=[];G.ba.nid=50;};
const putK=(hi,list)=>{const es=edgesOf(hi).filter(i=>!G.ck.kn.some(k=>k.e===i));list.forEach(([o,l,a],j)=>G.ck.kn.push({id:G.ba.nid++,v:-1,e:es[j],o,l,a,n:false,p:false}));return es;};
const hA=hexN(9);
setX();G.ba.b[hA]=2;putK(hA,[[0,1,true],[0,3,false]]);baExpel();
ok('C12 only active knights count (1 active vs 2 barbarians: no victory)',G.ba.b[hA]===2);
setX();G.ba.b[hA]=2;putK(hA,[[0,3,true],[1,1,false]]);window.baDie=()=>1;baExpel();
ok('C12 strength counts (mighty = 3 > 2): victory, prisoners to the active fighter only',G.ba.b[hA]===0&&G.players[0].pr===2&&G.players[1].pr===0);
ok('C12 fighting deactivates',G.ck.kn.every(k=>!k.a));
setX();G.ba.b[hA]=3;putK(hA,[[0,1,true],[1,3,true]]);window.baDie=()=>1;baExpel();
ok('C13 extra prisoner to the most strength',G.players[1].pr===2&&G.players[0].pr===1);
setX();G.ba.b[hA]=1;const es=putK(hA,[[0,1,true],[0,2,true],[0,3,true],[1,2,true],[1,3,true],[2,1,true]]);
G.ck.kn.push({id:99,v:-1,e:G.edges.findIndex((e,i)=>!es.includes(i)),o:0,l:1,a:false,n:false,p:false});
const byOri={};G.ck.kn.forEach(k=>{if(es.includes(k.e))(byOri[baEdgeOri(k.e)]=byOri[baEdgeOri(k.e)]||[]).push({...k});});
const pick=Object.keys(byOri).find(o=>byOri[o].length>=2)||Object.keys(byOri)[0];window.baDie=()=>({p:1,g:2,b:3})[pick];window.baRoll=Q([12,2,9,8]);
const gold0=G.players.map(p=>p.gc);baExpel();
let downOK=true;byOri[pick].forEach(k=>{const now=G.ck.kn.find(x=>x.id===k.id);
  if(k.l===1&&now)downOK=false;
  if(k.l>1&&now&&now.l>=k.l)downOK=false;});
const hit={};byOri[pick].forEach(k=>{hit[k.o]=(hit[k.o]||0)+1;});
ok('C14 losses: basic removed, strong/mighty downgraded or removed',downOK,JSON.stringify(byOri[pick].map(k=>[k.o,k.l])));
ok('C14 3 gold for every knight hit',Object.keys(hit).every(o=>G.players[o].gc-gold0[o]>=3*hit[o]));
ok('C15 3 prisoners = 1 VP',(()=>{G.players[0].pr=5;return baPrVP(G.players[0])===1;})());
// C9 metropolis / C6 wall
setX();const h4=hexN(4);const lone=G.hexes[h4].v.find(v=>G.verts[v].hex.length===1);
G.verts.forEach(v=>{v.owner=-1;v.city=false;});G.players.forEach(p=>{p.settle=[];});G.verts[lone].owner=0;G.verts[lone].city=true;G.players[0].settle=[lone];G.ck.walls=[lone];
G.ba.b[h4]=3;
ok('C6 a wall does not protect from conquest',baVCq(lone)&&vp(0,false)===0);
G.ck.metro.science={o:0,v:lone,lv:4};G.players[0].imp.science=4;
ok('C9 a metropolis is never conquered and keeps its points',!baVCq(lone)&&vp(0,false)===4);
G.players[0].res.paper=9;
ok('C9/K7 no further improvements without another unconquered city',impBlocked(0,'science')!=='');
const v2=G.verts.findIndex((v,i)=>v.owner<0&&v.hex.length===3&&!baVBlk(i));G.verts[v2].owner=0;G.verts[v2].city=true;G.players[0].settle.push(v2);
ok('C9 another unconquered city allows it again',impBlocked(0,'science')==='');
G.verts[v2].owner=-1;G.players[0].settle=[lone];T.clr(0);produce(4);ok('C9 it produces nothing from conquered hexes',sum(G.players[0].res)===0);
// C5 gold buys only resources
fresh();T.clr(0);G.players[0].gc=4;openTradePanel();TR.mode='bank';trGive('gc');trWantAdd('paper');
ok('C5 gold cannot buy commodities',TR.want.paper===0);
trWantAdd('forest');trSend();ok('C5 gold buys resources',G.players[0].res.forest===1&&G.players[0].gc===2);
T.give(0,{paper:4});openTradePanel();TR.mode='bank';trGive('paper');trWantAdd('gc');
ok('K: commodities are not traded for gold',TR.want.gc===0);closeTradePanel();
// progress cards
fresh();const pp=G.players[0];
pp.prog=['invention'];playProg('invention');let th=[...targets().h];
ok('C16 inventor: only the black numbers in the middle of the island',th.length===5&&th.every(i=>!G.ba.coast.includes(i)&&![6,8].includes(G.hexes[i].n)),th.map(i=>G.hexes[i].n).join());
G.mode=null;G.ck.pend=null;
G.ba.b[hexN(5)]=2;pp.prog=['intrigue'];playProg('intrigue');sel={kind:'h',id:hexN(5)};confirmMove();
ok('C18 intrigue: one barbarian becomes your prisoner',G.ba.b[hexN(5)]===1&&pp.pr===1&&!pp.prog.length);
// bishop: steal from each player with an unconquered building on the hex
const hb=hexN(10),HB=G.hexes[hb];G.verts.forEach(v=>{v.owner=-1;v.city=false;});G.players.forEach(p=>{p.settle=[];});
const va=HB.v.find(v=>G.verts[v].hex.length===3),vb=HB.v.find(v=>G.verts[v].hex.length===1);
G.verts[va].owner=1;G.players[1].settle=[va];G.verts[vb].owner=2;G.players[2].settle=[vb];[0,1,2].forEach(T.clr);T.give(1,{forest:2});T.give(2,{forest:2});
G.ba.b[hb]=3;pp.prog=['taxation'];playProg('taxation');sel={kind:'h',id:hb};confirmMove();
ok('C17 bishop: one card from each player with an unconquered building there',pp.res.forest===1&&G.players[1].res.forest===1&&G.players[2].res.forest===2);
// deserter
fresh();const ke=G.edges.findIndex((e,i)=>!G._ce.has(i));G.ck.kn=[{id:3,v:-1,e:ke,o:1,l:2,a:true,n:false,p:false}];G.ba.nid=9;
G.players[0].prog=['treason'];playProg('treason');MH.pk({v:'1'});render();
ok('treason: the victim picks a knight (on a path)',G.phase==='ask'&&targets().e.has(ke));
askAuto();render();
ok('C19 deserter: new knight on the spot of the removed one',G.mode==='recruit'&&[...targets().e].join()===String(ke));
sel={kind:'e',id:ke};confirmMove();
ok('C19 same strength, now yours',G.ck.kn.length===1&&G.ck.kn[0].o===0&&G.ck.kn[0].l===2&&G.ck.kn[0].e===ke);
// merchant lost on conquest
fresh();const hm=hexN(3);const vm=G.hexes[hm].v[0];G.verts[vm].owner=0;G.players[0].settle.push(vm);
G.players[0].prog=['merchant'];playProg('merchant');sel={kind:'h',id:hm};confirmMove();
const had=G.ck.merch&&G.ck.merch.h===hm;G.ba.b[hm]=2;window.baRoll=Q([3,4,5]);baAttack();
ok('C20 the merchant is lost when its hex is conquered',had&&!G.ck.merch);
// win at 13
fresh();ok('C21 combined game is played to 13',WIN_VP===13);
// save / load with C&K knights on paths
fresh();G.ck.kn=[{id:4,v:-1,e:12,o:2,l:3,a:true,n:false,p:false}];const sv=snap();loadState(sv);render();
ok('state with path knights survives a round trip',G.ck.kn[0].e===12&&G.ba&&G._ea.length===G.edges.length);
// 5-6 players with C&K
T.start(6,{ba:true,ck:true,win:13});ok('6 players with C&K: 2 castles, unlimited barbarians',G._ce.size===12&&G.ba.sup<0&&G.hexes.length===30);
render();
}catch(e){out.push('ERR '+e.stack);pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
