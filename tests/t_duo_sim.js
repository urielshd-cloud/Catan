// Random full games with 2 players (CATAN for Two) in every mode: base, C&K, Seafarers maps, Barbarian Attack and the mixes.
// No crash, and the invariants of D1-D20 hold. Run: node tests/run.js dev/index.html tests/t_duo_sim.js
(()=>{const out=[];let pass=true;const ok=(n,c,x)=>{out.push(n+'='+(c?'ok':'FAIL')+(x!==undefined?' ('+x+')':''));if(!c)pass=false;};
const pick=a=>a[Math.floor(Math.random()*a.length)];
let errs=[],steps=0,games=0,wins=0,nroads=0,nsets=0,nknights=0,tokActs=0,second=0,turns=0;
function inv(tag){
  const d=G.duo;if(!d){errs.push(tag+': no duo state');return;}
  if(d.tk[0]+d.tk[1]+d.sup!==20)errs.push(tag+': tokens not 20 '+JSON.stringify(d));
  if(d.tk.some(x=>x<0)||d.sup<0)errs.push(tag+': negative tokens');
  neuP().forEach(n=>{const p=G.players[n];if(sum(p.res))errs.push(tag+': neutral player has cards');if(p.roads.length>15||nSet(p)>5)errs.push(tag+': neutral piece limits');if((p.ships||[]).length)errs.push(tag+': neutral ship');
    if(p.settle.some(v=>G.verts[v].city))errs.push(tag+': neutral city');});
  if(isNeu(G.turn))errs.push(tag+': neutral player has the turn');
  if(G.ck&&neuP().some(n=>[1,2,3].some(l=>G.ck.kn.filter(k=>k.o===n&&k.l===l).length>2)))errs.push(tag+': neutral knight limits');
  if(G.ck&&!G.ba&&G.ck.kn.some(k=>isNeu(k.o)&&(k.a||k.l>2)))errs.push(tag+': neutral knight active or mighty');
  if(G.ba&&baKn().filter(k=>isNeu(k.o)).length>1)errs.push(tag+': more than one neutral knight (BA)');
  if(G.players.some(p=>Object.values(p.res).some(v=>v<0)))errs.push(tag+': negative cards');
  if(steps%5===0){const s=snap();loadState(s);if(snap()!==s)errs.push(tag+': reload changed the state');}
}
function place(){const t=targets(),k=t.v.size?'v':t.e.size?'e':'h',arr=[...t[k]];if(!arr.length)return false;const id=pick(arr);const o=spotOpts(k,id);sel={kind:k,id,nn:o&&o.length?pick(o).nn:undefined};confirmMove();return true;}
function owed(){let g=0;while(G.phase==='main'&&(G.mode==='nb'||(G.duo&&G.duo.q.length))&&g++<10){G.mode='nb';if(!place())break;}if(G.duo&&G.duo.ftg)duoFtAuto();}
function actMain(){
  const pi=G.turn,p=G.players[pi];
  RK.forEach(r=>{if(Math.random()<.5)p.res[r]++;});  // faster games
  if(G.ck&&Math.random()<.5)G.ck.kn.filter(k=>k.o===pi&&!k.a&&(!G.ba||k.e>=0)).forEach(k=>{if(G.phase==='main'&&!G.mode&&afford(p,{fields:1})){G.ck.ks=G.ba?k.e:k.v;knAction('act');}});
  for(let a=0;a<7;a++){
    if(G.phase!=='main')return;
    owed();if(G.phase!=='main')return;
    if(G.ba&&(G.ba.pend||(G.mode&&G.mode[0]==='b'))){if(!place()){baCancelPend();G.mode=null;}continue;}
    if(G.ck&&G.ck.tl&&G.mode==='recruit'){if(!place()){G.ck.tl=null;G.ck.te=null;G.mode=null;}owed();continue;}
    if(G.mode){G.mode=null;G.freeRoads=0;if(G.ck)G.ck.pend=null;}
    const r=Math.random(),tr=(m,c)=>{if(c&&!afford(p,c))return;startBuild(m);if(G.mode===m){if(!place())G.mode=null;}owed();};
    if(r<.22)tr('settle',COST.settle);
    else if(r<.34)tr('city',COST.city);
    else if(r<.52)tr('road',COST.road);
    else if(r<.58&&G.sf)tr('ship',COST.ship);
    else if(r<.68&&G.ck)tr('recruit',{pasture:1,mountains:1});
    else if(r<.72&&G.ck){const k=G.ck.kn.find(k=>k.o===pi&&k.l<3&&(!G.ba||k.e>=0));if(k){G.ck.ks=G.ba?k.e:k.v;knAction('pro');owed();}}
    else if(r<.78&&!G.ck){if(afford(p,COST.dev)&&(G.ba?baDevLeft():G.deck.length)){buyDev();closeModal();owed();}
      const pl=!G.ba&&playable(p).filter(c=>c.t!=='vp');if(pl&&pl.length&&!G.devPlayed){const c=pick(pl);MH.playDev({t:c.t});if(M&&M.kind==='mono')MH.monoPick({r:pick(RK)});else if(M&&M.kind==='invent'){closeModal();}else if(G.phase==='robber'){const t=targets().h;if(t.size)moveRobber(pick([...t]));if(G.stv&&G.stv.length)steal(pick(G.stv));}
        let g=0;while(G.mode==='road'&&G.freeRoads>0&&g++<6){if(!place())break;owed();}G.freeRoads=0;if(G.mode==='road')G.mode=null;closeModal();}}
    else if(r<.86){const acts=duoActs(pi).filter(x=>!x.why);if(acts.length){const x=pick(acts);MH.duoAct({a:x.id});tokActs++;if(G.duo.ftg)duoFtAuto();let g=0;while(['drob','dbar','dkrm'].includes(G.mode)&&g++<3){if(!place()){duoModeCancel();break;}}closeModal();}}
    else if(r<.9&&G.ck){const t=pick(TRACKS)[0];if(!impBlocked(pi,t))buyImprove(t);}
    if(G.ck&&p.prog.length&&Math.random()<.3){const id=pick(p.prog);if(['roadb','smithing','treason','diplomat','intrigue','encourage','irrigation','mining','crane'].includes(id)){window.pickList=(t,items,cb)=>cb(String(pick(items)[0]));playProg(id);closeModal();let g=0;while(G.phase==='main'&&G.mode&&g++<6){if(!place())break;owed();}if(G.phase==='main'){G.mode=null;G.freeRoads=0;G.ck.pend=null;G.ck.tl=null;G.ck.te=null;if(G.ba)baCancelPend();}}}
  }
  if(G.phase==='main'){owed();G.mode=null;G.freeRoads=0;if(G.ck){G.ck.pend=null;G.ck.inv=null;G.ck.tl=null;G.ck.te=null;}if(G.ba)baCancelPend();turns++;endTurn();}
}
function game(o){
  T.start(2,Object.assign({duo:true},o));closeModal();games++;
  for(let s=0;s<260&&G.phase!=='over';s++){
    steps++;const tag=JSON.stringify(o)+' step '+s+' '+G.phase;
    try{
      if(G.phase==='roll'){if(G.duo.rn===1.5)second++;rollDice();}
      else if(G.phase==='discard')autoDiscard();
      else if(G.phase==='robber'){if(G.stv&&G.stv.length)steal(pick(G.stv));else{const t=targets().h;if(t.size)moveRobber(pick([...t]));else finishRobber();if(G.stv&&G.stv.length)steal(pick(G.stv));}}
      else if(G.phase==='gold')autoGold();
      else if(G.phase==='ask'){askAuto();render();}
      else if(G.phase==='main')actMain();
      else if(G.phase==='bend'){
        for(const k of baMovable(G.turn)){if(G.phase!=='bend')break;if(Math.random()<.7||G._ce.has(k.e)){baPickKnight(k.id);const arr=[...targets().e];if(arr.length){sel={kind:'e',id:pick(arr)};confirmMove();}G.mode=null;G.ba.ks=null;}}
        if(G.phase==='ask'){askAuto();render();}
        if(G.phase==='bend'){if(baMustMove(G.turn).length)baAutoEnd();else baFinishEnd();}
      }
      closeModal();render();
      inv(tag);
    }catch(e){errs.push(tag+': '+e.message+' '+String(e.stack).split('\n').slice(1,3).join(' '));break;}
    if(errs.length>8)break;
  }
  nroads+=neuP().reduce((a,n)=>a+G.players[n].roads.length,0);nsets+=neuP().reduce((a,n)=>a+G.players[n].settle.length-1,0);
  nknights+=G.ck?G.ck.kn.filter(k=>isNeu(k.o)).length:G.ba?G.ba.kn.filter(k=>isNeu(k.o)).length:0;
  if(G.phase==='over')wins++;
}
const NO=['gainPop','flyCard','drawBank','drawPlayers','drawDice','drawBoard','drawBarbHud','drawHand','drawActs','drawSel','drawNote','drawTradeArea','chatDraw','baBanner','sndWatch'],keep={};
NO.forEach(f=>{keep[f]=window[f];window[f]=()=>{};});Object.keys(FX).forEach(k=>{FX[k]=()=>{};});
try{
  const modes=[{},{ck:true,win:13},{sf:'world',win:14},{sf:'new',win:14},{sf:'four',win:13},{sf:'world',ck:true,win:17},{ba:true,win:12},{ba:true,ck:true,win:13},{ba:true,ck:true,sf:'world',win:15}];
  modes.forEach(m=>{game(m);game(m);});
  ok('random 2-player games in every mode run with no error and the invariants hold',!errs.length,errs.slice(0,5).join(' || '));
  ok('the games really used the rules',nroads>20&&nsets>3&&tokActs>10&&second>20,`games ${games}, steps ${steps}, turns ${turns}, wins ${wins}, neutral roads ${nroads}, neutral settlements ${nsets}, neutral knights ${nknights}, token actions ${tokActs}, second rolls ${second}`);
}finally{NO.forEach(f=>{window[f]=keep[f];});}
return out.join(' | ')+' | PASS='+pass;})()
