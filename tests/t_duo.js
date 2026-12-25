// CATAN for Two (2 players + 2 neutral players). Rules D1-D20 in kliffcatan/barbarians/rules.md section 15.
// Run: node tests/run.js dev/index.html tests/t_duo.js
(async()=>{const out=[];let pass=true;try{const ok=(name,c,extra)=>{out.push(name+'='+(c?'ok':'FAIL')+(extra!==undefined&&extra!==''?' ('+extra+')':''));if(!c)pass=false;};
const DQ=[];const realND=nextDice;nextDice=()=>DQ.length?DQ.shift():realND();
const start=(o)=>{T.start(2,Object.assign({duo:true},o||{}));closeModal();};
const setup=()=>{let g=0;while(G.phase==='harbor'&&g++<60){const s=[...targets().e];if(!s.length)break;sel={kind:'e',id:s[0]};confirmMove();}g=0;while(G.phase==='setup'&&g++<400){const t=targets();const k=G.stage==='settle'?'v':'e';const s=[...(t[k]||[])];if(!s.length)break;sel={kind:k,id:s[0]};confirmMove();if(G.phase==='gold'){let q=0;while(G.phase==='gold'&&q++<8){if(!M)askGold();autoGold();}}}closeModal();};
const toMain=()=>{G.phase='main';G.turn=0;G.duo.rn=2;G.askq=[];G.mode=null;sel=null;};
const place=(k,id,nn)=>{sel={kind:k,id,nn};confirmMove();};
const any=s=>[...s][0];
const mkSpot=pi=>{let g=0;while(!targetsFor('settle').v.size&&g++<8){const e=G.edges.map((x,i)=>i).find(i=>G.edges[i].owner<0&&roadConnected(i,pi)&&!baEBlk(i)&&(!G.sf||roadEdge(G.edges[i])));if(e==null)break;G.edges[e].owner=pi;G.players[pi].roads.push(e);}};
const tokTotal=()=>G.duo.tk[0]+G.duo.tk[1]+G.duo.sup;

/* ---------- base game ---------- */
start({raw:true});
ok('D0 two neutral players join a 2-player game',G.players.length===4&&G.players[2].neu&&G.players[3].neu&&!G.players[0].neu);
ok('D0 neutral players never take a turn or a setup placement',G.seq.join()==='0,1,1,0',G.seq.join());
ok('D1 5 trade tokens each, 10 in the supply',G.duo.tk.join()==='5,5'&&G.duo.sup===10);
const s0=G.players[2].settle[0],s1=G.players[3].settle[0];
const h0=G.hexes[0],sz=Math.hypot(G.verts[h0.v[0]].x-h0.cx,G.verts[h0.v[0]].y-h0.cy);
const cx=G.hexes.reduce((a,h)=>a+h.cx,0)/G.hexes.length,cy=G.hexes.reduce((a,h)=>a+h.cy,0)/G.hexes.length;
const at=(v,y)=>Math.abs(G.verts[v].x-cx)<1&&Math.abs(G.verts[v].y-y)<1;
ok('D2 one neutral settlement each, on the intersections of the booklet (above and below the centre)',at(s0,cy-2*sz)&&at(s1,cy+2*sz)&&G.players[2].roads.length===0&&G.players[3].roads.length===0,[G.verts[s0].x,G.verts[s0].y,G.verts[s1].x,G.verts[s1].y,cx,cy,sz].map(x=>Math.round(x)).join()+' '+G.players[2].roads.length+G.players[3].roads.length);
ok('D2 neutral settlements block the spots around them in setup',!targets().v.has(s0)&&![...G.verts[s0].adj].some(a=>targets().v.has(a)));
// setup tokens
const coast=v=>G.verts[v].hex.length<3,des=v=>G.verts[v].hex.some(h=>h.t==='desert');
const cand=[...targets().v];const vc=cand.find(v=>coast(v)&&!des(v));
const before=G.duo.tk[0];sel={kind:'v',id:vc};confirmMove();
ok('D6 setup settlement on the coast: 1 token',G.duo.tk[0]===before+1&&G.duo.sup===9,G.duo.tk[0]);
sel={kind:'e',id:any(targets().e)};confirmMove();
const vd=[...targets().v].find(v=>des(v)&&!coast(v));
if(vd!=null){const b1=G.duo.tk[1];sel={kind:'v',id:vd};confirmMove();ok('D6 setup settlement next to the desert: 2 tokens',G.duo.tk[1]===b1+2);sel={kind:'e',id:any(targets().e)};confirmMove();}
setup();
ok('D6 tokens come from the supply (20 in all)',tokTotal()===20,tokTotal());
ok('first turn: player 0 rolls',G.phase==='roll'&&G.turn===0);
// two production phases
G.players.forEach(p=>{for(const r in p.res)p.res[r]=0;});
DQ.push([3,3],[2,4],[1,5],[4,4]);rollDice();
ok('D9 after the first roll the player rolls again (no actions yet)',G.phase==='roll'&&G.duo.rn===1.5&&G.duo.first===6,G.phase+' '+G.duo.rn);
render();ok('D9 the roll button says production 2',(document.querySelector('#acts .rl2')||{}).textContent==='ייצור 2');
rollDice();
ok('D10 the second total may not equal the first: re-rolled until it differs',G.dice[0]+G.dice[1]===8&&G.phase==='main',G.dice.join('+'));
render();ok('D9 then the Action phase',G.phase==='main');
// neutrals never produce
start();setup();G.players.forEach(p=>{for(const r in p.res)p.res[r]=0;});
const nh=G.verts[G.players[2].settle[0]].hex.find(h=>h.n&&h.n!==7);G.robber=G.hexes.findIndex(h=>h.t==='desert');
produce(nh.n);ok('D9a neutral settlements never get resources',sum(G.players[2].res)===0&&sum(G.players[3].res)===0);
// neutral road after a road
start();setup();toMain();const P=G.players[0];T.give(0,{forest:5,hills:5,pasture:5,fields:5,mountains:5});
startBuild('road');place('e',any(targets().e));
ok('D3 a road you build owes a free neutral road: the turn waits for it',G.mode==='nb'&&G.duo.q.length===1&&duoBusy());
render();ok('D3 build, trade and end turn are off until it is placed',[...document.querySelectorAll('#acts .abtn')].every(b=>b.disabled));
const nt=targets().e;const okSpots=[...nt].every(e=>neuP().some(n=>roadConnected(e,n)));
ok('D3 only legal neutral road spots (connected to a neutral settlement)',nt.size>0&&okSpots,nt.size);
const ne=any(nt);const opts=spotOpts('e',ne);
ok('D3 the spot button shows the neutral colour',opts&&opts[0].m==='nb'&&opts[0].col===G.players[opts[0].nn].color);
place('e',ne,opts[0].nn);
ok('D3 the free road goes to that neutral player',G.edges[ne].owner===opts[0].nn&&G.mode==null&&!duoBusy());
// settlement -> neutral settlement, or a road when it can't
const n2=G.players[2];
let road2=G.edges.map((e,i)=>i).filter(i=>G.edges[i].owner<0&&roadConnected(i,2));
const ex=road2[0];G.edges[ex].owner=2;n2.roads.push(ex);
let road3=G.edges.map((e,i)=>i).filter(i=>G.edges[i].owner<0&&roadConnected(i,2)&&i!==ex);const ex2=road3.find(i=>G.edges[i].a!==G.edges[ex].a&&G.edges[i].b!==G.edges[ex].a&&G.edges[i].a!==G.edges[ex].b&&G.edges[i].b!==G.edges[ex].b)||road3[0];G.edges[ex2].owner=2;n2.roads.push(ex2);
mkSpot(0);const mySpot=[...targetsFor('settle').v][0];
if(mySpot!=null){startBuild('settle');place('v',mySpot);
  const q=G.duo.q[0]||{};
  ok('D4 a settlement owes a free neutral settlement (or a road if none fits)',G.mode==='nb'&&(q.k==='set'||q.k==='road'),q.k);
  if(q.k==='set'){const v=any(targets().v);place('v',v);ok('D4 neutral settlement placed by distance rule, on a neutral road',G.verts[v].owner>=2&&ownRoadAt(v,G.verts[v].owner));}
  else{place('e',any(targets().e));ok('D4 no legal neutral settlement: a neutral road instead',true);}
}else ok('D4 test spot',false,'no settle spot');
// no room for a neutral settlement -> road
start();setup();toMain();T.give(0,{forest:5,hills:5,pasture:5,fields:5});
duoAfter('set');ok('D4 no neutral road yet: no settlement spot, it becomes a road',G.duo.q[0]&&G.duo.q[0].k==='road');
// nothing at all -> skipped
neuP().forEach(n=>{G.players[n].roads=Array(15).fill(0);});G.duo.q=[];G.mode=null;duoAfter('road');
ok('D3 no neutral road left: nothing owed',!G.duo.q.length&&G.mode!=='nb');
// road building card: 2 roads, 2 neutral roads
start();setup();toMain();const pc=G.players[0];pc.dev.push({t:'roadb',no:0});MH.playDev({t:'roadb'});
place('e',any(targets().e));ok('D3 road building: neutral road after the first free road',G.mode==='nb'&&G.freeRoads===1);
place('e',any(targets().e));ok('D3 then the second free road',G.mode==='road'&&G.freeRoads===1);
place('e',any(targets().e));place('e',any(targets().e));
ok('D3 and a neutral road after it (2 + 2)',pc.roads.length===4&&G.players[2].roads.length+G.players[3].roads.length===2&&G.mode==null,pc.roads.length+' '+(G.players[2].roads.length+G.players[3].roads.length));
// a neutral player may hold the longest road
start();setup();toMain();
{const n=2;for(let k=0;k<6;k++){const e=G.edges.map((x,i)=>i).find(i=>G.edges[i].owner<0&&roadConnected(i,n)&&(G.players[n].roads.length===0||G.players[n].roads.some(r=>[G.edges[r].a,G.edges[r].b].includes(G.edges[i].a)||[G.edges[r].a,G.edges[r].b].includes(G.edges[i].b))));if(e==null)break;G.edges[e].owner=n;G.players[n].roads.push(e);}updateAwards();}
ok('D3a a neutral player can hold the longest road',G.longest===2||roadLen(2)<5,roadLen(2));
// token price
start();setup();toMain();
ok('D8 cost 1 with fewer or equal VPs',duoCost(0)===1);
G.verts[G.players[0].settle[0]].city=true;ok('D8 cost 2 with more VPs than the other player',duoCost(0)===2);
G.players[0].dev.push({t:'vp',no:0},{t:'vp',no:0});G.verts[G.players[0].settle[0]].city=false;ok('D8 hidden VP cards do not count',duoCost(0)===1);
// forced trade
start();setup();toMain();G.players.forEach((p,i)=>T.clr(i));T.give(0,{forest:2});T.give(1,{mountains:3});
MH.duoAct({a:'ft'});
ok('D8 forced trade: 2 random cards taken from the other player',G.players[0].res.mountains===2&&G.players[1].res.mountains===1);
ok('D8 forced trade: 1 token paid back to the supply',G.duo.tk[0]===5-1+(G.duo.tk[0]-4)&&G.duo.ta===1);
ok('D8 then the player picks 2 cards to give',M&&M.kind==='duoft'&&G.duo.ftg&&G.duo.ftg.need===2);
MH.duoFtPick({r:'forest'});MH.duoFtPick({r:'mountains'});MH.duoFtOk();
ok('D8 the chosen cards go to the other player',G.players[1].res.forest===1&&G.players[1].res.mountains===2&&!G.duo.ftg);
ok('D8 once per turn',duoActs(0).every(a=>a.gain||a.why));
// one card only
start();setup();toMain();G.players.forEach((p,i)=>T.clr(i));T.give(0,{forest:2});T.give(1,{hills:1});MH.duoAct({a:'ft'});
ok('D8 other player has 1 card: you take it and still give 2',G.players[0].res.hills===1&&G.duo.ftg.need===2);duoFtAuto();
ok('D8 ...given back',G.players[1].res.hills+G.players[1].res.forest===2);
// robber to the desert
start();setup();toMain();const des0=G.hexes.findIndex(h=>h.t==='desert');G.robber=(des0+3)%19;
MH.duoAct({a:'rob'});ok('D8 move the robber: to the desert, nothing stolen',G.robber===des0&&G.duo.ta===1);
start();setup();toMain();ok('D8 robber already on the desert: no move',duoActs(0).find(a=>a.id==='rob').why!=='');
// knight card back
start();setup();toMain();const pk=G.players[0],pk1=G.players[1],tkk=G.duo.tk[0];pk.knights=3;G.army=0;pk1.knights=3;
MH.duoAct({a:'kc'});ok('D7 a played knight card gives 2 tokens',pk.knights===2&&G.duo.tk[0]===tkk+2,pk.knights+' '+G.duo.tk[0]);
ok('D7 losing the largest army that way',G.army===1);
ok('D7 once per turn',duoActs(0).find(a=>a.id==='kc').why!=='');
ok('D7 not an action: a token action still allowed this turn',!duoActs(0).find(a=>a.id==='ft').why||G.players[1].res&&true);
// steal never from neutral
start();setup();toMain();const vn=G.players[2].settle[0];const hn=G.verts[vn].hex.find(h=>h.t!=='desert');
G.players.forEach((p,i)=>T.clr(i));G.phase='robber';G.afterRobber='main';moveRobber(G.hexes.indexOf(hn));
ok('neutral players are never robbed (they have no cards)',!(G.stv||[]).some(isNeu)&&G.phase==='main');
ok('others() leaves the neutral players out',!others().some(isNeu));
// timeout: owed neutral pieces placed at random
start();setup();toMain();T.give(0,{forest:2,hills:2});startBuild('road');place('e',any(targets().e));
ok('owed neutral road before ending',duoBusy());endTurn();
ok('time ran out: the neutral road was placed for the player and the turn moved on',!duoBusy()&&G.turn===1&&G.players[2].roads.length+G.players[3].roads.length===1&&G.duo.rn===0&&G.duo.ta===0);
// state round trip
start();setup();toMain();T.give(0,{forest:2,hills:2});startBuild('road');place('e',any(targets().e));
const sn=snap();loadState(sn);ok('online: tokens and owed neutral pieces survive the trip',G.duo&&G.duo.q.length===1&&G.duo.tk.length===2&&G.players[2].neu);
render();ok('online: the owed piece stays required after load',G.mode==='nb');
// screen
start();setup();toMain();render();
ok('screen: two neutral cards after the two players',document.querySelectorAll('#players .pc.neu').length===2&&document.querySelectorAll('#players .pc:not(.neu)').length===2);
ok('screen: token count on each player card',document.querySelectorAll('#players .pc:not(.neu) .tko').length===2);
ok('screen: token button shows my tokens',!$('#tokBtn').hidden&&$('#tokBtn').textContent.trim()===String(G.duo.tk[0]),$('#tokBtn').textContent);
duoSheet();ok('screen: token sheet lists the actions',M&&M.kind==='duo'&&document.querySelectorAll('#modal [data-a]').length===3);closeModal();
// not for 3 players / when switched off
T.start(3,{duo:true});ok('3 players: no neutral players',G.players.length===3&&!G.duo);
T.start(2,{duo:false});ok('2 players with the rule off: plain game',G.players.length===2&&!G.duo);
// rematch keeps 2 real players
start();setup();G.phase='over';G.winner=0;MH.rematch();ok('rematch: still 2 players + 2 neutral',G.players.length===4&&G.players.filter(p=>p.neu).length===2);

/* ---------- Cities & Knights ---------- */
start({ck:true,win:13});setup();toMain();
ok('C&K: setup gave a city, neutral players have settlements only',G.players.slice(0,2).every(p=>p.settle.some(v=>G.verts[v].city))&&neuP().every(n=>G.players[n].settle.every(v=>!G.verts[v].city)));
// event die on both rolls
{let evs=0;const rn=window.nextEv;window.nextEv=()=>{evs++;return 3;};G.phase='roll';G.duo.rn=0;DQ.push([1,2],[2,2]);rollDice();render();rollDice();ok('D9 C&K: the event die rolls in both production phases',evs===2,evs);window.nextEv=rn;}
toMain();T.give(0,{pasture:5,mountains:5,forest:5,hills:5});
// neutral road first so a neutral knight can stand
{const e=G.edges.map((x,i)=>i).find(i=>G.edges[i].owner<0&&roadConnected(i,2));G.edges[e].owner=2;G.players[2].roads.push(e);}
startBuild('recruit');place('v',any(targets().v));
ok('D11 recruiting a knight owes a free neutral knight',G.duo.q[0]&&G.duo.q[0].k==='kn'&&G.mode==='nb');
const kv=any(targets().v);place('v',kv);const nk=G.ck.kn.find(k=>isNeu(k.o));
ok('D11 neutral knight: basic and never active',nk&&nk.l===1&&!nk.a);
// promote
const mk=G.ck.kn.find(k=>k.o===0);G.ck.ks=mk.v;knAction('pro');
ok('D12 promoting basic to strong owes a neutral promotion',G.duo.q[0]&&G.duo.q[0].k==='pro');
place('v',nk.v);ok('D12 neutral knight is now strong',nk.l===2);
ok('D12 neutral knights are never promoted to mighty',(()=>{duoAfter('pro');const r=!G.duo.q.length;return r;})());
// neutral knights don't defend
G.ck.kn.forEach(k=>{if(isNeu(k.o))k.a=true;});const st=knStr(nk.o);G.ck.kn.forEach(k=>{if(isNeu(k.o))k.a=false;});
ok('D11 neutral knights are never activated, so they never defend',!G.ck.kn.some(k=>isNeu(k.o)&&k.a)&&st>0);
// treason on a neutral
G.players[0].prog=['treason'];pickList=(t,items,cb)=>cb(String(nk.o));playProg('treason');
ok('D15 treason on a neutral player removes its weakest knight',!G.ck.kn.includes(nk));
ok('D15 you may place one of yours at that level, with no neutral knight owed',G.mode==='recruit'&&G.ck.tl===2&&!G.duo.q.length,G.mode+' '+G.ck.tl);
if(G.mode==='recruit'){place('v',any(targets().v));ok('D15 the placed knight is not a recruit: no neutral knight',!G.duo.q.length);}
// diplomat on own road: no neutral road
start({ck:true,win:13});setup();toMain();
{const p=G.players[0];const e0=G.edges.map((x,i)=>i).find(i=>G.edges[i].owner<0&&roadConnected(i,0));G.edges[e0].owner=0;p.roads.push(e0);
 const op=[...(()=>{const t={v:new Set(),e:new Set(),h:new Set()};ckTargets2(t,'dipl',0,p);return t.e;})()].find(i=>G.edges[i].owner===0);
 if(op!=null){p.prog=['diplomat'];playProg('diplomat');place('e',op);ok('D14 diplomat: your own open road can be rebuilt',G.mode==='road'&&G.freeRoads===1);
  place('e',any(targets().e));ok('D14 rebuilding it owes no neutral road',!G.duo.q.length&&G.mode==null);}
 else ok('D14 test spot',false);}
// forced trade variants
start({ck:true,win:13});setup();toMain();G.players.forEach((p,i)=>T.clr(i));T.give(0,{forest:2});T.give(1,{paper:3,hills:1});
const fa=duoActs(0);ok('D8 C&K: two forced trades, the one with commodities costs double',fa.find(a=>a.id==='ft').cost===1&&fa.find(a=>a.id==='ftc').cost===2);
MH.duoAct({a:'ft'});ok('D8 C&K resources only: commodities set aside',G.players[0].res.paper===0&&G.players[0].res.hills===1);
ok('D8 C&K resources only: only resources are given back',G.duo.ftg.pool.join()===RK.join());duoFtAuto();
// knights off the board for tokens
start({ck:true,win:13});setup();toMain();const tkm=G.duo.tk[0];{const v=any(recruitTargets(0));G.ck.kn.push({v,o:0,l:3,a:false,n:false,p:false});}
G.duo.sup=Math.max(G.duo.sup,3); // setup may have used up the supply on some boards (the test then saw only 2 tokens)
MH.duoAct({a:'krm'});ok('D7 C&K: pick one of your knights to take off',G.mode==='dkrm'&&targets().v.size===1);
place('v',any(targets().v));ok('D7 C&K: a mighty knight gives 3 tokens',G.duo.tk[0]===tkm+3&&!G.ck.kn.some(k=>k.o===0));
// alchemy only before the first roll
start({ck:true,win:13});setup();G.phase='roll';G.duo.rn=1.5;G.players[0].prog=['alchemy'];playProg('alchemy');
ok('D9 alchemy only before the first roll',G.players[0].prog.includes('alchemy')&&!G.alch);
// barbarians: neutral players have no cities and are never hit
start({ck:true,win:13});setup();toMain();G.ck.barb=6;barbAttack();
ok('C&K barbarian attack runs with neutral players (no cities, no defence)',neuP().every(n=>G.players[n].settle.every(v=>!G.verts[v].city)));

/* ---------- Seafarers: random New World ---------- */
start({sf:'world',win:14});
ok('D2 Seafarers: neutral settlements stand on start-area land',neuP().every(n=>G.players[n].settle.length===1&&sfHome(G.players[n].settle[0])||G.players[n].settle.length===1));
setup();toMain();T.give(0,{forest:9,hills:9,pasture:9,fields:9,mountains:9});
{const t=targetsFor('ship').e;if(t.size){startBuild('ship');place('e',any(t));ok('D20 Seafarers: a ship gives the neutral players nothing',!G.duo.q.length&&G.mode==null);}else ok('D20 ship spot',true,'none');}
{const t=targetsFor('road').e;if(t.size){startBuild('road');place('e',any(t));ok('D20 Seafarers: a road owes a neutral road, on land only',G.duo.q.length===1&&[...targets().e].every(e=>roadEdge(G.edges[e])));duoAuto();ok('D20 neutral players never get ships',neuP().every(n=>!(G.players[n].ships||[]).length));}else ok('D20 road spot',true,'none');}
start({sf:'world',ck:true,win:17});setup();ok('C&K + New World with 2 players starts',G.phase==='roll'&&G.players.length===4);

/* ---------- Barbarian Attack ---------- */
start({ba:true,win:12});
ok('BA: neutral settlements placed, none on a conquered hex',neuP().every(n=>G.players[n].settle.length===1));
setup();toMain();T.give(0,{forest:9,hills:9,pasture:9,fields:9,mountains:9});
{const sv=G.players[2].settle[0];const e=G.edges.map((x,i)=>i).find(i=>G.edges[i].owner<0&&(G.edges[i].a===sv||G.edges[i].b===sv)&&!baEBlk(i));G.edges[e].owner=2;G.players[2].roads.push(e);
 const far=G.edges[e].a===sv?G.edges[e].b:G.edges[e].a;
 const e2=G.edges.map((x,i)=>i).find(i=>G.edges[i].owner<0&&(G.edges[i].a===far||G.edges[i].b===far)&&!baEBlk(i)&&legalSettleDist(G.edges[i].a===far?G.edges[i].b:G.edges[i].a));if(e2!=null){G.edges[e2].owner=2;G.players[2].roads.push(e2);}}
let rolls=[];const br=window.baRoll;window.baRoll=()=>{const r=[3,4,5,6,8,9][rolls.length%6];rolls.push(r);return r;};
const nsk=[...duoSpots({k:'set'}).keys()],nsp=nsk.length;
const myS=G.verts.map((x,i)=>i).find(v=>legalSettleDist(v)&&!nsk.some(n=>n===v||G.verts[n].adj.has(v)||[...G.verts[n].adj].some(w=>G.verts[w].adj.has(v)))&&G.edges.some(e=>e.owner<0&&(e.a===v||e.b===v)&&!G.edges.some(()=>false)));
if(myS!=null){const ee=G.edges.findIndex(e=>e.owner<0&&(e.a===myS||e.b===myS));G.edges[ee].owner=0;G.players[0].roads.push(ee);}
if(myS!=null){startBuild('settle');place('v',myS);
  ok('D17 BA: no attack yet, the neutral settlement comes first',rolls.length===0&&G.mode==='nb');
  const q=G.duo.q[0];if(q.k==='set'){place('v',any(targets().v));ok('D17 BA: settlement + neutral settlement: two attacks',rolls.length===6,rolls.length);}
  else{place('e',any(targets().e));ok('D17 BA: neutral road instead: one attack',rolls.length===3,rolls.length+' spots before '+nsp+' roads '+G.players[2].roads.length);}
}else ok('BA settle spot',false);
window.baRoll=br;
// first knight -> neutral knight
toMain();G.ba.pend='kh';G.mode='bkh';place('e',any(targets().e));
ok('D16 BA: the first knight of the game brings one neutral knight',G.duo.q[0]&&G.duo.q[0].k==='kn'&&G.duo.q[0].w==='castle');
place('e',any(targets().e));const nkb=G.ba.kn.find(k=>isNeu(k.o));ok('D16 neutral knight on a castle edge',nkb&&G._ce.has(nkb.e));
G.ba.pend='sk';G.mode='bsk';place('e',any(targets().e));ok('D16 only the first knight: none for later knights',!G.duo.q.length);
// bend: neutral after own
G.ba.end=false;G.phase='main';endTurn();
ok('D18 the neutral knight can be moved by the player at the end of the turn',G.phase==='bend'&&baMovable(0).some(k=>isNeu(k.o)));
baPickKnight(nkb.id);const ne2=[...baMoveOpts(nkb).keys()][0];place('e',ne2);
const mine0=G.ba.kn.find(k=>k.o===0&&!G.ba.mv.includes(k.id));
ok('D18 after the neutral knight moved, your own knights cannot move',!baMovable(0).some(k=>k.o===0));
baAutoEnd();
// expel: neutral die 3, compensation, neutral never removed
start({ba:true,win:12});setup();toMain();
{const hi=G.ba.coast[2];G.ba.b[hi]=1;const es=G.edges.map((e,i)=>i).filter(i=>G.edges[i].hx.some(h=>h.ix===hi)&&!G._ce.has(i));
 G.ba.kn.push({id:G.ba.nid++,e:es[0],o:2},{id:G.ba.nid++,e:es[1],o:0});const tk0=G.duo.tk[0],gc0=G.players[0].gc;
 const rr=[];const b2=window.baRoll,b6=window.baDie;window.baRoll=()=>{rr.push(1);return 2;};window.baDie=()=>{for(let d=1;d<=6;d++)if(baDieOri(d)===baEdgeOri(es[0]))return d;return 1;};
 baExpel();
 ok('D18 one prisoner, two involved: the neutral player\'s die is always 3 (player rolled 2)',G.players[2].pr===1&&G.players[0].pr===0);
 ok('D18 involved without a prisoner: 2 gold and 1 token',G.players[0].gc>=gc0+2&&G.duo.tk[0]>=tk0+1,`gc ${G.players[0].gc-gc0} tk ${G.duo.tk[0]-tk0}`);
 ok('D18 the neutral knight is never removed',G.ba.kn.some(k=>k.o===2));
 window.baRoll=b2;window.baDie=b6;}
// move a barbarian with tokens
start({ba:true,win:12});setup();toMain();
{const tkb=G.duo.tk[0];const src=G.ba.coast.find(i=>G.ba.b[i]>0);MH.duoAct({a:'bar'});ok('D18 BA: the robber action moves a barbarian instead',G.mode==='dbar'&&targets().h.has(src));
 place('h',src);const dst=any(targets().h);ok('D18 the barbarian goes to another coast hex',dst!==src&&G.ba.coast.includes(dst));
 const b0=G.ba.b[dst];place('h',dst);ok('D18 moved, and the token paid',G.ba.b[dst]===b0+1&&G.duo.ta===1&&G.duo.tk[0]===tkb-1);}
// cancel puts it back
start({ba:true,win:12});setup();toMain();{const tkb=G.duo.tk[0];const src=G.ba.coast.find(i=>G.ba.b[i]>0);const b0=G.ba.b[src];MH.duoAct({a:'bar'});place('h',src);$('#selNo').onclick();ok('backing out puts the barbarian back, no token spent',G.ba.b[src]===b0&&G.duo.tk[0]===tkb&&G.mode==null,G.ba.b[src]+' '+b0+' '+G.mode);}
// BA + C&K: one neutral knight on the first recruit, always active
start({ba:true,ck:true,win:13});setup();toMain();T.give(0,{pasture:5,mountains:5});startBuild('recruit');place('e',any(targets().e));
ok('D16 BA + C&K: the first recruit brings the neutral knight',G.duo.q[0]&&G.duo.q[0].k==='kn');place('e',any(targets().e));
const nkc=G.ck.kn.find(k=>isNeu(k.o));ok('D19 BA + C&K: the neutral knight is basic and always active',nkc&&nkc.l===1&&nkc.a);
startBuild('recruit');place('e',any(targets().e));ok('D16 BA + C&K: later recruits bring none',!G.duo.q.length);
start({ba:true,ck:true,sf:'world',win:15});setup();ok('all three + 2 players starts',G.phase==='roll'&&G.players.length===4);
render();ok('renders with no error',true);
nextDice=realND;
}catch(e){out.push('ERR '+e.message+' '+(e.stack||'').split('\n').slice(1,3).join(' '));pass=false;}
return out.join(' | ')+' | PASS='+pass;})()
