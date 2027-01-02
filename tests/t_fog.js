// 4.2 fog mode (ערפל) on the random New World map, with and without Cities & Knights.
// Run: node tests/run.js dev/index.html tests/t_fog.js
(()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x!==undefined?' ('+x+')':''));if(!c)pass=false;};
try{
const land=h=>h.t!=='sea';
const touchBuilt=h=>h.v.some(v=>G.verts[v].owner>=0);
const startFog=(n,o)=>{CFG.fog=true;T.start(n,{sf:'world',win:15,...o});};

ok('version 4.2 with what\'s new about fog',APP_VERSION==='4.2'&&!!WHATSNEW['4.2']&&WHATSNEW['4.2'].l[0].includes('ערפל'));

/* ---- room setup ---- */
S.mp=false;S.ba=false;S.sf='';S.ck=false;S.fog=false;show('room');S.tab='mode';drawRoom();
const clk=m=>{document.querySelector(`[data-m="${m}"]`).click();};
ok('room has a fog tile',!!document.querySelector('[data-m="fog"]'));
clk('fog');ok('fog turns the New World map on',S.fog&&S.sf==='world'&&!S.ba,JSON.stringify({f:S.fog,sf:S.sf}));
ok('fog keeps New World points (12)',S.win===12);
clk('ck');ok('fog + Cities & Knights plays to 15',S.fog&&S.ck&&S.win===15);
ok('room text explains fog',$('#roomBody').textContent.includes('ערפל'));
ok('label names fog',modeLabel({sf:'world',ck:true,fog:true})==='עולם חדש (אקראי) + ערפל + ערים ואבירים',modeLabel({sf:'world',ck:true,fog:true}));
clk('ba');ok('Barbarian Attack turns fog off',!S.fog&&S.ba);
clk('fog');ok('fog turns Barbarian Attack off',S.fog&&!S.ba&&S.sf==='world');
clk('sf:new');ok('another map turns fog off',!S.fog&&S.sf==='new');
clk('fog');clk('base');ok('base turns fog off',!S.fog&&!S.sf);
applySettings({win:12,limit:7,timer:0,sf:'world',fog:true});ok('online settings carry fog',CFG.fog===true);
applySettings({win:15,limit:7,timer:0,sf:'world',ck:true,ba:true,fog:true});ok('online settings: no fog with Barbarian Attack',CFG.fog===false);
S.ba=false;S.sf='';S.ck=false;S.fog=false;show('home');

/* ---- start of a game ---- */
let bad=[];
for(let g=0;g<12;g++){
  const n=[3,4,5,6][g%4],ck=g%2===0;CFG.fog=true;T.start(n,{sf:'world',ck,win:15,raw:true});
  if(!G.fog)bad.push('no fog');
  if(G.hexes.some(h=>land(h)&&!h.fog))bad.push('land seen');
  if(G.hexes.some(h=>h.t==='sea'&&h.fog))bad.push('sea fogged');
  if(G.robber!==-1)bad.push('robber on board '+G.robber);
  if(G.phase!=='harbor')bad.push('no harbor round '+G.phase);
}
ok('start: all land fogged, sea seen, robber off the board, harbors placed by the players',!bad.length,bad.join('|'));
CFG.fog=true;T.start(4,{sf:'world',ba:true,ck:true,win:15,raw:true});ok('no fog with Barbarian Attack',!G.fog);
CFG.fog=false;T.start(4,{sf:'world',win:12,raw:true});ok('no fog when the rule is off',!G.fog&&G.hexes.every(h=>!h.fog));
CFG.fog=true;T.start(4,{sf:'new',win:14,raw:true});ok('no fog on a fixed Seafarers map',!G.fog);

/* ---- setup: spots only on land corners; buildings lift the fog ---- */
startFog(4,{ck:true,raw:true});
{let g=0;while(G.phase==='harbor'&&g++<60){const s=[...targets().e];if(!s.length)break;sel={kind:'e',id:s[0]};confirmMove();}}
const t0=targets();
ok('setup spots all touch land',t0.v.size>0&&[...t0.v].every(i=>G.verts[i].hex.some(land)));
ok('setup offers no hex to tap',t0.h.size===0);
const v0=[...t0.v][0];sel={kind:'v',id:v0};confirmMove();
ok('first settlement lifts the fog from its hexes',G.verts[v0].hex.every(h=>!h.fog));
ok('the rest of the land stays fogged',G.hexes.filter(h=>land(h)&&!G.verts[v0].hex.includes(h)).every(h=>h.fog));
{let g=0;while(G.phase==='setup'&&g++<300){const t=targets();const k=G.stage==='settle'?'v':'e';const s=[...t[k]];if(!s.length)break;sel={kind:k,id:s[Math.floor(Math.random()*s.length)]};confirmMove();if(G.phase==='gold'){let q=0;while(G.phase==='gold'&&q++<8){if(!M)askGold();autoGold();}}}closeModal();}
ok('after setup every hex by a building is seen',G.hexes.every(h=>!(touchBuilt(h)&&h.fog)));
ok('after setup the others stay fogged',G.hexes.filter(h=>land(h)&&!touchBuilt(h)).every(h=>h.fog)&&G.hexes.some(h=>h.fog));
ok('second building (a city) gave its starting cards from the real tiles',G.players.every(p=>sum(p.res)>0||p.settle.every(v=>G.verts[v].hex.every(h=>h.t==='sea'||h.t==='desert'))));

/* ---- the board never shows a hidden number ---- */
{let calls=[];const old=window.drawToken3;window.drawToken3=function(g,h,hit){calls.push(h);return old.apply(this,arguments);};
 G.dice=[3,4];render();window.drawToken3=old;
 ok('no number token on a fogged hex',calls.length>0&&calls.every(h=>!h.fog),calls.length);
 const hid=G.hexes.filter(h=>h.fog).map(h=>G.hexes.indexOf(h));
 ok('no roll glow on a fogged hex',hid.every(i=>!hexEls[i]||!(hexEls[i].getAttribute('class')||'').includes('hit')));}

/* ---- roads and ships don't lift fog; a settlement does ---- */
G.phase='main';G.turn=0;G.root=0;G.mode=null;closeModal();
const p0=G.players[0];T.give(0,{forest:9,hills:9,pasture:9,fields:9});
let fogBefore=G.hexes.filter(h=>h.fog).length;
G.mode='road';let te=[...targets().e];
if(te.length){sel={kind:'e',id:te[0]};confirmMove();}
ok('a road or ship lifts no fog',G.hexes.filter(h=>h.fog).length===fogBefore);
// find a fogged land hex and build a settlement next to it by hand (the rules check is not the point here)
const fh=G.hexes.find(h=>h.fog);
const fv=fh&&fh.v.find(v=>legalSettleDist(v));
if(fv!=null){
  G.verts[fv].owner=0;p0.settle.push(fv);G.mode=null;sel=null;fogScan();render();
  ok('a settlement lifts the fog around it',G.verts[fv].hex.every(h=>!h.fog));
}else ok('a settlement lifts the fog around it (no spot found)',true);

/* ---- robber targets ---- */
G.mode='robber';const tr=targets();G.mode=null;
ok('robber may go only to seen hexes',[...tr.h].every(i=>!G.hexes[i].fog)&&[...tr.h].some(i=>G.hexes[i].t!=='sea'));
ok('pirate may go to any sea hex',[...tr.h].some(i=>G.hexes[i].t==='sea'));

/* ---- saved / online state keeps the fog ---- */
const st=snap(),hid0=G.hexes.map(h=>!!h.fog).join();
loadState(st);
ok('state round trip keeps fog',G.fog&&G.hexes.map(h=>!!h.fog).join()===hid0);
loadState(st);G.fog=false;G.hexes.forEach(h=>{delete h.fog;});const st2=snap();loadState(st2);
ok('a game without fog loads without fog',!G.fog&&G.hexes.every(h=>!h.fog));

/* ---- the lift animation draws without errors ---- */
startFog(4,{});
{const before=G.hexes.filter(h=>h.fog).length;G.phase='main';G.turn=0;closeModal();
 const fh2=G.hexes.find(h=>h.fog),fv2=fh2&&fh2.v.find(v=>legalSettleDist(v));
 let okA=true;try{render();if(fv2!=null){G.verts[fv2].owner=0;G.players[0].settle.push(fv2);render();render();}}catch(e){okA=false;}
 ok('lift animation runs',okA&&(fv2==null||document.querySelectorAll('#svg .fogPuff').length>0),document.querySelectorAll('#svg .fogPuff').length);
 PREF.anim=false;render();ok('animations off: no lift clouds drawn',document.querySelectorAll('#svg .fogPuff').length===0);PREF.anim=true;}

/* ---- background tiles: hidden land drawn as fog ---- */
startFog(4,{ck:true});render();
ok('fog tiles drawn in the background',$('#svgbg').innerHTML.includes('tg_fog'));

/* ---- random fog games keep going (C&K on and off, 3 to 6 players) ---- */
{const pick=a=>a[Math.floor(Math.random()*a.length)];let sim=[],steps=0;
 const NO=['gainPop','flyCard','drawBank','drawPlayers','drawDice','drawBoard','drawHand','drawActs','drawSel','drawNote','drawTradeArea','chatDraw','sndWatch'],keep={};
 NO.forEach(f=>{keep[f]=window[f];window[f]=()=>{};});const fx0={...FX};Object.keys(FX).forEach(k=>{FX[k]=()=>{};});
 const act=()=>{const pi=G.turn,p=G.players[pi];T.give(pi,{forest:1,hills:1,pasture:1,fields:1,mountains:1});
   for(let a=0;a<5&&G.phase==='main';a++){const m=pick(['settle','settle','city','road','ship']);if(m==='ship'&&!afford(p,COST.ship))continue;if(!afford(p,COST[m==='settle'?'settle':m]))continue;
     G.mode=m;const t=targets(),arr=[...(m==='road'||m==='ship'?t.e:t.v)];if(arr.length){sel={kind:m==='road'||m==='ship'?'e':'v',id:pick(arr)};confirmMove();}else G.mode=null;}
   if(G.phase==='main'){if(G.ck){G.ck.pend=null;G.ck.inv=null;G.ck.tl=null;G.ck.te=null;}G.mode=null;sel=null;endTurn();}};
 for(let g=0;g<8;g++){const n=[3,4,5,6][g%4],ck=g%2===0;startFog(n,{ck});closeModal();
   for(let s=0;s<260&&G.phase!=='over';s++){steps++;const tag=(ck?'ck':'')+n+' step '+s+' '+G.phase;
     try{
       if(G.phase==='roll')rollDice();
       else if(G.phase==='discard')autoDiscard();
       else if(G.phase==='robber'){if(G.mode==='robber'||!G.stv){const t=[...targets().h];if(t.length){sel={kind:'h',id:pick(t)};G.mode='robber';confirmMove();}else finishRobber();}else if(G.stv&&G.stv.length)steal(pick(G.stv));else finishRobber();}
       else if(G.phase==='gold'){if(!M)askGold();autoGold();}
       else if(G.phase==='ask'){askAuto();}
       else if(G.phase==='main')act();
       closeModal();render();
       if(G.hexes.some(h=>h.fog&&h.v.some(v=>G.verts[v].owner>=0)))sim.push(tag+': fog next to a building');
       if(G.robber>=0&&G.hexes[G.robber].fog)sim.push(tag+': robber in the fog');
       if(steps%10===0){const st=snap();loadState(st);if(snap()!==st)sim.push(tag+': reload changed the state');}
     }catch(e){sim.push(tag+': '+e.message+' '+String(e.stack).split('\n')[1]);break;}
     if(sim.length>5)break;}
 }
 NO.forEach(f=>{window[f]=keep[f];});Object.assign(FX,fx0);
 ok('random fog games: no errors, no fog next to a building, robber never in the fog, reload keeps the state',!sim.length,sim.slice(0,5).join(' || ')+' steps '+steps);}
CFG.fog=false;
}catch(e){ok('exception',false,e.stack);}
return out.join('\n')+'\nPASS='+pass;})()
