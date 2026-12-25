// Random full games of C&K + Barbarian Attack on the random New World map (3 to 6 players), with ships:
// no crash, rules invariants hold (S6 knights stop only on land paths, S7 no ship built on a conquered hex edge),
// and the saved state reloads to the same state. Run: node tests/run.js dev/index.html tests/t_barb_sf_sim.js
(()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x!==undefined?' ('+x+')':''));if(!c)pass=false;};
const pick=a=>a[Math.floor(Math.random()*a.length)];
let errs=[],steps=0,games=0,wins=0,victories=0,conquests=0,cards=0,moves=0,ships=0,away=0,shipMoves=0;
function inv(tag){
  const ba=G.ba,tot=ba.b.reduce((a,b)=>a+b,0)+G.players.reduce((a,p)=>a+(p.pr||0),0)+(ba.tr?ba.tr.hold:0);
  if(ba.b.some(x=>x<0||x>3))errs.push(tag+': barbarians out of range');
  if(!G.ck&&tot+ba.sup!==(ba.big?48:36))errs.push(tag+': barbarians not conserved '+(tot+ba.sup));
  const kn=baKn().filter(k=>k.e>=0),es=kn.map(k=>k.e);
  if(new Set(es).size!==es.length)errs.push(tag+': two knights on one path');
  if(!G.ck&&G.players.some((p,i)=>ba.kn.filter(k=>k.o===i).length>6))errs.push(tag+': more than 6 knights');
  if(G.ck&&G.players.some((p,i)=>[1,2,3].some(l=>G.ck.kn.filter(k=>k.o===i&&k.l===l).length>2)))errs.push(tag+': C&K knight limits');
  if(G.players.some(p=>(p.gc||0)<0||Object.values(p.res).some(v=>v<0)))errs.push(tag+': negative cards or gold');
  if(G.phase==='roll'&&kn.some(k=>G._ce.has(k.e)&&ba.mv.length))errs.push(tag+': moved list not cleared');
  if(kn.some(k=>G.edges[k.e].hx.every(h=>h.t==='sea')))errs.push(tag+': knight stands on open sea');
  if(G.robber!==-1||G.pirate!==-1)errs.push(tag+': robber or pirate on the map');
  if(steps%4===0){const s=snap();loadState(s);if(snap()!==s)errs.push(tag+': reload changed the state');}
}
function actMain(){
  const pi=G.turn,p=G.players[pi];
  // knights spread over many islands here, so the bot keeps them active to really fight
  if(Math.random()<.7)G.ck.kn.filter(k=>k.o===pi&&!k.a).forEach(k=>{if(G.phase==='main'&&!G.mode&&afford(p,{fields:1})){G.ck.ks=k.e;knAction('act');}});
  for(let a=0;a<6;a++){
    if(G.phase!=='main')return;
    if(G.ba.pend||(G.mode&&G.mode[0]==='b')){const t=targets(),k=t.e.size?'e':'h',arr=[...t[k]];if(!arr.length){baCancelPend();break;}sel={kind:k,id:pick(arr)};confirmMove();continue;}
    if(G.ck&&G.ck.tl&&G.mode==='recruit'){const arr=[...targets().e];if(arr.length){sel={kind:'e',id:pick(arr)};confirmMove();}else{G.ck.tl=null;G.mode=null;}continue;}
    const r=Math.random();
    if(r<.3&&afford(p,COST.settle)){G.mode='settle';const arr=[...targets().v];if(arr.length){sel={kind:'v',id:pick(arr)};confirmMove();}else G.mode=null;}
    else if(r<.45&&afford(p,COST.city)){G.mode='city';const arr=[...targets().v];if(arr.length){sel={kind:'v',id:pick(arr)};confirmMove();}else G.mode=null;}
    else if(r<.52&&afford(p,COST.ship)){G.mode='ship';const arr=[...targets().e];if(arr.length){const e=pick(arr);if(baEBlk(e))errs.push('ship offered on a conquered hex edge');sel={kind:'e',id:e};confirmMove();ships++;}else G.mode=null;}
    else if(r<.56&&sfMovable(pi)){G.mode='shipfrom';const fr=[...targets().e];if(fr.length){sel={kind:'e',id:pick(fr)};confirmMove();if(G.mode==='shipto'){const to=[...targets().e];if(to.length){const e=pick(to);if(baEBlk(e))errs.push('ship moved onto a conquered hex edge');sel={kind:'e',id:e};confirmMove();shipMoves++;}}}G.mode=null;G.mv=null;}
    else if(r<.6&&afford(p,COST.road)){G.mode='road';const arr=[...targets().e];if(arr.length){sel={kind:'e',id:pick(arr)};confirmMove();}else G.mode=null;}
    else if(r<.8){if(G.ck){if(afford(p,{pasture:1,mountains:1})){G.mode='recruit';const arr=[...targets().e];if(arr.length){sel={kind:'e',id:pick(arr)};confirmMove();}else G.mode=null;}
        const k=G.ck.kn.find(k=>k.o===pi&&!k.a);if(k&&afford(p,{fields:1})){G.ck.ks=k.e;knAction('act');}}
      else if(afford(p,COST.dev)&&baDevLeft()){buyDev();closeModal();cards++;}}
    else if(r<.85&&G.ck){const tr=pick(TRACKS)[0];if(!impBlocked(pi,tr))buyImprove(tr);}
    else if(r<.95){openTradePanel();TR.mode='bank';const rr=RK.find(x=>p.res[x]>=ratio(p,x));if(rr){trGive(rr);trWantAdd(Math.random()<.5?'gc':pick(RK.filter(x=>x!==rr)));trSend();}else if(p.gc>=2){trGive('gc');trWantAdd(pick(RK));trSend();}closeTradePanel();}
    if(G.ck&&p.prog.length&&Math.random()<.3){const id=pick(p.prog);if(!['alchemy','harbor','guild','espionage','fleet','rmono','tmono','treason'].includes(id)){playProg(id);closeModal();}}
  }
  if(G.phase==='main'){baCancelPend();if(G.ck){G.ck.pend=null;G.ck.inv=null;G.ck.tl=null;G.ck.te=null;}G.mode=null;endTurn();}
}
function game(n,ck){
  T.start(n,{ba:true,ck:true,sf:'world',win:15});closeModal();games++;
  const casIsl=new Set(G.hexes.filter(h=>h.t==='castle').map(h=>h.isl));
  const lim=220;
  for(let s=0;s<lim&&G.phase!=='over';s++){
    steps++;const tag=(ck?'ck':'ba')+n+' step '+s+' '+G.phase;
    try{
      const v0=G.ba.xv&&G.ba.xv.k,c0=G.ba.b.filter(x=>x>=3).length;
      if(G.phase==='roll')rollDice();
      else if(G.phase==='discard')autoDiscard();
      else if(G.phase==='robber'){if(G.stv&&G.stv.length)steal(pick(G.stv));else finishRobber();}
      else if(G.phase==='gold')autoGold();
      else if(G.phase==='ask'){askAuto();render();}
      else if(G.phase==='main')actMain();
      else if(G.phase==='bend'){
        for(const k of baKn().filter(k=>k.o===G.turn)){if(G.phase!=='bend')break;if(Math.random()<.85||G._ce.has(k.e)){baPickKnight(k.id);const arr=[...targets().e];if(arr.length){const sc=e=>G.edges[e].hx.reduce((a,h)=>a+(G.ba.b[h.ix]||0),0)+Math.random()*.5;arr.sort((x,y)=>sc(y)-sc(x));sel={kind:'e',id:arr[0]};confirmMove();moves++;}G.mode=null;G.ba.ks=null;}}
        if(G.phase==='ask'){askAuto();render();}
        if(G.phase==='bend'){if(baMustMove(G.turn).length)baAutoEnd();else baFinishEnd();}
      }
      closeModal();render();
      if(steps%40===0){NO.forEach(f=>{window[f]=keep[f];});render();NO.forEach(f=>{window[f]=()=>{};});document.querySelectorAll('.babanner,.fly,.gpop').forEach(d=>d.remove());}
      if(G.ba.xv&&G.ba.xv.k!==v0)victories++;
      if(G.ba.b.filter(x=>x>=3).length>c0)conquests++;
      inv(tag);
      baKn().forEach(k=>{if(k.e>=0&&!G.edges[k.e].hx.some(h=>h.t!=='sea'&&casIsl.has(h.isl)))k._away||(k._away=1,away++);});
      if(G.phase==='bend'&&!baKn().some(k=>k.o===G.turn))errs.push(tag+': knight phase with no knights');
    }catch(e){errs.push(tag+': '+e.message+' '+String(e.stack).split('\n')[1]);break;}
    if(errs.length>8)break;
  }
  if(G.phase==='over')wins++;
}
const NO=['gainPop','flyCard','drawBank','drawPlayers','drawDice','drawBoard','drawBarbHud','drawHand','drawActs','drawSel','drawNote','drawTradeArea','chatDraw','baBanner','sndWatch'],keep={};
NO.forEach(f=>{keep[f]=window[f];window[f]=()=>{};});const fx0={...FX};Object.keys(FX).forEach(k=>{FX[k]=()=>{};});
try{
  [3,4,5,6].forEach(n=>{game(n,true);game(n,true);game(n,true);});
  ok('random games run with no error and every invariant holds',!errs.length,errs.slice(0,6).join(' || '));
  // knights beating barbarians is rare in random play (0 in about half the runs), so it is shown here but checked by the fixed tests in t_barb_sf.js and t_fix36.js
  ok('the games really played the scenario',conquests>=3&&moves>20&&ships>10,`games ${games}, steps ${steps}, wins ${wins}, victories ${victories}, conquests ${conquests}, knight moves ${moves}, ships ${ships}, ship moves ${shipMoves}, knights reaching other islands ${away}`);
}catch(e){out.push('ERR '+e.stack);pass=false;}
NO.forEach(f=>{window[f]=keep[f];});Object.assign(FX,fx0);
return out.join(' | ')+' | PASS='+pass;})()
