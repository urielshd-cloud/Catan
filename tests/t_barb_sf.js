// Cities & Knights + Barbarian Attack on the random New World map of Seafarers (rules S1-S12 in the rules doc, section 14).
// Run: node tests/run.js dev/index.html tests/t_barb_sf.js
(()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x!==undefined?' ('+x+')':''));if(!c)pass=false;};
try{
const Q=a=>{const q=a.slice();return ()=>q.length?q.shift():7;};
const OPT={ba:true,ck:true,sf:'world',win:15};
const land=h=>h.t!=='sea'&&h.t!=='desert'&&h.t!=='castle';
const hexNbs=h=>G.hexes.filter(o=>o!==h&&Math.abs(o.q-h.q)<=1&&Math.abs(o.r-h.r)<=1&&Math.abs((o.q+o.r)-(h.q+h.r))<=1);
const edgesOf=hi=>G.edges.map((e,i)=>i).filter(i=>G.edges[i].hx.some(h=>h.ix===hi));
const seaOnly=e=>G.edges[e].hx.every(h=>h.t==='sea');
const fresh=n=>{window.baRoll=null;window.baDie=null;window.baPick=null;window.nextEv=null;T.start(n||4,OPT);G.phase='main';G.turn=0;G.root=0;closeModal();G.ba.b=G.hexes.map(()=>0);G.players.forEach(p=>{p.gc=0;p.pr=0;});G.ck.kn=[];};
const tot=()=>G.ba.b.reduce((a,b)=>a+b,0);

/* ---- S1: room setup ---- */
S.mp=false;S.ba=false;S.sf='';S.ck=false;show('room');S.tab='mode';drawRoom();
const clk=m=>{document.querySelector(`[data-m="${m}"]`).click();};
clk('ba');clk('sf:world');
ok('S1 Barbarian Attack + New World turns Cities & Knights on',S.ba&&S.sf==='world'&&S.ck);
ok('S1 the three together play to 15',S.win===15);
ok('S1 room text names the combined mode',$('#roomBody').textContent.includes('עולם חדש'));
ok('S1 label of the room',modeLabel({ba:true,ck:true,sf:'world'})==='עולם חדש (אקראי) + התקפת הברברים + ערים ואבירים');
ok('S1 settings keep the scenario on',baMix(S)===true);
clk('ck');ok('S1 without Cities & Knights the map goes, Barbarian Attack stays',S.ba&&!S.sf&&!S.ck&&!baMix({ba:1,sf:'world',ck:0}));
clk('ck');clk('sf:new');ok('S1 other Seafarers maps still cannot join Barbarian Attack',!S.ba&&S.sf==='new');
clk('ba');ok('S1 picking Barbarian Attack again drops that map',S.ba&&!S.sf);
S.ba=false;S.sf='';S.ck=false;show('home');

/* ---- S2/S3: the board ---- */
let bad=[];
for(let g=0;g<25;g++){
  const n=g%2?6:4;T.start(n,{...OPT,raw:true});
  const cas=G.hexes.filter(h=>h.t==='castle');
  if(cas.length!==(n>4?2:1))bad.push('castles '+cas.length);
  const sizes={};G.hexes.forEach(h=>{if(h.t!=='sea'&&h.t!=='desert')sizes[h.isl]=(sizes[h.isl]||0)+1;});
  const big=Object.keys(sizes).sort((a,b)=>sizes[b]-sizes[a])[0];
  if(!cas.some(c=>sizes[c.isl]===sizes[big]))bad.push('no castle on the biggest island');
  // a castle stands by the sea with 3+ land neighbours whenever its island has such a spot free (S2)
  const lnC=c=>hexNbs(c).filter(o=>o.t!=='sea'&&o.t!=='desert'&&o.isl===c.isl).length,seaC=c=>hexNbs(c).length<6||hexNbs(c).some(o=>o.t==='sea');
  cas.forEach(c=>{const other=cas.filter(x=>x!==c),cand=G.hexes.filter(h=>h.isl===c.isl&&h.t!=='sea'&&h.t!=='desert'&&!other.includes(h)&&!other.some(o=>hexNbs(o).includes(h)));
    const ideal=cand.some(h=>{const t=h.t;h.t='x';const r=lnC(h)>=3&&seaC(h);h.t=t;return r;});
    if(ideal&&!(lnC(c)>=3&&seaC(c)))bad.push('castle with '+lnC(c)+' land neighbours while a better spot was free');if(lnC(c)<1)bad.push('castle with no land neighbour');});
  if(cas.length===2&&hexNbs(cas[0]).includes(cas[1]))bad.push('castles touch');
  const L=G.hexes.filter(land),cnt=k=>L.filter(h=>h.t===k).length,nn=k=>L.filter(h=>h.n===k).length;
  if(n===4&&(L.length!==22||cnt('forest')!==4||nn(11)!==1))bad.push('3-4 tiles/discs '+L.length+' '+cnt('forest')+' '+nn(11));
  if(n===6&&(L.length!==37||cnt('forest')!==6||cnt('pasture')!==6||nn(2)!==1||nn(12)!==1||cnt('gold')!==4))bad.push('5-6 tiles/discs');
  if(L.some(h=>!h.n)||cas.some(h=>h.n))bad.push('numbers');
  if(G.ports.some(p=>G.edges[p.edge].hx.some(h=>h.t==='castle')))bad.push('harbor on a castle');
  if(G.robber!==-1||G.pirate!==-1)bad.push('robber or pirate');
  const coast=L.filter(h=>edgesOf(h.ix).some(e=>G.edges[e].n===1||G.edges[e].hx.some(x=>x.t==='sea'))).map(h=>h.ix).sort((a,b)=>a-b);
  if(JSON.stringify(coast)!==JSON.stringify(G.ba.coast.slice().sort((a,b)=>a-b)))bad.push('coast list');
  const exp=G.ba.coast.filter(i=>G.hexes[i].n===2||G.hexes[i].n===12);
  if(exp.some(i=>G.ba.b[i]!==1)||tot()!==exp.length)bad.push('start barbarians');
  const d=i=>Math.min(...cas.map(c=>Math.hypot(G.hexes[i].cx-c.cx,G.hexes[i].cy-c.cy)));
  if(d(G.ba.coast[0])>Math.min(...G.ba.coast.map(d))+1e-6)bad.push('check order start');
  if(G._ce.size!==6*cas.length)bad.push('castle paths');
}
ok('S2 castles: one (3-4) or two (5-6), on the biggest islands, 3+ land neighbours, by the sea, apart',!bad.some(x=>/castle/.test(x)),bad.join(' | '));
ok('S3 the castles take a forest (and a pasture) and the 11 (or a 2 and a 12); every land hex keeps a number',!bad.some(x=>/tiles|numbers/.test(x)),bad.join(' | '));
ok('S3 no harbor on a castle, no robber, no pirate (S11)',!bad.some(x=>/harbor|robber/.test(x)));
ok('S4 coast hexes: every numbered land hex that touches the sea or the edge',!bad.includes('coast list'));
ok('R2.6 one barbarian on each coast 2 and 12',!bad.includes('start barbarians'));
ok('S5 the check starts at the coast hex nearest a castle',!bad.includes('check order start'));
ok('C7 recruiting paths: 6 per castle',!bad.includes('castle paths'));

/* ---- setup ---- */
T.start(4,OPT);
ok('C3 second setup placement is a city, on any island',G.players.every(p=>G.verts[p.settle[1]].city)&&G.phase==='roll');

/* ---- S8: one barbarian per roll ---- */
let byN,dup;const calc=()=>{byN={};G.ba.coast.forEach(i=>{(byN[G.hexes[i].n]=byN[G.hexes[i].n]||[]).push(i);});dup=+Object.keys(byN).find(k=>byN[k].length>=2);};
fresh();calc();
const singles=Object.keys(byN).filter(k=>byN[k].length>=1).map(Number);
window.baPick=()=>1;window.baRoll=Q([dup,...singles.filter(x=>x!==dup).slice(0,2)]);baAttack();
ok('S8 a building attack lands 3 barbarians, one per roll',tot()===3);
ok('S8 a number on several coast hexes: the barbarian lands on one of them',byN[dup].filter(i=>G.ba.b[i]===1).length===1&&G.ba.b[byN[dup][1]]===1);
fresh();calc();G.ba.b[byN[dup][0]]=3;window.baPick=()=>0;baSingle(dup,'שיפור עיר');
ok('S8 a full hex is skipped: it lands on the one with room',G.ba.b[byN[dup][1]]===1&&G.ba.b[byN[dup][0]]===3);
byN[dup].forEach(i=>{G.ba.b[i]=3;});const t0=tot();baSingle(dup,'שיפור עיר');
ok('S8 all of them conquered: nothing lands',tot()===t0);
fresh();calc();G.phase='roll';const nd=nextDice;const pr=byN[dup].length>=2?dup:6;const dd=pr<=7?[1,pr-1]:[6,pr-6];nextDice=()=>dd;window.nextEv=()=>0;rollDice();nextDice=nd;
ok('C4/S8 black ship: one barbarian on one coast hex with the roll',tot()===1&&byN[pr].some(i=>G.ba.b[i]===1));
while(G.phase==='discard')autoDiscard();closeModal();

/* ---- S11: 7 with no robber and no pirate ---- */
fresh();G.phase='roll';T.give(1,{forest:2});nextDice=()=>[3,4];window.nextEv=()=>4;rollDice();nextDice=nd;
while(G.phase==='discard')autoDiscard();
ok('S11/K1 a 7 steals a card, no robber or pirate to move',G.mode!=='robber'&&G.robber===-1&&G.pirate===-1&&(G.phase==='main'||G.phase==='robber'));
if(G.phase==='robber'&&G.stv)MH.stealFrom({i:String(G.stv[0])});closeModal();

/* ---- S6: knights on land paths, across the sea only on own ships ---- */
fresh();G.edges.forEach(e=>{if(e.ship){e.ship=false;e.owner=-1;}});G.players.forEach(p=>{p.ships=[];});
// a land path next to a sea-only path
let e0=-1,f=-1;
for(let i=0;i<G.edges.length&&e0<0;i++){if(seaOnly(i)||G._ce.has(i))continue;const s=G._ea[i].find(j=>seaOnly(j));if(s!=null){e0=i;f=s;}}
ok('test spot: a land path next to open sea',e0>=0&&f>=0);
const kn={id:1,v:-1,e:e0,o:0,l:1,a:false,n:false,p:false};G.ck.kn=[kn];G.ba.nid=9;
let R=baReach(kn);ok('S6 the sea stops a knight with no ship',!R.has(f));
G.edges[f].owner=1;G.edges[f].ship=true;G.players[1].ships.push(f);R=baReach(kn);
ok("S6 another player's ship does not carry it",!R.has(f));
G.players[1].ships=[];G.edges[f].owner=0;G.players[0].ships.push(f);R=baReach(kn);
ok('S6 its own ship carries it across',R.has(f)&&R.get(f)===1);
const op=baMoveOpts(kn);ok('S6 it never stops on a path with only sea around',!op.has(f)&&[...op.keys()].every(e=>!seaOnly(e)));
// a chain: own ships across a strait to another island
let chain=null;
for(let i=0;i<G.edges.length&&!chain;i++){if(seaOnly(i)||G._ce.has(i))continue;
  for(const a of G._ea[i]){if(!seaOnly(a))continue;for(const b of G._ea[a]){if(b===i||!seaOnly(b))continue;const isl=e=>new Set(G.edges[e].hx.filter(h=>h.t!=='sea').map(h=>h.isl)),si=isl(i);
    const c=G._ea[b].find(x=>!seaOnly(x)&&!G._ea[i].includes(x)&&x!==i&&!G._ce.has(x)&&![...isl(x)].some(k=>si.has(k)));if(c!=null){chain=[i,a,b,c];break;}}if(chain)break;}}
if(chain){G.edges.forEach(e=>{if(e.ship){e.ship=false;e.owner=-1;}});G.players.forEach(p=>{p.ships=[];});
  const k2={id:2,v:-1,e:chain[0],o:0,l:1,a:false,n:false,p:false};G.ck.kn=[k2];
  ok('S6 without ships the far shore is out of reach (3 paths)',!baReach(k2).has(chain[3])||baReach(k2).get(chain[3])>3);
  [chain[1],chain[2]].forEach(e=>{G.edges[e].owner=0;G.edges[e].ship=true;G.players[0].ships.push(e);});
  ok('S6 over two own ships it lands on the far shore in 3 paths',baMoveOpts(k2).has(chain[3])&&baMoveOpts(k2).get(chain[3]).d===3);
}else ok('S6 ship chain spot (none on this map)',true);
// displacement keeps the same rule
fresh();
let a0=-1,a1=-1;for(let i=0;i<G.edges.length&&a0<0;i++){if(seaOnly(i)||G._ce.has(i))continue;const j=G._ea[i].find(x=>!seaOnly(x)&&!G._ce.has(x));if(j!=null){a0=i;a1=j;}}
G.ck.kn=[{id:1,v:-1,e:a0,o:0,l:2,a:true,n:true,p:false},{id:2,v:-1,e:a1,o:1,l:1,a:true,n:true,p:false}];G.ba.nid=9;
endTurn();baPickKnight(1);sel={kind:'e',id:a1};confirmMove();
const kd=G.ck.kn.find(k=>k.id===2),dopts=G.phase==='ask'?G.askq[0].opts:(kd?[kd.e]:[]);
ok('S6/K5 a displaced knight also goes only to a land path',dopts.every(e=>e<0||!seaOnly(e)));
if(G.phase==='ask'){askAuto();}
if(G.phase==='bend')baFinishEnd();closeModal();

/* ---- S7: ships and conquered hexes ---- */
fresh();
let spot=null;
for(const hi of G.ba.coast){for(const e of edgesOf(hi)){const ed=G.edges[e];if(ed.owner>=0||!ed.hx.some(h=>h.t==='sea'))continue;const v=[ed.a,ed.b].find(x=>G.verts[x].owner<0&&legalSettleDist(x));if(v!=null){spot={hi,e,v};break;}}if(spot)break;}
G.verts[spot.v].owner=0;G.players[0].settle.push(spot.v);T.give(0,{forest:3,pasture:3});
ok('S7 a ship can go on the sea edge of a free coast hex',targetsFor('ship').e.has(spot.e));
G.ba.b[spot.hi]=3;
ok('S7 no ship on an edge of a conquered hex (R5.5)',!targetsFor('ship').e.has(spot.e));
G.ba.b[spot.hi]=0;
const nb0=tot();startBuild('ship');sel={kind:'e',id:spot.e};confirmMove();
ok('S7 a ship is not a building: no barbarian attack',tot()===nb0&&G.players[0].ships.includes(spot.e));

/* ---- S10: a conquered building on the coast (the sea counts like the frame) ---- */
fresh();
const vSea=G.verts.findIndex(v=>v.hex.length===3&&v.hex.filter(h=>h.t==='sea').length===2&&v.hex.some(h=>G.ba.coast.includes(h.ix)));
const vMix=G.verts.findIndex(v=>{const L=v.hex.filter(h=>h.t!=='sea');return v.hex.some(h=>h.t==='sea')&&L.length===2&&L.every(h=>G.ba.coast.includes(h.ix));});
const P0=G.players[0];P0.settle=[];G.verts.forEach(v=>{v.owner=-1;v.city=false;});
if(vSea>=0){const h=G.verts[vSea].hex.find(h=>h.t!=='sea');G.verts[vSea].owner=0;P0.settle.push(vSea);const v1=vp(0);G.ba.b[h.ix]=3;
  ok('S10 a building on one coast hex and the sea is conquered with that hex',baVCq(vSea)&&vp(0)===v1-1);G.ba.b[h.ix]=0;P0.settle=[];G.verts[vSea].owner=-1;}
else ok('S10 spot (none on this map)',true);
if(vMix>=0){const L=G.verts[vMix].hex.filter(h=>h.t!=='sea');G.verts[vMix].owner=0;P0.settle=[vMix];G.ba.b[L[0].ix]=3;
  ok('S10 one of its two land hexes still free: the building stands',!baVCq(vMix));
  G.ba.b[L[1].ix]=3;ok('S10 both land hexes conquered: conquered',baVCq(vMix));
  P0.ib=1;const v2=vp(0);ok('S12 the island point stays when the building is conquered',v2===1+baPrVP(P0)+metroVP(0)+(P0.vpt||0)+(P0.vpc||0));
  // R5.6 harbor
  if(G.portAt[vMix]){const r0=G.portAt[vMix]==='any'?'forest':G.portAt[vMix];ok('R5.6 no harbor for a conquered building',ratio(P0,r0)===4);}
}else ok('S10 spot (none on this map)',true);

/* ---- S12: new island bonus and an attack when settling there ---- */
fresh();
{const p=G.players[0];p.isl=[];p.ib=0;const vi=G.verts.findIndex((v,i)=>legalSettleDist(i)&&v.hex.some(h=>h.t!=='sea'&&h.isl>=0));
 G.verts[vi].owner=-1;p.ships=[];const e=G.edges.findIndex(e=>(e.a===vi||e.b===vi)&&e.owner<0&&e.hx.some(h=>h.t==='sea'));
 if(e>=0){G.edges[e].owner=0;G.edges[e].ship=true;p.ships.push(e);T.give(0,{forest:1,hills:1,pasture:1,fields:1});window.baRoll=Q([3,4,5]);window.baPick=()=>0;
   const b0=tot();startBuild('settle');sel={kind:'v',id:vi};confirmMove();
   ok('S12 settling a new island: +1 island point and a barbarian attack',p.ib===1&&tot()>b0);}
 else ok('S12 spot',true);}

/* ---- S9: inventor ---- */
fresh();G.ck.inv=null;const invT=[];G.mode='inv';targets().h.forEach(i=>invT.push(i));G.mode=null;
ok('S9 inventor may use coast hexes on New World (no middle of the island)',invT.some(i=>G.ba.coast.includes(i))&&invT.every(i=>![2,6,8,12].includes(G.hexes[i].n)));
ok('S9 the inventor card keeps its C&K text here',pcText('invention')===PC.invention[3]);

/* ---- expel on the random map ---- */
fresh();
{const hi=G.ba.coast[0];G.ba.b[hi]=2;const es=edgesOf(hi).filter(e=>!G._ce.has(e));
 G.ck.kn=[{id:1,v:-1,e:es[0],o:0,l:3,a:true,n:false,p:false}];window.baDie=()=>{const o=baEdgeOri(es[0]);return o==='p'?2:o==='g'?3:2;};
 baExpel();ok('C12 expel works on the random map: mighty active knight beats 2',G.ba.b[hi]===0&&G.players[0].pr===2&&!G.ck.kn[0].a);}

/* ---- gold fields (5-6) ---- */
T.start(6,OPT);G.phase='main';closeModal();
{const g=G.hexes.findIndex(h=>h.t==='gold'&&G.ba.coast.includes(G.hexes.indexOf(h)));
 if(g>=0&&G.hexes[g].v.some(x=>G.verts[x].owner<0&&!G.verts[x].hex.some(h=>h.ix!==g&&h.n===G.hexes[g].n))){const v=G.hexes[g].v.find(x=>G.verts[x].owner<0&&!G.verts[x].hex.some(h=>h.ix!==g&&h.n===G.hexes[g].n));G.verts[v].owner=0;G.players[0].settle.push(v);
  G.gq=[];produce(G.hexes[g].n);const had=G.gq.some(x=>x.pi===0);G.gq=[];
  G.ba.b[g]=3;produce(G.hexes[g].n);const had2=G.gq.some(x=>x.pi===0);G.gq=[];
  ok('S13 a gold field gives a choice, and nothing once conquered',had&&!had2,had+' '+had2+' v'+v);}
 else ok('S13 gold field spot',true);}

/* ---- online play ---- */
T.start(4,OPT);{const s=snap();loadState(s);render();
 ok('state survives a round trip (castle, coast, ships)',snap()===s&&G.hexes.some(h=>h.t==='castle')&&G.ba.coast.length>0&&G.sf==='world');
 ok('state stays well under the room limit',s.length<120000,s.length);}
T.start(6,OPT);render();ok('6 players render with no error',document.querySelector('#svg').querySelectorAll('*').length>100);
ok('help explains the combined mode',baHelp().includes('עולם חדש'));
ok("what's new for 3.6 names the combined mode",WHATSNEW['3.6']&&WHATSNEW['3.6'].l[0].includes('עולם חדש')&&verCmp(APP_VERSION,'3.6')>=0);
}catch(e){out.push('ERR '+e.stack);pass=false;}
out.push('PASS='+pass);return out.join(' | ');})()
